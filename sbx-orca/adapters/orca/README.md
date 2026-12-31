# SBX Orca — Orca plugin (v2.1)

The Orca adapter: a `trusted-worker` plugin with a components panel, following
Orca's `hello-worker-panel` example pattern. No build step, no npm dependencies
inside the plugin, and **no stored credentials anywhere**.

## Authentication: no saved passwords, no borrowed client IDs

- **Docker (interim):** paste a short-lived access token into the panel. It is
  held **only in worker memory** — never in settings, files, or environment
  variables. Restarting the worker means providing it again. The chosen final
  model is a **dedicated OAuth client registered with Docker for sbx-orca**
  (authorization code + PKCE, public client, loopback redirect); until Docker
  issues the client ID, auth stays memory-only token entry.
- An earlier iteration hardcoded Docker CLI's own OAuth client ID for a
  device-code flow. That was removed: the client identity belongs to Docker,
  not to this plugin, and hardcoding a third party's OAuth client is wrong.
  The final Docker auth model is being decided — see "Known limitations".
- **Tailscale:** no laptop credential at all. Each sandbox prints a one-time
  login URL on boot; the worker reads it via API exec and the panel shows it
  as an "Approve Tailscale login" magic link. One browser approval per
  sandbox; the node joins as **your user**, so scope tailnet ACLs accordingly.
- Only non-secret config (tailnet name, kit refs, TTL) lives in plugin
  settings, with environment-variable fallbacks.

## Files

| Path | What it is |
|---|---|
| `orca-plugin.json` | Manifest v2: panel, non-secret settings, `storage:own` + `settings:own` |
| `worker/main.ts` | Self-contained TypeScript worker: config, in-memory token, Docker REST, Tailscale login-link relay, `sbx.*` handlers |
| `src/panel.tsx` | Components panel: token entry, magic links, sandbox list, create form |
| `src/protocol.ts` | Typed panel ↔ worker contract (requests and events) |

## State management

Orca-native, no external library (panels have no bundler, so zustand/redux
cannot load). The sandbox list is a persistent atom
(`atom("sandboxes", [], { persist: "storage" })`) backed by `orca.storage`;
the worker writes it and posts `sbx.updated` after every mutation; the panel
subscribes with `plugin.on`. Computed state uses `derived` (running-count
badge). Login links arrive as panel events (`sbx.tailscaleLogin`).

## Install and develop

```sh
cd sbx-orca/adapters/orca
orca plugin dev load .   # loads the plugin and writes .orca/types for typechecking
npx tsc -p .             # optional typecheck, needs the generated .orca/types
```

Approve the plugin in Settings → Plugins (full access, one time), set the
non-secret settings (tailnet, kit refs — base workload first, TTL), then open
the SBX Orca panel.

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

- **Docker auth is interim** (memory-only token entry) pending registration of
  a dedicated OAuth client for sbx-orca with Docker (authorization code +
  PKCE, public client, loopback redirect). The registration request has been
  drafted; once Docker issues the client ID, the browser flow will be
  implemented against it. No third-party client IDs are hardcoded.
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
