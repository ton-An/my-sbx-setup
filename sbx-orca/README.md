# sbx-orca

Docker Cloud Sandboxes controlled from Orca. Agent-agnostic, adapter-agnostic.
No SSH, no `sbx` CLI on the control path, no manager host, no custom webpage.

## What's here

| Path | What it is |
|---|---|
| `adapters/orca/` | The Orca plugin: panel + worker. **Start here** — its README has install steps and the verification checklist |
| `src/` | `sandbox-core`: SDK client wrapper (`@docker/sandbox-sdk`), config, Tailscale key minting, kit refs, state |
| `kits/` | v3 kits: `tailscale` (v2), `orca-server`, `base-set` |

## Develop

```sh
npm install
npm run typecheck
```

Plugin: `cd adapters/orca && orca plugin dev load .` — then follow `adapters/orca/README.md`.

## Notes

- Control plane: Docker cloud API only. Data plane: Tailscale in userspace mode (the cloud rejects privileged/TUN), inbound via `tailscale serve` TCP forward to `orcad` on loopback :6768.
- Auto-join uses a single-use, ephemeral, `tag:sandbox`-scoped key passed as a launch env var — the one accepted exception to "no real secrets in sandboxes". sbx secret injection is header-only and Tailscale sends the key in the registration request body, so a secret-store key can never arrive.
- Phone: Orca Mobile for agent work (pairing over the tailnet or Orca Relay), Docker's Sandboxes web console for resume/stop. No creation from the phone (accepted limitation for now).
- Pairing is manual in v1; API-driven pairing automation is planned.
- `kits/orca-server` runtime egress hosts are provisional until confirmed from policy logs.
- Kits publish to Docker Hub only (the cloud refuses ghcr). The refs under `docker.io/antonswebfabrik/` are **publish targets**: build and push `orca-server`, `tailscale` and `base-set` there first (adapt `.github/workflows/publish-kits.yml`), then create sandboxes. Kit and secret changes require sandbox recreation; cloud sandboxes start with a 1h TTL (the plugin sets a longer one at creation).
