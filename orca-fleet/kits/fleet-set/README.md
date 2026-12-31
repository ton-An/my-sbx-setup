# fleet-set

A `kind: set` composing the shell base workload, `orca-server` and `tailscale`
into one publishable image, for launch paths that accept only a single kit
(cloud launches from env files). Replace `USERNAME` with your Docker Hub
namespace before publishing.

## Publishing

Adapt this repository's existing `.github/workflows/publish-kits.yml`: it
already builds every `<kit>/<kit>.yaml` and pushes to ghcr plus the merged set
to Docker Hub. Keep that shape; the cloud pulls only from Docker Hub
(`docker.io`, `registry-1.docker.io`, `index.docker.io`, `dhi.io`) and rejects
ghcr for cloud launches. Kit changes require new sandboxes; publish before
creating.

## Adding your workflow kits

Two supported paths:

1. **Set composition (fleet-wide):** add your kit refs to `kits:` in
   `fleet-set.yaml`, push, and the workflow rebuilds the merged image. Every
   new sandbox gets your workflow. This matches how this repository already
   manages `vibe-cloud`.
2. **Per-sandbox composition (no rebuild):** skip the set and pass an ordered
   kit array directly. The SDK's `SandboxSpec.kits` accepts multiple ordered
   references with per-kit args (`{ ref, args }`), and `kits.resolve()`
   previews the composition without creating anything. `FLEET_KIT_REFS` in
   `.env` takes this form: base workload first, then `orca-server`,
   `tailscale`, then your workflow kits. Per-sandbox choices (repo, size, TTL,
   agent) go in `environment` and create options.

Use path 2 while iterating on kits, path 1 when the fleet should be stable.
