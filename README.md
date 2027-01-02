<p align="center"><img src="assets/header.svg" alt="anton's sbx setup, with Vibe and remote cloud access" width="100%"></p>

Docker Sandboxes (`sbx`) setup for Mistral Vibe, locally and in Docker's cloud.

## Files

| Path | What it is |
|---|---|
| `sbxenv.yaml` | Local sandboxes. Linked from `~/.sbxenv.yaml` |
| `cloud.sbxenv.yaml` | Cloud sandboxes. Pass its path. Uses `vibe-cloud` from Docker Hub |
| `vibe-config/` | Vibe config and Mistral EU/US regional access |
| `vibe-chat/` | Declares Vibe's own ACP entry point, so a chat client opens a conversation instead of a terminal |
| `vibe-acp/` | Vibe ACP wrapper for Narwhal cloud-session tools; see [its README](vibe-acp/README.md) |
| `github/` | GitHub injection rules for git push and the API |
| `dep-docs/` | Hosts the sandbox may reach |
| `vibe-cloud/` | Vibe, the shared kits and the Orca server + Tailscale, merged into one kit for the cloud |
| `kettu-host/` | Headless Kettu daemon on loopback for the lightweight Kettu sandbox set |
| `vibe-kettu/` | Vibe, Vibe config, Kettu host and private Tailscale access, merged without Orca or VS Code Tunnel |
| `sbx-kettu/` | Least-privilege Kettu plugin for cloud lifecycle, Tailscale, Kettu pairing and optional Git cloning over HTTPS APIs; no host helper process |
| `.github/workflows/publish-kits.yml` | Publishes component kits to ghcr.io and merged sets, including `vibe-cloud` and `vibe-kettu`, to Docker Hub. Repo variable `DOCKERHUB_USERNAME`, secret `DOCKERHUB_TOKEN` |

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
sbx --cloud secret set mistral-regional               # kit-declared service; the same key
sbx --cloud secret set github                 # asks for a token, e.g. from gh auth token
```

Use the same Mistral key for `mistral` and `mistral-regional`; Mistral accepts it across regions.
Keep `mistral-regional` a **service secret** unless you always create sandboxes with `sbx`. A
`set-custom` secret keeps working for sandboxes that `sbx` itself creates, which wire the account's secrets in, but it is stored under the service type
`custom:docker-sbx:<name>`: the sandbox create API refuses it for the kit's `mistral-regional`
credential, so a sandbox created any other way, such as from the Kettu plugin, reaches only the
global endpoint. For an existing custom `mistral-regional`, run
`sbx --cloud secret rm mistral-regional` and then `sbx --cloud secret set mistral-regional`.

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
