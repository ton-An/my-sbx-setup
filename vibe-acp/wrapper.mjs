#!/usr/bin/env node
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { Readable, Writable } from "node:stream";
import * as acp from "@agentclientprotocol/sdk/unstable";
import { McpOverAcpHttpBridge } from "@agentclientprotocol/sdk/experimental/mcp-http";

const [command, ...commandArgs] = process.argv.slice(2);
if (!command) throw new Error("usage: wrapper.mjs <agent-command> [args...]");
const mcpRemotePath = createRequire(import.meta.url).resolve("mcp-remote/dist/proxy.js");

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

let outerConnection;
const child = spawn(command, commandArgs, {
  stdio: ["pipe", "pipe", "inherit"],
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
  const declared = params.mcpServers ?? [];
  const adapted = await bridge.adaptServers(client, declared);
  const backendServers = adapted.map((server, index) =>
    acp.isMcpServerAcp(declared[index]) ? stdioForHttp(server) : server,
  );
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
}

const outerApp = acp.agent({ name: "vibe-ts-polyfill" })
  .onNotification(acp.methods.agent.mcp.message, caller.handleNotification)
  .onRequest(acp.methods.agent.initialize, async ({ params, signal }) => {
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
  })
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
    innerConnection.agent.request(method, params, { signal }),
  )
  .onNotification("*", ({ method, params }) =>
    innerConnection.agent.notify(method, params),
  );

outerConnection = outerApp.connect(acp.ndJsonStream(
  Writable.toWeb(process.stdout),
  Readable.toWeb(process.stdin),
));

child.once("exit", (code, signal) => {
  outerConnection.close(new Error(`agent exited: code=${code} signal=${signal}`));
});
await outerConnection.closed;
innerConnection.close();
child.kill();
