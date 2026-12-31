# sbx-orca

Docker Cloud Sandboxes controlled from Orca. Agent-agnostic, adapter-agnostic.
No SSH, no `sbx` CLI on the control path, no manager host, no custom webpage.
Long-lived credentials stay in Orca's OS-keyring-encrypted secret store, never
in the repo, settings, or plaintext files.

## What's here

| Path | What it is |
|---|---|
| `adapters/orca/` | The Orca plugin: panel + worker. **Start here** — setup, auth model and verification checklist |
| `src/` | `sandbox-core`: SDK client wrapper (`@docker/sandbox-sdk`, token-source auth), config, kit refs, names |
| `kits/` | v3 kits: `tailscale` (v3.1, automatic or manual join), `orca-server`, `base-set` |

## Develop

```sh
npm install
npm run typecheck
```

Plugin: `cd adapters/orca && orca plugin dev load .` — then follow `adapters/orca/README.md`.

## Notes

- Control plane: Docker cloud API only. Data plane: Tailscale in userspace mode (the cloud rejects privileged/TUN), inbound via `tailscale serve` TCP forward to `orcad` on loopback :6768.
- **Docker:** the panel takes a username and PAT, never the account password. The PAT needs Cloud Sandboxes access (`sandbox:use`) and Repo Read-only for kits. It is stored with `orca.secrets`; only the exchanged short-lived bearer token is cached in memory.
- **Tailscale:** an OAuth client restricted to `auth_keys` write and `tag:sandbox` is stored with `orca.secrets`. The worker mints a single-use, ephemeral, pre-approved key per sandbox and supplies it through authenticated exec argv. It is not written to plugin storage or sandbox environment metadata. Without OAuth configuration, the one-time browser link remains as a fallback.
- Phone: Orca Mobile for agent work (pairing over the tailnet or Orca Relay), Docker's Sandboxes web console for resume/stop. No creation from the phone (accepted limitation for now).
- Pairing is manual in v1; API-driven pairing automation is planned.
- `kits/orca-server` runtime egress hosts are provisional until confirmed from policy logs.
- Kits publish to Docker Hub only (the cloud refuses ghcr). The refs under `docker.io/antonswebfabrik/` are **publish targets**: build and push `orca-server`, `tailscale` and `base-set` there first (adapt `.github/workflows/publish-kits.yml`), then create sandboxes. Kit and secret changes require sandbox recreation. TTL is configurable in the panel and defaults to 3600 seconds (one hour); expired sandboxes stop so they can be resumed.
