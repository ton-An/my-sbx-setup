# SBX Orca — Orca plugin

The Orca adapter uses a `trusted-worker` and a components panel. It requests
only `storage:own` and `secrets:own`. Docker and Tailscale behavior lives in the
shared `../../src/` core; this adapter handles Orca secrets, storage, events and
panel requests. Esbuild bundles the core, SDK and panel into the committed
`dist/` entries loaded by the manifest.

## One-time setup

1. Unlock Orca's OS keyring. The panel reports `os-keyring` only when Orca can
   protect secrets at rest; credential saves fail otherwise.
2. Create a [Docker PAT](https://docs.docker.com/sandboxes-api/authentication/)
   with **Allow Cloud Sandboxes access** (`sandbox:use`) and **Repo Read-only**
   for kit resolution. This is a token, not your Docker account password.
3. In Tailscale, create `tag:ai-sandbox` (or another tag) and an OAuth client with
   **`auth_keys` write** scoped to that tag. See [Tailscale OAuth clients](https://tailscale.com/kb/1215/oauth-clients).
4. Approve the plugin in Settings → Plugins and grant `storage:own` and
   `secrets:own`. Open SBX Orca → Settings and enter:
   - Docker username and PAT
   - Tailnet name (leave blank for the default tailnet)
   - Tailscale tag (leave blank for `tag:ai-sandbox`; must match the OAuth client's scope)
   - Tailscale OAuth client ID and secret
5. Press **Save credentials**. The Docker PAT exchange is checked before storing the
   credentials. Tailscale credentials are not tested with a separate request;
   the first automatic join uses them and reports any failure. Password inputs
   are masked, cleared after saving, and never read back into the panel.

## Authentication and state

- Docker's PAT and Tailscale's client secret live only in `orca.secrets`.
  The SDK caches short-lived Docker bearer tokens in worker memory; its token
  source reads the PAT from Orca only when renewal is required. Tailscale API
  tokens are also short-lived and memory-only. **Clear saved credentials** deletes
  both long-lived secrets and discards both clients.
- For each sandbox, the core mints a **single-use, ephemeral, pre-approved auth
  key for the configured tag** (Settings → Tailscale tag, default `tag:ai-sandbox`).
  After creation or start it probes for Tailscale and
  runs `tailscale up` through the SDK process API with the key as one argv value
  when the node is not already running. The key is not put in plugin
  storage, ordinary settings, or sandbox environment metadata, and Tailscale
  revokes it after use. The long-lived OAuth secret never enters the sandbox.
- Tailscale OAuth is required for automatic joins; missing credentials are
  reported as an error.
- Non-secret username, tailnet, client ID, kit refs, TTL, and sandbox state use
  `orca.storage`. TTL defaults to 3600 seconds (one hour). Persistent atoms and
  `derived` provide panel state; no custom state files or external library.
- Create/start/stop/delete return after the SDK accepts the operation. The
  worker waits in the background, runs Tailscale setup after create and start,
  and refreshes the panel on completion. It posts `sbx.operation` events
  (`waiting` → `tailscale` → `done`, or `error`) per sandbox, which the panel
  renders as a spinner and status message on the affected row (or under the
  create field until the row exists). While the panel is visible it also
  re-lists sandboxes every 15 seconds; the header keeps a ghost icon refresh
  button for manual refreshes. Panel state tracks each action separately
  (`pendingActions`), so one in-flight request no longer disables every control.

## Files

| Path | What it is |
|---|---|
| `orca-plugin.json` | Manifest v2 loading `dist/worker.mjs` and `dist/panel.mjs` |
| `worker/main.ts` | Thin Orca credential/storage/event adapter and panel handlers |
| `src/panel.tsx` | Sandbox status, page navigation and sandbox controls |
| `src/_settings-page.tsx` | Masked credential inputs, kit refs and TTL |
| `src/protocol.ts` | Typed panel ↔ worker contract; never includes saved secret values |
| `dist/` | Generated runnable bundles and third-party notices; commit after every build |
| `../../src/` | Shared SDK operations, token renewal, exec polling and Tailscale setup |
| `../../scripts/build.mjs` | Reproducible esbuild build |

## Install and develop

From `sbx-orca/`:

```sh
npm ci
npm run typecheck
npm run build
orca plugin types adapters/orca
npm run typecheck:orca
cd adapters/orca
orca plugin dev load .
```

The plugin requests no workspace, agent, terminal, notification, settings, or
other host access. `trusted-worker` is the least execution profile that can run
the Docker SDK worker. It is full Node.js access, not a sandbox; capabilities
limit Orca host APIs, not files, processes or network.

## Manual verification checklist

1. **Saved login:** the panel reports OS-keyring protection and saved Docker /
   automatic Tailscale status. Invalid Docker credentials are rejected before
   saving; invalid Tailscale credentials surface on the first real join call.
2. **List:** the panel shows existing cloud sandboxes without re-entering the PAT.
3. **Create:** for a plain-shell smoke test, use the default
   `docker.io/sbx/shell:1.0.0`. For the full Orca/Tailscale setup, run the kit
   publishing workflow first, then use `docker.io/antonswebfabrik/base-set:0.2.5`
   plus any workflow kits. Creation is asynchronous; refresh later.
4. **Automatic Tailscale:** no browser prompt appears. The panel reports the
   connection and the node appears in the Tailscale admin console with the configured tag.
5. **Inside the sandbox** (Docker console terminal, or `sbx --cloud exec` for
   debugging only): `tailscale status`, `tailscale serve status` (tcp 6768),
   `orca-ide --version`, `tail /tmp/orca-server.log`, loopback listener on 6768.
6. **Pair the desktop:** press **Pair** on the sandbox row in the panel. The
   worker runs `orca-ide pair --address <node>.<tailnet>:6768` inside the
   sandbox (as the `agent` user) and shows the access link under the row;
   paste it once under Orca's Settings → Remote Orca Servers → Add Server.
   Orca's plugin API has no way to register the server itself, so the paste
   stays manual; the link is minted on demand, and each mint is a new grant
   (manage them with `orca-ide pair devices` / `pair revoke` in the sandbox).
7. **Pair the phone:** Orca Mobile via the tailnet address, or
   `orca-ide pair --mobile --relay` inside the sandbox for Orca Relay.
8. **Lifecycle:** Stop/Start buttons work; resume from the phone through
   Docker's Sandboxes web console; clients reconnect after a resume.
9. **Egress:** watch policy logs for denied hosts and extend
    `../../kits/orca-server` (Orca auth/relay) and agent kits (provider APIs).

## Known limitations

- Docker has no usable self-service OAuth registration for this plugin, so the
  documented PAT flow is used. The account password is never requested. Docker
  OAuth browser login would require a dedicated client registered by Docker.
- The one-use Tailscale key briefly exists in worker memory and process argv.
  It is single-use and ephemeral; the long-lived OAuth client secret is never
  sent to the sandbox.
- Runtime behavior still needs a real Orca/Desktop, Docker Cloud and Tailscale
  account. Create is asynchronous; pairing needs one paste into Orca's own
  Add Server UI (the panel mints and shows the link).
- Kits must be published to the Docker Hub refs above before creating sandboxes.
- The automatic community directory requires a dedicated repository with the
  manifest at its root. See `../../README.md` for the publication layout and
  third-party license check.
