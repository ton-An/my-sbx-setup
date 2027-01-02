# Docker Sandboxes setup for Mistral Vibe

Kits and environment files for running Mistral Vibe in Docker Sandboxes (`sbx`),
locally and in Docker's cloud, controlled over ACP from the Agents window of a
VS Code fork on a Mac and from a phone.

## Layout

| Path | What it is | Used |
|---|---|---|
| `sbxenv.yaml` | Local environment, symlinked from `~/.sbxenv.yaml`, mounts the current folder | local |
| `cloud.sbxenv.yaml` | Cloud environment, passed by path | cloud |
| `README.md` | Short overview for people | - |
| `vibe-config/` | Vibe config and Mistral EU/US regional access (credentials are optional) | local + cloud |
| `dep-docs/` | Trusted docs and API hosts, one list for all projects | local + cloud |
| `vscode-tunnel/` | CLI from the VS Code fork, tunnel | local + cloud |
| `vibe-cloud/` | Kit set: Vibe, its config kits and the Orca server + Tailscale merged into one image, the only kit `cloud.sbxenv.yaml` uses | cloud |
| `kettu-host/` | Headless Kettu daemon on loopback; used only by the lightweight `vibe-kettu` set | cloud |
| `vibe-kettu/` | Kit set: Vibe, its config, Kettu host and Tailscale without Orca or VS Code Tunnel | cloud |
| `sbx-kettu/` | Least-privilege Kettu plugin for cloud lifecycle, Tailscale, Kettu pairing and optional Git cloning | Kettu |
| `.github/workflows/publish-kits.yml` | Builds every `<kit>/<kit>.yaml` and pushes it to `ghcr.io/ton-an/my-sbx-setup/<kit>:latest` (and `:<sha7>`) on push to main, sets last; manual dispatch can select kit folders | cloud |

