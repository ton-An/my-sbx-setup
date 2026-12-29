# Vibe ACP cloud bridge

`wrapper.mjs` lets Narwhal cloud sessions use an unmodified `vibe-acp`. It is a small Node wrapper around the official TypeScript MCP-over-ACP HTTP bridge and `mcp-remote`; it replaces the earlier Python proxy.

Narwhal launches the wrapper instead of `vibe-acp`. The wrapper starts Vibe and forwards ordinary ACP traffic. Its initialize response adds `mcpCapabilities.acp: true` and `mcpCapabilities.http: true`.

For each Narwhal MCP declaration with `type: "acp"`, the wrapper starts the official bridge on authenticated loopback HTTP and gives Vibe a stdio declaration running `mcp-remote --protocol auto --transport http-only --no-oauth`. Vibe therefore uses its working stdio MCP client while the bridge carries the session attribution over ACP. Other MCP declarations pass through unchanged. There is no public listener, tunnel, or additional network permission.

The wrapper supports session new, load, resume and fork, MCP discovery, tool listing and calls, notifications, and cancellation. Header values reach `mcp-remote` through environment expansion rather than literal command arguments.

## Packaging

The recipe installs exact dependency versions with `npm ci` at build time:

- `@agentclientprotocol/sdk` 2.16.1
- `mcp-remote` 0.20.0

It includes a private Node 24 runtime under `/opt/vibe-acp`, so the companion does not depend on or replace the workload's Node installation. The kit command launches that runtime with `wrapper.mjs` and `/home/agent/.local/bin/vibe-acp` from the required Vibe kit. The absolute executable path avoids depending on the ACP launcher's `PATH`. No npm install or registry access is needed at runtime.

## Temporary automatic handoff

This branch sets `VIBE_ACP_HANDOFF=1`. When `session/load` fails with `-31011`, the wrapper checks the default Vibe lease directory, validates the session ID, confirms that the recorded PID currently holds that exact kernel lock and is named `vibe-acp`, sends that process one `SIGTERM`, waits up to five seconds for the lease to be released, and retries the load once.

**The original tab disconnects and any active turn there is cancelled.** The wrapper never escalates to `SIGKILL`, does not hand off other methods or errors, and leaves the behavior unchanged when `VIBE_ACP_HANDOFF` is unset. Custom `session_logging.save_dir` locations are not supported by this temporary handoff. Missing sessions (`-32602`) are not replaced automatically; stale Narwhal identities still need to be recreated.

## Temporary startup diagnostics

This diagnostic branch sets `VIBE_ACP_DEBUG_LOG` to `/home/agent/.vibe/logs/acp-wrapper-debug.jsonl`. The wrapper appends JSON lines containing timestamps, wrapper and child PIDs, `PATH`, ACP methods and session IDs, MCP declaration counts and types, exit details, and allowlisted error metadata (`errorName`, `errorCode`, `errorSessionId`, `harnessCode`, and `holderPid`).

It does not log prompts, message contents, MCP URLs or headers, credentials, error messages, or the full environment. Logging is inactive when `VIBE_ACP_DEBUG_LOG` is unset. Remove the kit's debug environment entry and the diagnostic instrumentation after capturing the Narwhal failure; this branch is not the final cleanup.

## Vibe limitations

Vibe exposes these client-declared MCP tools through `run_typescript`, not as top-level model tools. With the server named `narwhal`, the tested call pattern is:

```ts
async function main() {
  return await tools.mcp_narwhal.narwhal_channel_post({ text: "hello" });
}
```

Programmatic calls have Vibe's 60-second budget. Session ID attribution is covered by the local strict-provider checks; `toolCallId` attribution is not yet proven.

Real Narwhal cloud behavior and real-model behavior still require validation after publishing. Local fake-model and strict simulated-provider checks cannot verify Narwhal's private client implementation or Docker cloud provisioning.
