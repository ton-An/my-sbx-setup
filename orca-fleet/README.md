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
| `adapters/orca/` | The Orca plugin: trusted-worker + components panel for fleet control (see its README) |
| `kits/` | v3 kit definitions: `tailscale` (v2), `orca-server`, `fleet-set` |
| `test/` | Unit tests for the pure modules (node:test via tsx) |

## Quickstart

Prerequisites: Node.js >= 20, a Docker account with Cloud Sandboxes and the
Agentic Platform subscription enabled for API/SDK use, a Tailscale OAuth client
with the `auth_keys` scope locked to `tag:sandbox`, and the kit images published
to Docker Hub (cloud pulls only from Docker Hub, not ghcr).

```sh
cd orca-fleet
npm install
npm run typecheck
npm test
```

The Orca plugin lives in `adapters/orca/`; install it with
`orca plugin dev load .` from that directory and follow its README checklist
(settings, approval, create, auto-join, pairing, lifecycle).

## Status

Verified in this environment: strict TypeScript typecheck, 18 unit tests for
`sandbox-core`, and `orca-plugin.json` validated against Orca's official
manifest v2 JSON schema. Kit descriptors were validated against the v3 kit
schema during development. Not verified here (requires your Docker and
Tailscale credentials and the Orca app): the adapter's runtime behavior and
panel typecheck (which uses Orca-generated types). Follow
`adapters/orca/README.md`. The `orca-server` kit's runtime egress hosts are
provisional until confirmed from policy logs. See each kit's README for details.
