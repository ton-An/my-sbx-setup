# SBX Orca — Orca plugin

The Orca adapter uses a `trusted-worker` for Docker and Tailscale API requests
and a components panel. It has no build step or npm dependencies inside the
plugin. It requests only `storage:own` and `secrets:own`.

## One-time setup

1. Unlock Orca's OS keyring. The panel reports `os-keyring` only when Orca can
   protect secrets at rest; credential saves fail otherwise.
2. Create a [Docker PAT](https://docs.docker.com/sandboxes-api/authentication/)
   with **Allow Cloud Sandboxes access** (`sandbox:use`) and **Repo Read-only**
   for kit resolution. This is a token, not your Docker account password.
3. In Tailscale, create `tag:sandbox` and an OAuth client with **`auth_keys`
   write** scoped to that tag. See [Tailscale OAuth clients](https://tailscale.com/kb/1215/oauth-clients).
4. Approve the plugin in Settings → Plugins and grant `storage:own` and
   `secrets:own`. Open SBX Orca and enter:
   - Docker username and PAT
   - Tailnet name, or `-` for the default tailnet
   - Tailscale OAuth client ID and secret
5. Press **Save login**. Orca validates both token exchanges before storing the
   PAT and client secret. Password inputs are masked, cleared after saving, and
   never read back from the secret store into the panel.

## Authentication and state

- Docker's PAT and Tailscale's client secret live only in `orca.secrets`.
  Short-lived Docker bearer tokens and Tailscale API tokens are cached in worker
  memory and renewed. **Clear saved login** deletes both long-lived secrets.
- For each sandbox, the worker mints a **single-use, ephemeral, pre-approved,
  `tag:sandbox` auth key**. After creation it runs `tailscale up` through the
  authenticated process API with the key as one argv value. The key is not put
  in plugin storage, ordinary settings, or sandbox environment metadata, and
  Tailscale revokes it after use. The long-lived OAuth secret never enters the
  sandbox.
- If Tailscale OAuth is not configured, the previous one-time browser login
  link remains as a manual fallback.
- Non-secret username, tailnet, client ID, kit refs, TTL, and sandbox state use
  `orca.storage`. TTL defaults to 3600 seconds (one hour). Persistent atoms and
  `derived` provide panel state; no custom state files or external library.

## Files

| Path | What it is |
|---|---|
| `orca-plugin.json` | Manifest v2: panel, `storage:own` + `secrets:own` |
| `worker/main.ts` | Credential validation, token renewal, Docker REST/process exec, Tailscale key minting and join |
| `src/panel.tsx` | Masked credential inputs, saved-status badges, kit refs, TTL, sandbox controls |
| `src/protocol.ts` | Typed panel ↔ worker contract; never includes saved secret values in status responses |

## Install and develop

```sh
cd sbx-orca/adapters/orca
orca plugin dev load .   # loads the plugin and writes .orca/types for typechecking
npx tsc -p .             # optional typecheck, needs the generated .orca/types
```

The plugin requests no workspace, agent, terminal, notification, settings, or
other host access. `trusted-worker` is the least execution profile that can run
the Docker REST worker.

## Manual verification checklist

1. **Saved login:** the panel reports OS-keyring protection and saved Docker /
   automatic Tailscale status. Invalid credentials are rejected before saving.
2. **List:** the panel shows existing cloud sandboxes without re-entering the PAT.
3. **Create:** use `docker.io/antonswebfabrik/base-set:0.2.0` plus any workflow
   kits, enter a name, and press Create. Creation is asynchronous; refresh later.
4. **Automatic Tailscale:** no browser prompt appears. The panel reports the
   connection and the node appears in the Tailscale admin console as `tag:sandbox`.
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
9. **Manual fallback:** without Tailscale OAuth, the panel shows the one-time
   login link instead. Configure OAuth to remove that prompt.
10. **Egress:** watch policy logs for denied hosts and extend
    `../../kits/orca-server` (Orca auth/relay) and agent kits (provider APIs).

## Known limitations

- Docker has no usable self-service OAuth registration for this plugin, so the
  documented PAT flow is used. The account password is never requested. Docker
  OAuth browser login would require a dedicated client registered by Docker.
- The one-use Tailscale key briefly exists in worker memory and process argv.
  It is single-use and ephemeral; the long-lived OAuth client secret is never
  sent to the sandbox.
- Runtime behavior still needs a real Orca/Desktop, Docker Cloud and Tailscale
  account. Create is asynchronous, and pairing remains manual in v1.
- Kits must be published to the Docker Hub refs above before creating sandboxes.
- `src/client.ts` (SDK-based, token-source auth) remains the core for local
  tooling and future adapters.
