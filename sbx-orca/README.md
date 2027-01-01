# sbx-orca

Docker Cloud Sandboxes controlled from Orca. Agent-agnostic, adapter-agnostic.
No SSH, no `sbx` CLI on the control path, no manager host, no custom webpage.
Long-lived credentials stay in Orca's OS-keyring-encrypted secret store, never
in the repo, settings, or plaintext files.

## What's here

| Path | What it is |
|---|---|
| `src/` | Shared core: SDK client and operations, PAT token source, Tailscale setup, kit refs and names |
| `adapters/orca/` | Thin Orca adapter: panel, secret/storage integration and worker handlers |
| `adapters/orca/dist/` | Committed runnable worker/panel bundles and third-party notices; generated, do not edit |
| `scripts/build.mjs` | Reproducible esbuild build for both plugin entries |
| `kits/` | v3 kits: `tailscale` (v3.1.4, automatic OAuth join), `orca-server`, `base-set` |

## Develop

```sh
npm ci
npm run typecheck
npm run build
```

After changing source, rerun `npm run build` and commit the updated `dist/`.
Orca does not run `npm install`; the SDK and its dependencies are bundled into
`dist/worker.mjs`. The panel is bundled too. `node_modules/` is never committed.

For Orca typings and the adapter typecheck:

```sh
orca plugin types adapters/orca
npm run typecheck:orca
cd adapters/orca && orca plugin dev load .
```

Follow `adapters/orca/README.md` for setup and runtime verification.

## Publication

The normal community directory requires `orca-plugin.json` at the root of a
dedicated public repository. This multi-project repository is a development
layout, not a directly listable community plugin. A publication repository must
contain the manifest at its root plus the readable core/adapter source, package
lockfile, build script and committed `dist/`. Validate the release, push a
`vX.Y.Z` tag matching the manifest, and add the `orca-plugin` topic. Check
third-party redistribution licenses before publishing; the SDK's npm metadata
currently does not declare a license.

## Notes

- Control plane: Docker cloud API through `@docker/sandbox-sdk`. Data plane: Tailscale in userspace mode (the cloud rejects privileged/TUN), inbound via `tailscale serve` TCP forward to `orcad` on loopback :6768.
- **Docker:** the panel takes a username and PAT, never the account password. The PAT needs Cloud Sandboxes access (`sandbox:use`) and Repo Read-only for kits. It is stored with `orca.secrets`; the SDK caches only short-lived bearer tokens in worker memory and reads the PAT again only when renewal is required.
- **Tailscale:** an OAuth client restricted to `auth_keys` write and the configured tag (Settings → Tailscale tag, default `tag:ai-sandbox`) is stored with `orca.secrets`. The core probes the sandbox for Tailscale (including merged sets), mints a single-use, ephemeral, pre-approved key for that tag when needed, and supplies it through authenticated exec argv. It is not written to plugin storage or sandbox environment metadata. Without OAuth configuration, the one-time browser link remains as a fallback.
- Create/start/stop/delete use non-blocking SDK operations. The worker waits for completion in the background, runs Tailscale setup after create and start, reuses an already-running node, then refreshes panel state, so panel requests do not wait for sandbox readiness. The worker posts `sbx.operation` phase events (`waiting`, `tailscale`, `done`, `error`) that the panel shows as per-action spinners and status lines; the panel also re-lists sandboxes every 15 seconds while it is visible, and keeps a subtle manual refresh button.
- Phone: Orca Mobile for agent work (pairing over the tailnet or Orca Relay), Docker's Sandboxes web console for resume/stop. No creation from the phone (accepted limitation for now).
- Pairing: every sandbox row has a **Pair** button; the worker mints the access link inside the sandbox (`orca-ide pair --address <node>.<tailnet>:6768`, as the `agent` user) and the panel displays it next to the server. The one remaining manual step is pasting the link into Orca's Settings → Remote Orca Servers → Add Server — Orca's plugin API exposes no way to register a paired server, and the desktop does not handle `orca://` pairing deep links.
- `kits/orca-server` runtime egress hosts are provisional until confirmed from policy logs.
- The default `docker.io/sbx/shell:1.0.0` workload is published for linux/amd64 and linux/arm64 and works for a plain-shell smoke test. Existing panels with the former invalid `docker.io/docker/sbx-kit-shell:1.0.0` value are migrated automatically.
- The refs under `docker.io/antonswebfabrik/` are **publish targets** for the full Orca/Tailscale setup. Run `.github/workflows/publish-orca-kits.yml` through workflow dispatch to push `orca-server:0.1.1`, `tailscale:3.1.4`, then `base-set:0.2.5` to Docker Hub with version, commit-SHA, and `latest` tags before using `base-set`. Kit and secret changes require sandbox recreation. TTL defaults to 3600 seconds; expired sandboxes stop so they can be resumed.
