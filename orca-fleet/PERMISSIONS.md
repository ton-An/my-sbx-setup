# Permission model

Least privilege at every layer; everything revokable.

| Component | Needs | Scope and limits |
|---|---|---|
| Orca plugin (laptop) | One-time full-access install approval, bound to exact file bytes and re-checked before every worker start | Capabilities: `storage:own` (fleet state), `settings:own`, `notifications:show` (pairing links, status), `workspace:read` (optional, current project). The worker runs as the user with network access |
| Docker cloud API | Docker account with a Sandboxes plan and the Agentic Platform subscription enabled for API/SDK use | Auth via Docker Hub username + PAT (`Client.cloud({ username, pat })`), stored on the laptop only. Account quotas apply. PAT revokable |
| Tailscale API | OAuth client with the `auth_keys` scope | Locked to `tag:sandbox`: it can only mint keys for that tag. Client secret stored on the laptop, revokable |
| Tailscale keys | Ephemeral, single-use, pre-authorized, tagged | Minted per sandbox. Node ACLs: your devices may reach `tag:sandbox` nodes on tcp 6768 only; sandbox nodes get no outbound to your other devices and no exit node. Ephemeral nodes leave the tailnet automatically when the sandbox dies |
| Inside the sandbox | Nothing privileged (the cloud rejects `privileged@1` anyway) | `network-policy@1` egress allowlists only; agent credentials as sbx secret placeholders (header injection); lifecycle hooks declare their `env:` explicitly; orcad serves on loopback, published only through `tailscale serve` |
| Phone | Orca Mobile device token per sandbox; Docker account login for the console | Standard pairing approval, once per sandbox |

## The one accepted exception

The ephemeral Tailscale auth key transits the sandbox as a launch environment
variable and as a `tailscale up --authkey` argument, so it is briefly visible in
the hook's environment and process list. Bounded by: single use, ephemeral node,
tag-scoped ACLs, disposable sandbox, and `unset` immediately after `tailscale up`.
This is the only way to get zero-touch join, because sbx secret injection is
header-only and Tailscale carries the key in the registration request body.
If this exception is ever revoked, the fallback is interactive login (one URL
approval per sandbox), which needs no secret in the sandbox at all.
