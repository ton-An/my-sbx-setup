<p align="center"><img src="assets/header.svg" alt="anton's sbx setup, with Vibe and remote cloud access via Tailscale" width="100%"></p>

Docker Sandboxes (`sbx`) setup for Mistral Vibe, locally and in Docker's cloud.
Each sandbox joins your Tailscale tailnet, and its Kettu daemon is reached directly
from the Kettu app — no account, no relay.

## Files

| Path | What it is |
|---|---|
| `sbxenv.yaml` | Local sandboxes. Linked from `~/.sbxenv.yaml` |
| `cloud.sbxenv.yaml` | Cloud sandboxes. Pass its path. Uses `vibe-cloud` from Docker Hub |
| `vibe-config/` | Vibe config, Mistral EU key |
| `github/` | GitHub injection rules for git push and the API |
| `tailscale/` | Tailscale mesh VPN, signed in with an auth key |
| `kettu/` | Kettu daemon, direct connections on port 4567 over Tailscale |
| `dep-docs/` | Hosts the sandbox may reach |
| `vibe-island/` | Vibe Island app access |
| `vibe-cloud/` | Vibe and the kits above, merged into one kit for the cloud |
| `.github/workflows/publish-kits.yml` | Publishes the kits to ghcr.io and `vibe-cloud` to Docker Hub, which the cloud needs. Repo variable `DOCKERHUB_USERNAME`, secret `DOCKERHUB_TOKEN` |

Clone this repo to `~/sbx`:

```sh
git clone https://github.com/ton-An/my-sbx-setup.git ~/sbx
```

If you clone it somewhere else, update the kit paths in `sbxenv.yaml` (`./sbx/...`, relative to `~`)
and the `~/sbx/...` paths in the commands below.

## Setup, once

Tailscale needs an auth key from your tailnet. Create one at
https://login.tailscale.com/admin/settings/keys (reusable is fine).

Set ACLs at https://login.tailscale.com/admin/acls too: the default policy lets every device
on the tailnet reach every other. Restrict the sandbox nodes to your own devices (Kettu on
port 4567, SSH) and keep the sandboxes from reaching your other devices.

Local:

```sh
ln -s ~/sbx/sbxenv.yaml ~/.sbxenv.yaml
sbx secret set mistral-eu                     # asks for the key
sbx secret set tailscale                      # asks for the Tailscale auth key
sbx secret set github                         # asks for a token, e.g. from gh auth token
```

Cloud:

```sh
sbx login
sbx --cloud policy init balanced
sbx --cloud setup ssh
sbx --cloud secret set-custom --name mistral-eu --env MISTRAL_API_KEY \
  --host api.eu.mistral.ai --header Authorization --format 'Bearer %s'   # asks for the key
sbx --cloud secret set-custom --name tailscale --env TAILSCALE_AUTH_KEY \
  --host login.tailscale.com --host controlplane.tailscale.com           # asks for the auth key
sbx --cloud secret set github                 # asks for a token, e.g. from gh auth token
```

Kettu needs no secret: pairing happens once per sandbox, in the app (see Connect).

## Use

```sh
sbx env create --name folio-local                                   # local, in the project folder
sbx --cloud env create --env-arg name=folio --env-arg project="$PWD" ~/sbx/cloud.sbxenv.yaml   # cloud, clones its origin (or --env-arg repo=owner/name), else copies it
sbx --cloud stop folio                                              # pause, keeps the files
sbx --cloud rm folio                                                # delete
```

Cloud sandboxes run for 6 hours. Changes to kits or secrets only apply to new sandboxes.

## Connect

Each sandbox joins your tailnet as a node named after it. Find its Tailscale IP with
`tailscale status` on your Mac.

Kettu, once per sandbox: run `kettu pair` inside the sandbox (e.g. via `sbx exec`). It shows a
QR code, an 8-character code and a link — use any of them in the Kettu app; the code expires
after 5 minutes. The app then reaches the daemon directly at `<tailnet-ip>:4567`, end-to-end
encrypted, no account or relay. Pairing survives stop/start; a recreated sandbox needs pairing
again. Logs inside the sandbox: `/tmp/kettu.log`, `/tmp/tailscale.log`.