This repo is cloned to `~/sbx` (not inside a project), and `~/.sbxenv.yaml` is a symlink to
`sbxenv.yaml` (`ln -s ~/sbx/sbxenv.yaml ~/.sbxenv.yaml`), so `git pull` updates everything.
Its kit paths (`./sbx/...`) are relative to `~`: tested with sbx 0.57.0, sbx resolves them
from the link's folder and doesn't follow the link (`${{ env.fileDir }}` is the link's folder too).
So they must name the repo's location under `~`. `sbx env plan` doesn't check that kit paths exist.
The user doesn't want to copy or move files to update. `sbxenv.yaml` and `vibe-cloud/vibe-cloud.yaml` share their kits, and the two env files their `sandboxOptions`: change both.
The local file uses the kit folders. The cloud can't build kits ("was built locally"), and a cloud
launch from an env file can't merge several v3 kits ("composing 5 v3 kits needs an assembled image"),
though `sbx --cloud create --kit` can. So the cloud file has one kit, the set `vibe-cloud`, which the
workflow builds from the published kits on every push. A kit change reaches the cloud after that run.
The cloud pulls only from `docker.io`, `registry-1.docker.io`, `index.docker.io` and `dhi.io` ("image registry
not allowed: ghcr.io"). So sets also go to `docker.io/antonswebfabrik/<set>`, with the repo variable
`DOCKERHUB_USERNAME` and the secret `DOCKERHUB_TOKEN`. Kits stay on ghcr.io; only the merged set has to be on Docker Hub.
A new kit for those existing environments must be added to `sbxenv.yaml` and to
`vibe-cloud/vibe-cloud.yaml`, and its `vscode-tunnel` args live in both. The independent `kettu-host`
and `vibe-kettu` plugin path is deliberately excluded so existing sandboxes keep their current services.
Descriptors are named `<kit>/<kit>.yaml`: with `spec.yaml` everywhere the set build
fails, because every kit stages its sources under the descriptor's name.
Tested here: all four kits and the set build with `docker buildx build` (the set against a local registry),
and `sbx --cloud env` refuses a reference as `agent`: the set goes under `kits:` and `agent:` is its name
(`vibe-cloud`). Not tested: a cloud launch of the set, or local `sbx` with the renamed descriptors.

## Commands

```sh
sbx env plan                                  # preview, changes nothing
sbx env create --name folio-local             # local, from the project folder
sbx --cloud env create --env-arg name=folio --env-arg project="$PWD" ~/sbx/cloud.sbxenv.yaml   # cloud, clones its origin (or --env-arg repo=owner/name), else copies it
sbx --cloud stop folio                        # pause, keeps the files
sbx --cloud rm folio                          # delete, including unpulled work
```

Kit and resource changes only apply to newly created sandboxes. Cloud secret changes also require
recreation; local service-secret updates can apply to running sandboxes.

Once, on the Mac. The sandbox only ever gets placeholders. The tunnel token comes from the
`code` CLI's own GitHub sign-in (VS Code's GitHub app). With `VSCODE_CLI_DISABLE_KEYCHAIN_ENCRYPT`
it stores plain JSON (`{"p":"Github","a":"<token>",...}`) in the macOS keychain, service
`vscode-cli`, account `vscode-cli-0` (from `cli/src/auth.rs`). No temp files, never printed.
This replaces any tunnel login the Mac's own `code` CLI had. Untested on a Mac.

```sh
# Sign in to GitHub as VS Code. The token lands unencrypted in the macOS keychain
VSCODE_CLI_DISABLE_KEYCHAIN_ENCRYPT=1 code tunnel user login --provider github

ln -s ~/sbx/sbxenv.yaml ~/.sbxenv.yaml
sbx secret set mistral-regional              # regional EU/US key
sbx secret set mistral                        # base kit; use the same key
security find-generic-password -s vscode-cli -a vscode-cli-0 -w | jq -r .a | sbx secret set vscode-tunnel
sbx secret set github                         # the normal GitHub secret
```

Once, before the first cloud sandbox:

```sh
sbx login
sbx --cloud policy init balanced
sbx --cloud setup ssh
sbx --cloud secret set mistral                        # base kit; use the same key
sbx --cloud secret set-custom --name mistral-regional --env MISTRAL_API_KEY \
  --host api.eu.mistral.ai --host api.us.mistral.ai \
  --header Authorization --format 'Bearer %s'
# The vscode-tunnel secret below keeps its own regional --host flags.
security find-generic-password -s vscode-cli -a vscode-cli-0 -w | jq -r .a | sbx --cloud secret set-custom --name vscode-tunnel --env VSCODE_TUNNEL_TOKEN \
  --host global.rel.tunnels.api.visualstudio.com --host usw2.rel.tunnels.api.visualstudio.com \
  --header Authorization --format 'github client_id=01ab8ac9400c4e429b23 %s' --value-stdin
sbx --cloud secret set github                 # the normal GitHub secret
```

`code tunnel user logout` removes the keychain item afterwards. To replace the token later,
sign in again and rerun the `sbx` commands.

The kit arg `cluster` is the tunnel service region new tunnels land in, chosen by Microsoft
by location: `euw` in `sbxenv.yaml`, `usw2` in `vibe-cloud/vibe-cloud.yaml`. Seen in a cloud sandbox:
the tunnel was created on `usw2` and got 401 there while the secret only covered `euw`. To list the regions:

```sh
curl -s 'https://global.rel.tunnels.api.visualstudio.com/clusters?api-version=2023-09-27-preview' | jq -r '.[] | "\(.clusterId)  \(.azureLocation)"'
```

Getting code into a cloud sandbox without a GitHub token (ID from `sbx --cloud ls`):

```sh
BOX=sbx_YOURID@sbx_cloud; DIR=/home/agent/workspace/folio
ssh $BOX "git init -b main $DIR && git -C $DIR config receive.denyCurrentBranch updateInstead"
git remote add cloud ssh://$BOX$DIR
git push cloud main        # later: git pull cloud main
```

## What the user wants

- Plain `sbx` commands only. No wrapper scripts, shell functions or aliases.
- Change something once and it applies to every sandbox. Keep commands short and
  put settings in YAML.
- `auto-approve` stays on. The sandbox is the safety boundary.
- Changes are reviewed in an editor before they are committed. Vibe must not commit.
- Commits use conventional commit style (`feat:`, `fix:`, `docs:`, ...). The user is the
  author and committer: `ton-An <25333824+ton-An@users.noreply.github.com>`. Claude goes in a
  `Co-Authored-By:` line, never as author.
- No real secrets in sandboxes, ever. Only sbx placeholders that the proxy swaps.
- Short, direct answers.

## Facts that are easy to get wrong

- The home file is `~/.sbxenv.yaml` (dot). A project file is `sbxenv.yaml` (no dot).
- Passing any path to `sbx env` skips `~/.sbxenv.yaml`. Otherwise the two files merge
  and their `kits` lists are combined.
- The home file cannot set `name`. Every file needs `schemaVersion` and `agent`.
- The cloud rejects `workspace`, `additionalWorkspaces`, `ports`, `registries`, `mcp.servers`,
  `pullPolicy` and other local settings before anything runs. It supports `credential@1` (limited)
  and `lifecycle@1`, rejects required `host-mount@1` entries and skips optional ones.
  `vibe-config` marks its credential `optional: true` as a fallback if no cloud binding exists.
- `~/.sbxenv.yaml` may set `workspace: ${{ env.projectDir }}` (the folder `sbx env` runs from),
  but the cloud would then reject the file.
- The tunnel is named after `SANDBOX_NAME` (supplied by sbx, spec `sbx@1`) in the startup hook. Not at
  install: the cloud runs install hooks while baking the template, before the sandbox has a name.
  Seen in a cloud sandbox: the cloud doesn't set `SANDBOX_NAME` at all, so the tunnel came up as `sandbox`
  and every cloud sandbox adopted the same tunnel. `cloud.sbxenv.yaml` takes the name as the env arg
  `name` (`--env-arg name=folio`, not `--name`). No kit reads `SANDBOX_NAME` now.
- The cloud has no access to the Mac, so no `host.docker.internal` and no host mounts.
  In `postCreate`, `cloud.sbxenv.yaml` clones the env arg `repo` (`owner/name` or URL), else the git
  `origin` of the folder given as `--env-arg project=...` (SSH turned into HTTPS), into
  `/home/agent/workspace/<repo name>` with `sbx --cloud exec ... git clone`. Without either it copies the
  folder there (`sbx --cloud cp`, one-time, ignores `.gitignore`). Private repos don't clone yet:
  the `github` credential only covers `api.github.com`, not `github.com`.
  With a file path, `env.projectDir` is the file's folder (`~/sbx`), and `sbx env` with `.` first
  needs a `sbxenv.yaml` there, so the start folder has to be passed as an arg.
- Cloud sizes are fixed: 1 CPU/2 GB, 2/4, 4/8, 8/16, 16/32.
- Cloud sandboxes start with a 1-hour TTL. `cloud.sbxenv.yaml` extends it by 5h in `postCreate`
  (6h in total). Env files can't set the TTL; `sbx ttl` can extend but never shorten it.
  When it runs out, the server stops the sandbox if it can be resumed.
- `sbx env` cannot choose a CPU type. The cloud was reported to default to x86.
- The Vibe kit is Docker's kit (`docker/sbx-kits-contrib`, `vibe/`), built by the workflow with
  `--build-arg version=$VIBE_VERSION` (set at the top of the workflow) as `ghcr.io/ton-an/my-sbx-setup/vibe:latest`
  and `:<version>`. Docker's own `docker.io/sbx/vibe` was only published at 2.25.5.
  To update Vibe: change `VIBE_VERSION` and push. Both env files pick it up.
  The cloud can't build kits: a git or local kit with a recipe fails with "was built locally".
  Its `version` arg is a build arg: passing it at launch can't change a published image.
- Vibe's `config.d/*.toml` ranks below `~/.vibe/config.toml`, and Vibe writes its own `config.toml` (global
  `api.mistral.ai`) on first start, so a `config.d` file can't set the endpoint. `vibe-config` writes
  `~/.vibe/config.toml` itself, and it pins the global `api.mistral.ai` because that is the only host a cloud
  sandbox's proxy-managed `mistral` token answers at: the same config with `api.eu.mistral.ai` answers 401 and
  Vibe reports an invalid key. Its network and credential rules also cover `api.eu.mistral.ai` and
  `api.us.mistral.ai`; change `api_base` manually to use one of them. Mistral accepts the same key across
  regions; register it for both the base `mistral` service and the regional `mistral-regional` service, whose
  cloud custom secret lists both hosts.
