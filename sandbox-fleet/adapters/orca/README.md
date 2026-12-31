# Sandbox Fleet — Orca plugin (v1)

The Orca adapter: a `trusted-worker` plugin with a components panel, following
Orca's `hello-worker-panel` example pattern. No build step, no npm dependencies
inside the plugin (Orca plugins ship without `node_modules`).

## Files

| Path | What it is |
|---|---|
| `orca-plugin.json` | Manifest v2: panel, settings, `storage:own` + `settings:own` capabilities |
| `worker/main.mjs` | Worker: `fleet.list/create/start/stop/remove` panel handlers, config from settings or env |
| `worker/docker.mjs` | Docker cloud REST in one isolated module (Hub login → JWT, `/v0/sandboxes`) |
| `worker/tailscale.mjs` | Ephemeral, single-use, `tag:sandbox` key minting via the Tailscale API |
| `src/panel.tsx` | Components panel: fleet list, create form, start/stop/delete buttons |
| `src/protocol.ts` | Typed panel ↔ worker contract (`PluginRequests`) |

## Install and develop

```sh
cd sandbox-fleet/adapters/orca
orca plugin dev load .   # loads the plugin and writes .orca/types for typechecking
npx tsc -p .             # optional typecheck, needs the generated .orca/types
```

Approve the plugin in Settings → Plugins (full access, one time), fill in the
plugin settings (Docker username + PAT, Tailscale OAuth client ID + secret,
tailnet, kit refs — base workload first), then open the Sandbox Fleet panel.
Every setting also has an environment-variable fallback (see the manifest
descriptions), so secrets do not have to live in Orca's settings storage.

## Manual verification checklist

This replaces automated spikes; run it on your machine with your credentials.

1. **List:** the panel shows your existing cloud sandboxes (`fleet.list`).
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

- `worker/docker.mjs` is the only place that knows the REST auth flow
  (Docker Hub login → JWT) and the request/response shapes. Confirm them
  against the OpenAPI spec on first run and adjust only that module.
- Create is asynchronous: the panel shows the sandbox after a refresh, not
  instantly.
- Pairing is manual in v1 (step 5); API-driven pairing automation is planned.
- The worker is dependency-free fetch code. `src/client.ts` (SDK-based) remains
  the core for local tooling and future adapters; switching the worker to the
  SDK depends on npm resolution inside Orca workers, which is unverified.
