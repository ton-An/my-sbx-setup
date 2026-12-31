# Plan: locked decisions

## Goal

Create, stop and resume Docker Cloud Sandboxes from the laptop with full
functionality; drive the agents inside them from Orca desktop and Orca Mobile;
resume stopped sandboxes from the phone through Docker's own web console.
Agent-agnostic and adapter-agnostic. No SSH, no `sbx` CLI on the control path,
no manager host, no custom webpage.

## Locked decisions

1. **Control plane:** Docker Sandboxes cloud API only, via the official
   `@docker/sandbox-sdk` TypeScript SDK (`Client.cloud({ username, pat })`).
   `sandbox-core` is a thin wrapper: config, kit refs, state, key minting.
   The API is experimental, so the wrapper is the only place that knows its shape.
2. **Data plane:** Tailscale, kept. sbx cloud rejects the privileged capability,
   so no TUN device: `tailscaled --tun=userspace-networking`, inbound via
   `tailscale serve` TCP forwarding to orcad's loopback port (6768).
3. **Auto-join:** option A. The plugin mints a single-use, ephemeral,
   pre-authorized, `tag:sandbox`-scoped key per sandbox through the Tailscale
   API (OAuth client with `auth_keys` scope) and passes it as a launch
   environment variable (`SandboxSpec.environment.TAILSCALE_AUTH_KEY`).
   This is the accepted exception to the "no real secrets in sandboxes" rule:
   the key works once, the node is ACL-restricted, the sandbox is disposable,
   and the startup hook unsets the variable after `tailscale up`.
   The previous failure is understood: sbx secrets are placeholders swapped by
   header injection at the egress proxy, and Tailscale carries the auth key in
   the registration request body, so a secret-store key can never arrive.
4. **Pairing:** API-driven, not network-discovery. The plugin runs
   `orca pair --address <host>:6768` inside the sandbox via API exec and
   registers the returned access link on the desktop
   (`orca environment add --pairing-code ...`). Phone pairs over the tailnet
   address, with `orca pair --mobile --relay` (Orca Relay) as fallback.
   Tailnet Pair (the community plugin) is not used: it requires a real TUN
   interface and `tailscale whois` on direct inbound connections.
5. **Kits:** v3. `tailscale` v2 (this repo's earlier kit, with the auth-key
   delivery fixed) + `orca-server` (headless `orcad` installed by the official
   install script at kit install phase, serving on loopback) compose onto the
   shell base workload. Cloud pulls images only from Docker Hub. A `kind: set`
   assembles them for env-file launches; the SDK also accepts an ordered
   `kits[]` array with per-kit args, so user workflow kits can be composed per
   sandbox without a rebuild (`FLEET_KIT_REFS`, base workload first).
6. **Phone:** stock apps only. Orca Mobile for agent work (chat, diffs,
   terminals, files), Docker's Sandboxes web console for resume/stop.
   Limitation accepted for now: no sandbox creation from the phone.
7. **Adapters:** `sandbox-core` is host-agnostic. The Orca plugin
   (trusted-worker + panel) is the first adapter; a T3 extension can follow
   when T3's plugin API settles. No adapter logic lives in the core.

## Phases

0. Spike (scripts 01-04): prove kit composition, auto-join, orcad boot,
   pairing and resume against the real cloud.
1. `sandbox-core` hardened by spike findings.
2. Orca plugin adapter: fleet panel, create/stop/resume, pairing automation.
3. Phone runbook validated end to end (PHONE.md).
4. Later: T3 adapter, pairing auto-approval via tagged nodes, phone creation
   through Docker's console.

## Accepted frictions

- One-time pairing per sandbox (device token), until tag-based auto-approval
  is added.
- After a resume, open connections drop; clients reconnect and agent processes
  continue from memory (Docker lifecycle semantics).
- Cloud sandboxes start with a 1h TTL; creation sets `timeoutSeconds` and
  `onTimeout: "stop"`, and `renewTimeout` extends.
- Kit and secret changes require sandbox recreation.
- The Docker API is experimental; `sandbox-core` isolates the churn.