- Two kits must not write the same file. The Vibe config belongs only in `vibe-config`.
- Lifecycle hooks only see environment variables that are listed under `env:`.
- `kettu pair` draws its QR as a negative with a solid border, and a page's code face gives every text line
  43 px while painting 25 px of glyph, so the half-block rows arrive with white gaps across every second
  module row and no scanner reads them; zxing decoded nothing from a real page's copy. The plugin reads the
  art back into cells, inverts when the top-left finder has fewer than 25 of its 33 dark cells, and sends the
  matrix as a one-bit grayscale PNG in an `image` block: a `data:` src of about 36 KB, under the 256 KB a
  page allows, and square, unlike the rows. The encoder is inline (stored-block deflate, CRC32, Adler32);
  `encoding.base64Encode` does the encoding, so the plugin needs no dependency and no `btoa`.
- Notifications take two paths, and each needs its own egress. A device's APNs token goes to
  `https://push.kettu.sh/v1/push`, signed with the host's key and sealed in the body, so the gateway and not
  the sandbox talks to Apple; a browser's Web Push subscription is posted to directly, and the host accepts
  only `fcm.googleapis.com`, `android.googleapis.com`, `push.services.mozilla.com`, `web.push.apple.com` and
  `notify.windows.com` (each with its subdomains). Both need the account token from `kettu login`, and
  `remote-host` returns before sending while `options.token()` is null. `kettu-host` therefore allows
  `*.kettu.sh` — the account, push, relay, hosted web client, downloads and connectors all live there, and a
  name-by-name list missed `push.kettu.sh` — plus those five push services. A local sandbox has no egress
  policy, which is why the same kit pushed there.
