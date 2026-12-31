# sbx-orca

Docker Cloud Sandboxes controlled from Orca. Agent-agnostic, adapter-agnostic.
No SSH, no `sbx` CLI on the control path, no manager host, no custom webpage,
**no stored credentials**.

## What's here

| Path | What it is |
|---|---|
| `adapters/orca/` | The Orca plugin: panel + worker. **Start here** — its README has install steps, the auth model and the verification checklist |
| `src/` | `sandbox-core`: SDK client wrapper (`@docker/sandbox-sdk`, token-source auth), config, kit refs, names |
| `kits/` | v3 kits: `tailscale` (v3, login-link join), `orca-server`, `base-set` |

## Develop

```sh
npm install
npm run typecheck
```

Plugin: `cd adapters/orca && orca plugin dev load .` — then follow `adapters/orca/README.md`.

## Notes

- Control plane: Docker cloud API only. Data plane: Tailscale in userspace mode (the cloud rejects privileged/TUN), inbound via `tailscale serve` TCP forward to `orcad` on loopback :6768.
- **No stored credentials, anywhere.** The Docker token is entered in the panel and held in worker memory only — never in settings, files, or env. Docker's self-service client registration did not produce a client authorized for its API, and `sbx` has no supported session-token export; a browser flow therefore needs a dedicated client registered and authorized by Docker. No third-party client IDs are hardcoded.
- Tailscale needs no laptop credential either: each sandbox prints a one-time login URL, shown in the panel as a magic link. One browser approval per sandbox; nodes join as your user (not tagged), so scope tailnet ACLs accordingly. Zero-touch key minting was removed: it requires a stored OAuth secret, which conflicts with the no-stored-credentials rule.
- Phone: Orca Mobile for agent work (pairing over the tailnet or Orca Relay), Docker's Sandboxes web console for resume/stop. No creation from the phone (accepted limitation for now).
- Pairing is manual in v1; API-driven pairing automation is planned.
- `kits/orca-server` runtime egress hosts are provisional until confirmed from policy logs.
- Kits publish to Docker Hub only (the cloud refuses ghcr). The refs under `docker.io/antonswebfabrik/` are **publish targets**: build and push `orca-server`, `tailscale` and `base-set` there first (adapt `.github/workflows/publish-kits.yml`), then create sandboxes. Kit and secret changes require sandbox recreation. TTL is configurable in the panel and defaults to 3600 seconds (one hour); expired sandboxes stop so they can be resumed.
