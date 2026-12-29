#!/usr/bin/env node
import { spawn } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { Readable, Writable } from "node:stream";
import * as acp from "@agentclientprotocol/sdk/unstable";
import { McpOverAcpHttpBridge } from "@agentclientprotocol/sdk/experimental/mcp-http";

const [command, ...commandArgs] = process.argv.slice(2);
if (!command) throw new Error("usage: wrapper.mjs <agent-command> [args...]");
const mcpRemotePath = createRequire(import.meta.url).resolve("mcp-remote/dist/proxy.js");
const debugLogPath = process.env.VIBE_ACP_DEBUG_LOG;
const handoffEnabled = process.env.VIBE_ACP_HANDOFF === "1";
let childPid;

function stringValue(value) {
  return typeof value === "string" ? value : null;
}

function numberValue(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function debug(event, fields = {}) {
  if (!debugLogPath) return;
  try {
    mkdirSync(dirname(debugLogPath), { recursive: true, mode: 0o700 });
    appendFileSync(debugLogPath, JSON.stringify({
      timestamp: new Date().toISOString(),
      event,
      wrapperPid: process.pid,
      ...(childPid === undefined ? {} : { childPid }),
      ...fields,
    }) + "\n", { encoding: "utf8", mode: 0o600 });
  } catch {}
}

function errorFields(error) {
  const data = error?.data && typeof error.data === "object" ? error.data : {};
  const code = error?.code;
  return {
    errorName: stringValue(error?.name) ?? "Error",
    errorCode: typeof code === "string" || typeof code === "number" ? code : null,
    errorSessionId: stringValue(data.session_id) ?? stringValue(data.sessionId),
    harnessCode: stringValue(data.harnessCode),
    holderPid: numberValue(data.process_id) ?? numberValue(data.processId),
  };
}

function lockHolders(inode) {
  const holders = new Set();
  for (const line of readFileSync("/proc/locks", "utf8").split("\n")) {
    const fields = line.trim().split(/\s+/);
    if (fields.length < 6 || fields[1] !== "FLOCK") continue;
    if (fields[5].split(":").pop() !== String(inode)) continue;
    const pid = Number(fields[4]);
    if (Number.isInteger(pid) && pid > 0) holders.add(pid);
  }
  return holders;
}

function verifiedHolder(sessionId) {
  if (typeof sessionId !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(sessionId)) return null;
  const home = process.env.VIBE_HOME || join(homedir(), ".vibe");
  const path = join(home, "logs", "session", "active", `${sessionId}.lock`);
  const diagnostic = JSON.parse(readFileSync(`${path}.json`, "utf8"));
  if (diagnostic.session_id !== sessionId) return null;
  const pid = diagnostic.process_id;
  if (!Number.isInteger(pid) || pid <= 1 || pid === process.pid || pid === childPid) return null;
  const inode = statSync(path).ino;
  if (!lockHolders(inode).has(pid)) return null;
  if (readFileSync(`/proc/${pid}/comm`, "utf8").trim() !== "vibe-acp") return null;
  return { pid, path, inode };
}

async function waitForRelease(holder) {
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    try {
      if (statSync(holder.path).ino !== holder.inode) return true;
    } catch (error) {
      if (error?.code === "ENOENT") return true;
      return false;
    }
    try {
      if (lockHolders(holder.inode).size === 0) return true;
    } catch {
      return false;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return false;
}

async function handoff(sessionId) {
  if (!handoffEnabled) return false;
  try {
    const holder = verifiedHolder(sessionId);
    if (!holder) return false;
    debug("handoff_start", { sessionId, holderPid: holder.pid });
    process.kill(holder.pid, "SIGTERM");
    const released = await waitForRelease(holder);
    debug("handoff_wait", { sessionId, holderPid: holder.pid, released });
    return released;
  } catch (error) {
    debug("handoff_error", { sessionId: stringValue(sessionId), ...errorFields(error) });
    return false;
  }
}

function requestFields(method, params) {
  const servers = Array.isArray(params?.mcpServers) ? params.mcpServers : [];
  return {
    method,
    sessionId: stringValue(params?.sessionId),
    mcpServerCount: servers.length,
    mcpServerTypes: servers.map((server) => stringValue(server?.type) ?? "unknown"),
  };
}

async function observed(method, params, operation) {
  const fields = requestFields(method, params);
  debug("request_start", fields);
  try {
    const response = await operation();
    debug("request_success", {
      method,
      sessionId: stringValue(response?.sessionId) ?? fields.sessionId,
    });
    return response;
  } catch (error) {
    debug("request_error", { ...fields, ...errorFields(error) });
    throw error;
  }
}

function stdioForHttp(server) {
  const args = [mcpRemotePath, server.url, "--protocol", "auto", "--transport", "http-only", "--no-oauth"];
  const env = [];
  server.headers.forEach((header, index) => {
    const name = `VIBE_MCP_HEADER_${index}`;
    env.push({ name, value: header.value });
    args.push("--header", `${header.name}: \${${name}}`);
  });
  return { type: "stdio", name: server.name, command: process.execPath, args, env };
}

const caller = new acp.McpOverAcpCaller({
  clientInfo: { name: "vibe-ts-polyfill", version: "1" },
});
const sessions = new WeakMap();
const bridge = new McpOverAcpHttpBridge(caller, {
  attribution: ({ connection, serverId }) => sessions.get(connection)?.get(serverId),
});

debug("wrapper_start", { path: stringValue(process.env.PATH) });
let outerConnection;
const child = spawn(command, commandArgs, {
  stdio: ["pipe", "pipe", "inherit"],
});
childPid = child.pid;
child.once("spawn", () => debug("child_spawn"));
child.once("error", (error) => {
  process.exitCode = 1;
  debug("child_error", errorFields(error));
  outerConnection?.close(error);
});

const innerApp = acp.client({ name: "vibe-ts-polyfill-inner" })
  .onRequest("*", ({ method, params, signal }) =>
    outerConnection.client.request(method, params, { signal }),
  )
  .onNotification("*", ({ method, params }) =>
    outerConnection.client.notify(method, params),
  );
const innerConnection = innerApp.connect(acp.ndJsonStream(
  Writable.toWeb(child.stdin),
  Readable.toWeb(child.stdout),
));
async function openSession(method, params, client, signal) {
  return observed(method, params, async () => {
    const declared = params.mcpServers ?? [];
    const adapted = await bridge.adaptServers(client, declared);
    const backendServers = adapted.map((server, index) =>
      acp.isMcpServerAcp(declared[index]) ? stdioForHttp(server) : server,
    );
    debug("mcp_adapted", {
      method,
      sessionId: stringValue(params?.sessionId),
      adaptedServerCount: adapted.length,
      backendServerTypes: backendServers.map((server) => stringValue(server?.type) ?? "unknown"),
    });
    const request = () => innerConnection.agent.request(method, {
      ...params,
      mcpServers: backendServers,
    }, { signal });
    let response;
    try {
      response = await request();
    } catch (error) {
      const duplicateLoad = method === acp.methods.agent.session.load && error?.code === -31011;
      if (!duplicateLoad || !(await handoff(params.sessionId))) throw error;
      debug("handoff_retry", { method, sessionId: stringValue(params?.sessionId) });
      response = await request();
    }
    if (response === null) return response;
    const sessionId = response.sessionId ?? params.sessionId;
    const connection = bridge.connection(client);
    let byServer = sessions.get(connection);
    if (!byServer) {
      byServer = new Map();
      sessions.set(connection, byServer);
    }
    for (const server of declared) {
      if (acp.isMcpServerAcp(server)) byServer.set(server.serverId, { sessionId });
    }
    return response;
  });
}

const outerApp = acp.agent({ name: "vibe-ts-polyfill" })
  .onNotification(acp.methods.agent.mcp.message, caller.handleNotification)
  .onRequest(acp.methods.agent.initialize, ({ params, signal }) =>
    observed(acp.methods.agent.initialize, params, async () => {
      const response = await innerConnection.agent.request(
        acp.methods.agent.initialize,
        params,
        { signal },
      );
      return {
        ...response,
        agentCapabilities: {
          ...response.agentCapabilities,
          mcpCapabilities: {
            ...response.agentCapabilities?.mcpCapabilities,
            http: true,
            acp: true,
          },
        },
      };
    }),
  )
  .onRequest(acp.methods.agent.session.new, ({ params, client, signal }) =>
    openSession(acp.methods.agent.session.new, params, client, signal),
  )
  .onRequest(acp.methods.agent.session.load, ({ params, client, signal }) =>
    openSession(acp.methods.agent.session.load, params, client, signal),
  )
  .onRequest(acp.methods.agent.session.resume, ({ params, client, signal }) =>
    openSession(acp.methods.agent.session.resume, params, client, signal),
  )
  .onRequest(acp.methods.agent.session.fork, ({ params, client, signal }) =>
    openSession(acp.methods.agent.session.fork, params, client, signal),
  )
  .onRequest("*", ({ method, params, signal }) =>
    observed(method, params, () =>
      innerConnection.agent.request(method, params, { signal }),
    ),
  )
  .onNotification("*", ({ method, params }) =>
    innerConnection.agent.notify(method, params),
  );

outerConnection = outerApp.connect(acp.ndJsonStream(
  Writable.toWeb(process.stdout),
  Readable.toWeb(process.stdin),
));

child.once("exit", (code, signal) => {
  debug("child_exit", { exitCode: numberValue(code), exitSignal: stringValue(signal) });
  outerConnection.close(new Error(`agent exited: code=${code} signal=${signal}`));
});
await outerConnection.closed;
debug("outer_closed");
try {
  innerConnection.close();
} catch (error) {
  debug("inner_close_error", errorFields(error));
}
if (childPid !== undefined) {
  child.kill();
  debug("child_kill_sent");
}
