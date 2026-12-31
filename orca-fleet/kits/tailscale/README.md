# tailscale kit v2

Evolved from this repository's earlier `tailscale/` kit (see git history:
`4474b96` initial, `528f439` drop privileged, `abb01c5` DERP hosts,
`59900ae` interactive login, `b869764` removal).

## What changed and why

- **Auth key now arrives as a launch environment variable**
  (`TAILSCALE_AUTH_KEY` via the SDK's `SandboxSpec.environment`), not from the
  sbx secret store. Reason: sbx secrets are placeholders swapped by header
  injection at the egress proxy, and Tailscale carries the auth key in the
  registration request body, so a secret-store key never reaches Tailscale.
  The plugin mints a single-use, ephemeral, pre-authorized, `tag:sandbox` key
  per sandbox through the Tailscale API.
- **Interactive login removed.** No login URL, no per-sandbox browser step.
- **`tailscale serve` now publishes the Orca port** (arg `port`, env
  `ORCA_SERVE_PORT`, default 6768) instead of a hardcoded Kettu port. Same
  mechanism the old kit used for Kettu's 4567.
- **Unchanged:** userspace networking (the cloud rejects `privileged@1`, so
  there is no TUN device), the tailscaled restart loop, the install and
  runtime egress allowlists including regional DERP hosts, and the
  `SANDBOX_NAME` hostname sanitizing (the cloud does not set `SANDBOX_NAME`,
  so the hostname falls back to `sandbox` unless the launcher provides a name).

## Security notes

- The key is single-use and ephemeral; the node leaves the tailnet when the
  sandbox dies. ACLs must restrict `tag:sandbox` nodes to inbound from your
  devices on the serve port only.
- The key is briefly visible in the startup hook's environment and in the
  `tailscale up` process arguments; the hook unsets it immediately after
  `tailscale up`. This is the accepted, bounded exception documented in
  `../../PERMISSIONS.md`.
- In userspace mode there is no tailnet interface: inbound works only through
  `tailscale serve`, and direct tailnet-IP connections to the node do not work.

## Validation

The descriptor was validated against the v3 JSON schema during development.
Runtime behavior (join, serve) is verified manually with the adapter checklist
in `../../adapters/orca/README.md`: create a sandbox, confirm the ephemeral
node in the Tailscale admin console, and check `tailscale serve status`.
