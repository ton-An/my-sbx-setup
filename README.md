<p align="center"><img src="assets/header.svg" alt="anton's sbx setup, with Vibe and remote cloud access via VS Code tunnels" width="100%"></p>

Docker Sandboxes (`sbx`) setup for Mistral Vibe, locally and in Docker's cloud.
Vibe is reached through a VS Code tunnel, from the Mac and from a phone.

## Files

| Path | What it is |
|---|---|
| `sbxenv.yaml` | Local sandboxes. Linked from `~/.sbxenv.yaml` |
| `cloud.sbxenv.yaml` | Cloud sandboxes. Pass its path. Uses `vibe-cloud` from Docker Hub |
| `vibe-config/` | Vibe config, Mistral EU key, Vibe as an ACP agent |
| `vscode-tunnel/` | VS Code CLI from a fork, tunnel, its GitHub sign-in |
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

The tunnel needs a GitHub token from VS Code's own GitHub app. The `code` command signs in
and keeps it in the macOS keychain; each `sbx` command below reads it from there.

```sh
# Sign in to GitHub as VS Code. The token lands unencrypted in the macOS keychain
VSCODE_CLI_DISABLE_KEYCHAIN_ENCRYPT=1 code tunnel user login --provider github
```

Local:

```sh
ln -s ~/sbx/sbxenv.yaml ~/.sbxenv.yaml
sbx secret set mistral-eu                     # asks for the key
security find-generic-password -s vscode-cli -a vscode-cli-0 -w | jq -r .a | sbx secret set vscode-tunnel
sbx secret set github                         # asks for a token, e.g. from gh auth token
```

Cloud (the second `--host` must match `cluster` in `vibe-cloud/vibe-cloud.yaml`):

```sh
sbx login
sbx --cloud policy init balanced
sbx --cloud setup ssh
sbx --cloud secret set-custom --name mistral-eu --env MISTRAL_API_KEY \
  --host api.eu.mistral.ai --header Authorization --format 'Bearer %s'   # asks for the key
security find-generic-password -s vscode-cli -a vscode-cli-0 -w | jq -r .a | sbx --cloud secret set-custom --name vscode-tunnel --env VSCODE_TUNNEL_TOKEN \
  --host global.rel.tunnels.api.visualstudio.com --host usw2.rel.tunnels.api.visualstudio.com \
  --header Authorization --format 'github client_id=01ab8ac9400c4e429b23 %s' --value-stdin
sbx --cloud secret set github                 # asks for a token, e.g. from gh auth token
```

> [!TIP]
> macOS may ask once to allow `security` to read the `vscode-cli` keychain item.
> Afterwards, `code tunnel user logout` removes it.

> [!TIP]
> `cluster` is the region Microsoft puts new tunnels in, by location: `euw` locally (`sbxenv.yaml`),
> `usw2` in the cloud (`vibe-cloud/vibe-cloud.yaml`), where the sandboxes run.
> If the tunnel log (`/tmp/vscode-tunnel.log` in the sandbox) shows a 401 from a
> `*.rel.tunnels.api.visualstudio.com` host, set `cluster` to that host's first part.

## Use

```sh
sbx env create --name folio-local                                   # local, in the project folder
sbx --cloud env create --env-arg name=folio --env-arg project="$PWD" ~/sbx/cloud.sbxenv.yaml   # cloud, clones its origin (or --env-arg repo=owner/name), else copies it
sbx --cloud stop folio                                              # pause, keeps the files
sbx --cloud rm folio                                                # delete
```

Cloud sandboxes run for 6 hours. Changes to kits or secrets only apply to new sandboxes.

Then connect to the tunnel (named after the sandbox) from the fork's Agents window,
or on the phone at https://insiders.vscode.dev/agents.
