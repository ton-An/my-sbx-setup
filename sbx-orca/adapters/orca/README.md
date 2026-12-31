# SBX Orca — Orca plugin

The Orca adapter uses a `trusted-worker` for Docker REST requests and a
components panel. It has no build step or npm dependencies inside the plugin,
stores no credentials, and requests only Orca's `storage:own` capability.

## Authentication: no saved passwords, no borrowed client IDs

- **Docker (interim):** paste a short-lived access token into the panel. It is
  held **only in worker memory** — never in settings, files, or environment
  variables. Restarting the worker means providing it again. Docker's dynamic
  client registration was tested on 2026-12-31: registration succeeded, but
  device login was disallowed and the client was not authorized for Docker's
  API audience. The encrypted/keychain-backed `sbx` session has no supported
  token export, so this plugin does not read it. Browser login needs a dedicated
  client registered and authorized by Docker; no third-party ID is hardcoded.
- **Tailscale:** no laptop credential at all. Each sandbox prints a one-time
  login URL on boot; the worker reads it via API exec and the panel shows it
  as an "Approve Tailscale login" magic link. One browser approval per
  sandbox; the node joins as **your user**, so scope tailnet ACLs accordingly.
- Only non-secret kit refs, TTL, and the sandbox list live in Orca storage. TTL
  defaults to 3600 seconds (one hour). Tailscale's interactive login chooses the
  tailnet, so there is no unused tailnet setting.

## Files

| Path | What it is |
|---|---|
| `orca-plugin.json` | Manifest v2: panel and the sole `storage:own` capability |
| `worker/main.ts` | Self-contained TypeScript worker: in-memory token, Docker REST, Tailscale login-link relay, `sbx.*` handlers |
| `src/panel.tsx` | Components panel: token entry, persisted kit refs and TTL, magic links, sandbox list, create form |
| `src/protocol.ts` | Typed panel ↔ worker contract (requests and events) |

## State management

Orca-native, with no external library or custom state files. Persistent atoms
back the sandbox list, kit refs, and TTL with `orca.storage`; the worker also uses
`orca.storage.set` directly and posts `sbx.updated` after every mutation.
Computed state uses `derived` (running-count badge). Login links arrive as
panel events (`sbx.tailscaleLogin`).

## Install and develop

```sh
cd sbx-orca/adapters/orca
orca plugin dev load .   # loads the plugin and writes .orca/types for typechecking
npx tsc -p .             # optional typecheck, needs the generated .orca/types
```

Approve the plugin in Settings → Plugins and grant only `storage:own`, then
open the SBX Orca panel and enter the kit refs (base workload first) and TTL
(default 3600 seconds). The
plugin requests no workspace, agent, terminal, notification, settings, or
secret-store access. `trusted-worker` is the least execution profile that can
run the Docker REST worker.

## Manual verification checklist

1. **Docker token:** obtain a short-lived token from Docker and paste it into
   the panel. It is used from memory only and never saved. (A browser-based
   login flow is being decided; see "Known limitations".)
2. **List:** the panel shows your existing cloud sandboxes.
3. **Create:** enter a name and press Create. Creation is asynchronous;
   refresh after ~30 seconds.
4. **Tailscale magic link:** the panel shows "Approve Tailscale login".
   Click it, approve in the browser, and the node appears in the Tailscale
   admin console as your user.
5. **Inside the sandbox** (Docker console terminal, or `sbx --cloud exec` for
   debugging only): `tailscale status`, `tailscale serve status` (tcp 6768),
   `orca --version`, `tail /tmp/orca-server.log`, loopback listener on 6768.
6. **Pair the desktop (manual in v1):** run
   `orca pair --address <node>.<tailnet>:6768` inside the sandbox and paste
   the access link under Settings → Remote hosts → Add server.
7. **Pair the phone:** Orca Mobile via the tailnet address, or
   `orca pair --mobile --relay` inside the sandbox for Orca Relay.
8. **Lifecycle:** Stop/Start buttons work; resume from the phone through
   Docker's Sandboxes web console; clients reconnect after a resume.
9. **Egress:** watch the sandbox policy logs for denied hosts and extend
   `../../kits/orca-server` (Orca auth/relay) and agent kits (provider APIs).

## Known limitations

- **Docker auth is interim** (memory-only token entry). Self-service dynamic
  registration did not yield a usable API client, and `sbx` credentials cannot
  be exported through a supported command. A dedicated sbx-orca client must be
  registered and authorized by Docker before browser login can replace this.
- The Docker REST request/response shapes live in the `api` helper in
  `worker/main.ts`; confirm them against the OpenAPI spec on first run.
- The exec request/response shape used to read the Tailscale login URL is
  isolated in `execInSandbox`; confirm it against the OpenAPI spec on first
  run. If the cloud API rejects the provided token directly, an identity
  exchange step may be needed in the `api` helper.
- Create is asynchronous: the panel shows the sandbox after a refresh.
- Pairing is manual in v1 (step 6); API-driven pairing automation is planned.
- The worker is one self-contained `.ts` module; relative imports between
  worker files are deliberately avoided (resolution unverified). Panel
  relative imports (`./protocol`) are documented and used.
- `src/client.ts` (SDK-based, token-source auth) remains the core for local
  tooling and future adapters.
