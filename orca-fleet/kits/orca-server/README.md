# orca-server kit

Headless Orca server (`orcad`) as a declaration-only v3 mixin: no Dockerfile,
install and startup run as lifecycle hooks, the same pattern as the
`tailscale` kit.

## How it works

- **Install hook:** downloads the official
  `install-orca-server.sh` from `stablyai/orca` releases and installs the
  release pinned by the `version` arg (env `ORCA_VERSION`, default `1.4.327`).
  Install-phase egress allowlist covers GitHub and its release-asset hosts.
- **Startup hook:** runs `orca serve --port "$ORCA_SERVE_PORT"` as the
  `agent` user, in the background, logging to `/tmp/orca-server.log`.
  The server binds loopback; it is reachable from outside only through the
  `tailscale` kit's `tailscale serve` TCP forward.
- **Base:** composes onto the shell base workload (Debian trixie), which
  satisfies orcad's glibc 2.28+ requirement and the sandbox platform floor
  (bash, `agent` user, git, CA store).

## Provisional: runtime egress hosts

The runtime allowlist (`orca.dev`, `api.orca.dev`) is a starting point, not a
verified list. Orca auth, Orca Relay and agent provider traffic may need more
hosts. Confirm on first run: watch the sandbox policy logs (Docker console)
for denied hosts and extend the allowlist. Agent provider hosts (Anthropic,
OpenAI, Mistral, ...) belong to the per-agent kits, not this one; this kit
stays agent-agnostic.

## Validation

The descriptor was validated against the v3 JSON schema during development.
Runtime behavior is verified manually via the checklist in
`../../adapters/orca/README.md`.