- `kettu direct add` refuses an address it already lists ("This address is already in the list"), and the plugin
  used to treat that as a setup failure, so a re-run after a page reload showed "Retry setup" only. It reads
  `remote.direct.addresses` from `~/.local/share/kettu/settings.json` and adds only what is missing.
- Kettu lists a sandbox under its host's `remote.name`, kept in
  `~/.local/share/kettu/settings.json` and read only when the daemon starts; there is no CLI and no file
  watcher for it. `kettu-host` takes a `name` arg and writes it before `exec kettu run`, and the plugin
  passes the sandbox name, so a plugin-created sandbox appears as `station`, not `sbx-001mbb…`.
- Cloud credential binding happens in the *client*, not on the server: a create that sends no
  `bindings.credentials` gets no secret, and an optional credential is skipped without a word, so
  `MISTRAL_API_KEY` is simply absent and Vibe asks to sign in. Send
  `{"bindings":{"credentials":[{"service":"…","secret_id":"…"}]}}`; `sbx` and the SDK resolve the
  account's secrets for you (`BindDefaultSecrets`), a raw `/v0/sandboxes` create does not. The
  sandbox read shows what was answered under `bindings.credentials[].outcome`.
- A kit credential accepts only the secret types it declares, and `credential@1` with
  `proxyManaged: true` accepts `token`. A `set-custom` secret is stored under the service type
  `custom:docker-sbx:<name>` and its display name carries the `docker-sbx:` prefix, so the create
  API refuses it for a kit credential with `BINDING_REJECTED` ("not a secret for service …"); a
  custom secret binds only when its display name is exactly the service name. Sandboxes that `sbx`
  creates itself still get a custom secret's EU/US injection, host-keyed and not shown in
  `bindings`; a create from the plugin gets only the credentials it binds. Kit-declared services
  therefore cannot be answered by a client: `sbx --cloud secret set` accepts only the built-in
  services, `set-custom` stores `docker-sbx:<name>`, and the console's own Add key answers 400. The
  one shape that binds is a custom secret whose stored name is exactly the service; the plugin binds
  it if such a secret exists, and no secret belongs in plugin settings.
- A network-policy allow entry covers that host only; `*.kettu.sh` would be needed for subdomains.
  `https://kettu.sh/install` 301-redirects to `www.kettu.sh`, so the install allow list needs both.
  Never pipe a download into `sh` (`curl ... | sh -s`): a refused fetch leaves `sh` with empty input,
  it exits 0, `set -e` never fires, and the missing binary then fails the hook with status 127.

## The VS Code fork

- Repo: `ton-An/vscode`. It builds microsoft/vscode PR 340863 (ACP agents).
- Workflow: `.github/workflows/build-pair.yml`, inputs `pr`, `ref` and `arch`.
  It publishes the releases `cli-<commit>` and `server-<commit>`.
- The `vscode-tunnel` kit takes `repo` and `commit` as required args. Both env files set
  `ton-An/vscode` and `0692fa84f0ebaea641aee932ca7b2c5a90ad1f36` (x64 and arm64).
- To update: run the workflow, then change `commit` in both env files.
- `vibe-config` has the arg `vscodeServerDir` (default `.vscode-server-oss` for the fork; `.vscode-server`
  for normal VS Code, `.vscode-server-insiders` for Insiders). Set it in both env files when switching.
