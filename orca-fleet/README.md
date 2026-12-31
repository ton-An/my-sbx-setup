# orca-fleet

Agent-agnostic, adapter-agnostic Docker Cloud Sandboxes fleet, controlled from Orca.
No SSH, no `sbx` CLI on the control path: lifecycle goes through the Docker Sandboxes
cloud API (`@docker/sandbox-sdk`), the data plane is Tailscale, and phones use stock
apps (Orca Mobile) plus Docker's own Sandboxes web console for resume.

Built on top of this repository's existing sbx kit work (`tailscale/` history,
`.github/workflows/publish-kits.yml`, the cloud constraints documented in `CLAUDE.md`).

## Layout

| Path | What it is |
|---|---|
| `PLAN.md` | Locked architecture and decisions |
| `PERMISSIONS.md` | Permission model, end to end |
| `PHONE.md` | Phone runbook (stock apps only) |
| `src/` | `sandbox-core`: SDK client wrapper, config, Tailscale key minting, kit refs, state |
| `spike/` | Scripts 01-04 that prove the risky assumptions against the real cloud |
| `kits/` | v3 kit definitions: `tailscale` (v2), `orca-server`, `fleet-set` |
| `scripts/` | Kit schema validation; fetches the v3 schema from a pinned upstream commit into a gitignored cache on first run |
| `test/` | Unit tests for the pure modules (node:test via tsx) |

## Quickstart

Prerequisites: Node.js >= 20, a Docker account with Cloud Sandboxes and the
Agentic Platform subscription enabled for API/SDK use, a Tailscale OAuth client
with the `auth_keys` scope locked to `tag:sandbox`, and the kit images published
to Docker Hub (cloud pulls only from Docker Hub, not ghcr).

```sh
cd orca-fleet
cp .env.example .env   # fill in credentials and kit refs
npm install
npm run typecheck
npm test
npm run validate:kits
```

Then run the spikes in order against the real cloud (they create and delete real
sandboxes; see `spike/README.md` before running):

```sh
npm run spike:01   # features, kit composition preview, create/exec/delete
npm run spike:02   # ephemeral Tailscale key + auto-join without interactive login
npm run spike:03   # orcad boots headless, loopback :6768 listens
npm run spike:04   # pairing link, stop/start, TTL renew, resume semantics
```

## Status

Verified in this environment: TypeScript strict typecheck, unit tests, and kit
YAML validation against the pinned v3 JSON schema. Not verified here (requires
your Docker and Tailscale credentials): everything in `spike/`. The `orca-server`
kit's runtime egress hosts are provisional until spike 03 confirms them from
policy logs. See each kit's README for details.
