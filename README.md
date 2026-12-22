<p align="center"><img src="assets/header.svg" alt="anton's sbx setup, with Vibe and remote cloud access via Tailscale" width="100%"></p>

Docker Sandboxes (`sbx`) setup for Mistral Vibe, locally and in Docker's cloud.
Each sandbox joins your Tailscale tailnet, and its Kettu daemon is reached directly
from the Kettu app — no account, no relay.

## Files

| Path | What it is |
|---|---|
| `sbxenv.yaml` | Local sandboxes. Linked from `~/.sbxenv.yaml` |
| `cloud.sbxenv.yaml` | Cloud sandboxes. Pass its path. Uses `vibe-cloud` from Docker Hub |
| `vibe-config/` | Vibe config and Mistral EU/US regional access |
| `github/` | GitHub injection rules for git push and the API |
| `tailscale/` | Shared local/cloud Tailscale userspace node with interactive login |
| `kettu/` | Kettu daemon, direct connections on port 4567 over Tailscale |
| `dep-docs/` | Hosts the sandbox may reach |
| `vibe-island/` | Vibe Island app access |
| `vibe-cloud/` | Vibe and the shared kits, merged into one kit for the cloud |
| `.github/workflows/publish-kits.yml` | Publishes the kits to ghcr.io and `vibe-cloud` to Docker Hub, which the cloud needs. Repo variable `DOCKERHUB_USERNAME`, secret `DOCKERHUB_TOKEN` |

Clone this repo to `~/sbx`:

```sh
git clone https://github.com/ton-An/my-sbx-setup.git ~/sbx
```

If you clone it somewhere else, update the kit paths in `sbxenv.yaml` (`./sbx/...`, relative to `~`)
and the `~/sbx/...` paths in the commands below.

## Setup, once

Tailscale uses interactive login for both local and cloud sandboxes. Each sandbox keeps its
own Tailscale node credentials/state and logs in through a one-time URL.

Set ACLs at https://login.tailscale.com/admin/acls too: the default policy lets every device
on the tailnet reach every other. Restrict the sandbox nodes to your own devices (Kettu on
port 4567, SSH) and keep the sandboxes from reaching your other devices.

Local:

```sh
ln -s ~/sbx/sbxenv.yaml ~/.sbxenv.yaml
sbx secret set mistral-regional              # regional EU/US key
sbx secret set mistral                        # base kit; use the same key
sbx secret set github                         # asks for a token, e.g. from gh auth token
```

Cloud:

```sh
sbx login
sbx --cloud policy init balanced
sbx --cloud setup ssh
sbx --cloud secret set mistral                        # base kit; use the same key
sbx --cloud secret set-custom --name mistral-regional --env MISTRAL_API_KEY \
  --host api.eu.mistral.ai --host api.us.mistral.ai \
  --header Authorization --format 'Bearer %s'          # asks for the regional key
sbx --cloud secret set github                 # asks for a token, e.g. from gh auth token
```

Use the same Mistral key for `mistral` and `mistral-regional`; Mistral accepts it across regions.
For an existing cloud `mistral-regional` secret, run `sbx --cloud secret rm mistral-regional` and then
the `set-custom` command above to register both hosts.

Tailscale needs no entry in either secret store.

Kettu needs no secret: pairing happens once per sandbox, in the app (see Connect).

## Use

```sh
sbx env create --name folio-local                                   # local, in the project folder
sbx --cloud env create --env-arg name=folio --env-arg project="$PWD" ~/sbx/cloud.sbxenv.yaml   # cloud, clones its origin (or --env-arg repo=owner/name), else copies it
sbx --cloud stop folio                                              # pause, keeps the files
sbx --cloud rm folio                                                # delete
```

Cloud sandboxes run for 6 hours. Kit changes require new sandboxes. Cloud secret changes
also require recreation; local service-secret updates can apply to running sandboxes.
Publish the updated kits before creating a cloud sandbox; the cloud pulls the merged
`vibe-cloud` image from Docker Hub.

## Connect

Each sandbox joins your tailnet as a node named after it. Find its Tailscale IP with
`tailscale status` on your Mac.

### Interactive login

The shared startup hook writes its one-time login URL to `/tmp/tailscale.log`. Read it locally
or in the cloud:

```sh
sbx exec folio-local sh -c 'cat /tmp/tailscale.log'
sbx --cloud exec folio sh -c 'cat /tmp/tailscale.log'
```

Open that URL on your Mac or iPhone and approve the login. This stores Tailscale node
credentials/state in that sandbox. After login, the hook publishes raw TCP port 4567 to Kettu.

Userspace Tailscale has no kernel interface for Kettu to discover, so when Kettu, jq, and sudo
are available the hook also adds the Tailscale IPv4 address with `kettu direct add` as the agent
user. Check that the address shown in `/tmp/tailscale.log` appears in:

```sh
sbx exec folio-local kettu direct
sbx --cloud exec folio kettu direct
```

If it is missing, add that address as the agent user with `kettu direct add` before pairing. On
a later stop/start, the same node state is reused and the serve rule and address check run
again. A recreated sandbox needs a new login.

Install and sign in to Tailscale on the iPhone with the same tailnet if you want to connect
from it. Tailnet ACLs and device approval must also allow that device to reach the sandbox.
This iPhone path has not been end-to-end tested yet.

### Kettu pairing

Kettu, once per sandbox: run `kettu pair` inside the sandbox, locally or in the cloud:

```sh
sbx exec folio-local kettu pair
sbx --cloud exec folio kettu pair
```

It shows a QR code, an 8-character code and a link — use any of them in the Kettu app; the
code expires after 5 minutes. The app then reaches the daemon directly at
`<tailnet-ip>:4567`, end-to-end encrypted, no account or relay. Pairing survives stop/start;
a recreated sandbox needs pairing again. Logs inside the sandbox: `/tmp/kettu.log`,
`/tmp/tailscale.log`, and `/tmp/tailscale-daemon.log`.
