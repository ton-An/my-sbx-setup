# SBX Orca — Orca plugin (v1)

The Orca adapter: a `trusted-worker` plugin with a components panel, following
Orca's `hello-worker-panel` example pattern. No build step, no npm dependencies
inside the plugin (Orca plugins ship without `node_modules`).

## Files

| Path | What it is |
|---|---|
| `orca-plugin.json` | Manifest v2: panel, settings, `storage:own` + `settings:own` capabilities; worker entry `worker/main.ts` |
| `worker/main.ts` | Self-contained TypeScript worker: config, Docker cloud REST, Tailscale key minting, `sbx.*` handlers, state writes |
| `src/panel.tsx` | Components panel: sandbox list, create form, start/stop/delete buttons |
| `src/protocol.ts` | Typed panel ↔ worker contract (`PluginRequests`, `PluginPanelEvents`) |

## State management

Orca-native, no external library. Panels have no bundler and only `orca` plus
relative imports load, so zustand/redux/etc. cannot work here. Instead:

- The sandbox list lives in a **persistent atom**:
  `atom("sandboxes", [], { persist: "storage" })` — reactive in the panel and
  backed by `orca.storage`, so it survives panel reloads.
- The worker is the writer: after every list/create/start/stop/remove it writes
  `orca.storage.set("sandboxes", ...)` and posts `sbx.updated`; the panel
  subscribes with `plugin.on("sbx.updated", ...)`.
- Computed state uses `derived` (e.g. the running-count badge).
- The panel triggers reloads with `plugin.request("sbx.refresh", {})`.

## Install and develop

```sh
cd sbx-orca/adapters/orca
orca plugin dev load .   # loads the plugin and writes .orca/types for typechecking
npx tsc -p .             # optional typecheck, needs the generated .orca/types
```

Approve the plugin in Settings → Plugins (full access, one time), fill in the
plugin settings (Docker username + PAT, Tailscale OAuth client ID + secret,
tailnet, kit refs — base workload first), then open the SBX Orca panel.
Every setting also has an environment-variable fallback (see the manifest
descriptions), so secrets do not have to live in Orca's settings storage.

## Manual verification checklist

1. **List:** the panel shows your existing cloud sandboxes (worker refresh →
   shared storage state → reactive atom).
2. **Create:** enter a name and press Create. Creation is asynchronous;
   refresh after ~30 seconds. The worker mints a single-use ephemeral key and
   passes it as the `TAILSCALE_AUTH_KEY` launch environment variable.
3. **Auto-join:** in the Tailscale admin console, a new ephemeral machine
   tagged `tag:sandbox` appears, named after the sandbox. This is the step
   that failed with the secret-store approach.
4. **Inside the sandbox** (Docker console terminal, or `sbx --cloud exec` for
   debugging only — the control path stays the API): `tailscale status`,
   `tailscale serve status` (tcp 6768 published), `orca --version`,
   `tail /tmp/orca-server.log`, and a loopback listener on 6768.
5. **Pair the desktop (manual in v1):** run
   `orca pair --address <node>.<tailnet>:6768` inside the sandbox and paste
   the access link under Settings → Remote hosts → Add server.
6. **Pair the phone:** Orca Mobile via the tailnet address, or run
   `orca pair --mobile --relay` inside the sandbox for Orca Relay.
7. **Lifecycle:** Stop/Start buttons work; resume from the phone through
   Docker's Sandboxes web console; clients reconnect after a resume.
8. **Egress:** watch the sandbox policy logs for denied hosts and extend
   `../../kits/orca-server` (Orca auth/relay) and agent kits (provider APIs).

## Known v1 limitations

- The Docker REST code inside `worker/main.ts` (Hub login → JWT, request and
  response shapes) is isolated in the `token`/`api` helpers. Confirm it against
  the OpenAPI spec on first run and adjust only those helpers.
- Create is asynchronous: the panel shows the sandbox after a refresh, not
  instantly.
- Pairing is manual in v1 (step 5); API-driven pairing automation is planned.
- The worker is one self-contained `.ts` module (Orca transpiles `.ts` mains
  since 1.4.246). Relative imports between worker files are deliberately
  avoided because their resolution is unverified; panel relative imports are
  documented and used (`./protocol`).
- `src/client.ts` (SDK-based) remains the core for local tooling and future
  adapters; switching the worker to the SDK depends on npm resolution inside
  Orca workers, which is unverified.
