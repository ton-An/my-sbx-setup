#!/usr/bin/env node
import { spawn } from "node:child_process";
import { appendFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import { Readable, Writable } from "node:stream";
import * as acp from "@agentclientprotocol/sdk/unstable";
import { McpOverAcpHttpBridge } from "@agentclientprotocol/sdk/experimental/mcp-http";

const [command, ...commandArgs] = process.argv.slice(2);
if (!command) throw new Error("usage: wrapper.mjs <agent-command> [args...]");
const mcpRemotePath = createRequire(import.meta.url).resolve("mcp-remote/dist/proxy.js");
const debugLogPath = process.env.VIBE_ACP_DEBUG_LOG;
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
    const response = await innerConnection.agent.request(method, {
      ...params,
      mcpServers: backendServers,
    }, { signal });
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
