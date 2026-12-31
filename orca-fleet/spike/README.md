# Spikes

These scripts prove the risky assumptions against the real Docker cloud and
Tailscale. They create and delete real cloud sandboxes and mint real
(single-use, ephemeral) Tailscale keys. Run them from your laptop, in order,
with `.env` filled in (see `../.env.example`). They are not CI jobs and cannot
run without your credentials.

Prerequisites:

- Docker account with Cloud Sandboxes and API/SDK access enabled; `DOCKER_USERNAME` + `DOCKER_PAT`.
- Tailscale OAuth client with the `auth_keys` scope, locked to `tag:sandbox`;
  `TAILSCALE_OAUTH_CLIENT_ID`, `TAILSCALE_OAUTH_CLIENT_SECRET`, `TAILNET`.
- Kit images published to Docker Hub (the cloud refuses other registries) and
  listed in `FLEET_KIT_REFS`, base workload first. See `../kits/fleet-set/README.md`.

## 01 — create from kit (`npm run spike:01`)

Proves: `/v0/features` query, kit composition preview (`kits.resolve`, no
sandbox created), create with ordered `kits[]`, exec, delete. Prints each
kit's kind, name, version and digest, plus composition warnings. If
composition fails here, fix kit refs before anything else.

## 02 — Tailscale auto-join (`npm run spike:02`)

Proves: OAuth client can mint a single-use ephemeral `tag:sandbox` key; the
sandbox joins the tailnet with that key as a launch env var, with no
interactive login; `tailscale serve` publishes tcp 6768. This is the spike
that failed with the secret-store approach; the launch-env delivery is the
fix being tested. Prints `tailscale status` and `serve status` each attempt.

## 03 — orcad headless (`npm run spike:03`)

Proves: `orca --version` works in the sandbox, `orca serve` starts and
listens on loopback :6768. Runs without a Tailscale key on purpose (the
tailscale hook reports the missing key; that is expected). Also used to
confirm the orca-server kit's runtime egress hosts from policy logs; the
current allowlist (`orca.dev`, `api.orca.dev`) is provisional until then.

## 04 — pairing and resume (`npm run spike:04`)

Proves: full flow with auto-join, `orca pair --address <host>:6768` minted
inside the sandbox via exec, stop/start through the SDK handle,
`renewTimeout`, and the resume semantics to verify from the phone
(Orca Mobile reconnect, Docker console resume). Prints the exact manual steps
for desktop and phone pairing.

## Cleanup

Every script deletes its sandbox in a `finally` block. Ephemeral Tailscale
nodes disappear from the tailnet on their own. If a script is interrupted,
delete leftovers with the SDK (`client.sandboxes.delete(id)`) or the Docker
console, and revoke unused minted keys in the Tailscale admin console.