- Vibe is registered on the sandbox side in `agent-host-config.json` (written by `vibe-config`), because the Mac's
  `chat.agentHost.acpAgents` setting may not reach a remote host.
- Phone: `https://insiders.vscode.dev/agents`, same GitHub account as the tunnel.

## Tunnel sign-in without a real token

- The CLI sends `Authorization: github client_id=01ab8ac9400c4e429b23 <token>` to the tunnel
  service (`global.rel...` and `<cluster>.rel.tunnels.api.visualstudio.com`) and
  `Authorization: token <token>` to `api.github.com/user` (at start and hourly). The tunnel token must come
  from that client ID, VS Code's GitHub app, so the `github` sbx secret (`gh auth token`) won't do.
  Tested: a classic personal access token with `read:user read:org` gets `401 invalid_token`
  from `global.rel.tunnels.api.visualstudio.com`, the same as a made-up token.
- The `vscode-tunnel` kit declares a `credential@1` (service `vscode-tunnel`) that sets that
  header on exactly the two tunnel hosts. Locally it is filled by `sbx secret set vscode-tunnel`.
- Cloud: set by hand, account-wide, as the custom secret `vscode-tunnel`. The kit's credential is
  `optional`, so it's skipped in the cloud if nothing binds to it.
- `api.github.com/user` gets the normal `github` secret, through a second `credential@1` (service
  `github`, not proxy-managed, only `api.github.com`) in `vscode-tunnel`: the cloud refuses a `github`
  binding unless a kit spells out its injection rules (any valid token gives 200, which is all the
  check needs). The cloud refuses custom secrets for `api.github.com` ("served by a managed
  integration"). Without a `github` secret the check gets 401 and the CLI falls back to an
  interactive device login (`cli/src/auth.rs`), so the tunnel won't start.
- Exact hosts on purpose: injection sets the whole header, and a wildcard would also hit the
  relay at `<cluster>-data.rel...`, which uses its own `Authorization: tunnel <jwt>`. Requests
  that send the tunnel token to the cluster host get the owner's GitHub auth instead, which
  should be allowed. Seen in a cloud sandbox: the relay is `wss://usw2-data.rel.tunnels.api.visualstudio.com`.
- The startup hook stores the placeholder with `code tunnel user login --access-token`, which
  doesn't check the token, then runs the tunnel.
- What stays in the sandbox: the placeholder and the tunnel's own short-lived host token.
  Requests to `api.github.com` carry the normal `github` secret.
- Why not OAuth capture like the Claude kit (`credential@1` `oauth.tokenEndpoint`): the cloud only
  supports OAuth for OpenAI's built-in service, and `resourceHosts` may not keep the
  `github client_id=...` prefix.

## Status

Checked with sbx 0.57.0 (`sbx env plan`, Linux): the home file alone works in a project folder
without its own `sbxenv.yaml`, through a symlink, and mounts that folder; all kits, args and
the `vscode-tunnel` secret show up. sbx reads the real home folder, not `$HOME`.
Also checked: the YAML parses, the x64 CLI installs and runs, the x64 release contains the
matching server, and the startup hook signs in with a placeholder and starts the tunnel.

Never run yet: any of this in a real sandbox. Open questions, in order:

1. Does `sbx env create --name folio-local` work, and does the tunnel come up with the
   placeholder token? Check `/tmp/vscode-tunnel.log`. sbx asks once to approve the
   credential's two hosts.
2. Does the fork's Agents window connect and show Mistral Vibe?
3. Does the phone page show Vibe? It is Microsoft's build, without the ACP PR.
4. Does the cloud accept local folders and git URLs as kits?
5. Does the cloud tunnel sign in with the `vscode-tunnel` custom secret and the `github` secret? If the tunnel log shows a 401
   from a `*.rel.tunnels...` host, `cluster` or the secret's host list is wrong.
6. Where do cloud sandboxes run? Seen: Azure US West 2 (tunnel cluster `usw2`), so Mistral EU is
   reached from the US unless you manually change the endpoint.

Tunnel log inside the sandbox: `/tmp/vscode-tunnel.log`

## Docs

- https://docs.docker.com/ai/sandboxes/configuration/environment-files/
- https://docs.docker.com/ai/sandboxes/cloud/environment-files/
- https://docs.docker.com/ai/sandboxes/customize/author/capabilities/
- https://github.com/docker/sandbox-kit-spec
