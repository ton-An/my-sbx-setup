<p align="center"><img src="assets/header.svg" alt="anton's sbx setup, with Vibe and remote cloud access via Kettu" width="100%"></p>

Docker Sandboxes (`sbx`) setup for Mistral Vibe, locally and in Docker's cloud.
Each sandbox's Kettu daemon is reached from the Kettu app through a Kettu relay,
with your Kettu account.

## Files

| Path | What it is |
|---|---|
| `sbxenv.yaml` | Local sandboxes. Linked from `~/.sbxenv.yaml` |
| `cloud.sbxenv.yaml` | Cloud sandboxes. Pass its path. Uses `vibe-cloud` from Docker Hub |
| `vibe-config/` | Vibe config and Mistral EU/US regional access |
| `vibe-acp/` | Vibe ACP proxy with Narwhal cloud-session tool support; see [its README](vibe-acp/README.md) |
| `moby-vibe/` | Moby YAML variant for shared Vibe/Moby context; update its descriptor and recipe together from upstream |
| `github/` | GitHub injection rules for git push and the API |
| `kettu/` | Kettu daemon, reached through Kettu's relays |
| `dep-docs/` | Hosts the sandbox may reach |
| `vibe-cloud/` | Vibe and the shared kits, merged into one kit for the cloud |
| `.github/workflows/publish-kits.yml` | Publishes the kits to ghcr.io and `vibe-cloud` to Docker Hub, which the cloud needs. Repo variable `DOCKERHUB_USERNAME`, secret `DOCKERHUB_TOKEN` |

Clone this repo to `~/sbx`:

```sh
git clone https://github.com/ton-An/my-sbx-setup.git ~/sbx
```

If you clone it somewhere else, update the kit paths in `sbxenv.yaml` (`./sbx/...`, relative to `~`)
and the `~/sbx/...` paths in the commands below.

## Setup, once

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

Kettu needs no secret: you sign in and pair once per sandbox (see Connect).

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

Once per sandbox, sign in to your Kettu account and pair, locally or in the cloud:

```sh
sbx exec folio-local kettu login
sbx exec folio-local kettu pair

sbx --cloud exec folio kettu login
sbx --cloud exec folio kettu pair
```

`login` shows a link to confirm on your Mac or iPhone. `pair` shows a QR code, an 8-character
code and a link; use any of them in the Kettu app (the code expires after 5 minutes). Both
survive stop/start; a recreated sandbox needs them again. Log inside the sandbox:
`/tmp/kettu.log`.

Traffic goes through Kettu's relays, end-to-end encrypted. The network policy allows one
Sponsor Pool node (see `kettu/kettu.yaml`) and the main relay as fallback. Sponsor Pool and
main relay carry no remote desktop video. This relay setup has not been tested in a sandbox yet.
