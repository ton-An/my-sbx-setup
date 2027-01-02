# SBX Kettu plugin

Control Docker Cloud Sandboxes from Kettu over the HTTPS API. Create, start, stop and delete sandboxes, join Tailscale, prepare a real headless Kettu host inside the sandbox, and optionally clone a Git repository. An opt-in wake schedule (cadence and daily times) can start stopped sandboxes while Kettu runs on this computer, without anyone opening the plugin's page.

## What you get

- A Sandboxes page in Kettu's sidebar with every cloud sandbox and its state.
- A New sandbox form for the name, kit refs, TTL and an optional Git repository URL.
- Start, stop, delete, refresh and detail actions on every sandbox.
- An opt-in wake schedule (cadence and daily times) that starts named stopped sandboxes — only while Kettu runs on this computer, with no OS cron and no agent needed — and renews their TTL for a fresh runtime window per wake. Add a sandbox's name when you create a bot on it, and set daily wake times ~5 min before the bot's run times.
- Persistent Kettu state: created sandboxes attach a managed volume named `kettu-<sandbox name>` at the kit-declared state path, so bots, pairing and settings survive delete + recreate with the same name (cloud: one volume per sandbox, fixed at 100 MiB). Chat transcripts (`threads.db`) deliberately stay on the sandbox disk — they grow fast and would fill the volume.
- Automatic Tailscale and Kettu host setup after create and start, plus a Retry setup action.
- The sandbox's Tailscale DNS name once connected.
- A one-time Tailscale pairing link when no pre-authorized auth key is configured.
- A confirmed Pair with Kettu action and a one-time Kettu pairing link.
- English and Simplified Chinese UI text.

## Real Kettu integration

The plugin itself runs inside your existing Kettu app. The default `vibe-kettu` kit runs a second, headless Kettu host inside the cloud sandbox so that Kettu can open a remote Vibe session there.

1. Create a sandbox. With a pre-authorized Tailscale key, tailnet join and Kettu host preparation happen automatically. Without a key, approve the displayed Tailscale link and then choose Retry setup.
2. Once Tailscale is connected and the Kettu host is ready, open the sandbox detail page and choose Pair with Kettu.
3. Confirm the prompt. Kettu's `--yes` mode automatically approves one device with its default name, so only continue for your own device.
4. Copy the one-time link into Kettu under Settings › Hosts › Add computer. The link expires after five minutes and is kept only in plugin memory for display.
5. Open the sandbox under Kettu Hosts and start a Vibe session.

Kettu lists the sandbox under the sandbox name: the plugin passes it as the set's `name` arg, and the kit writes it into the host's `remote.name` before the daemon starts.
The pairing step shows the QR code `kettu pair` prints, so a phone pairs by scanning it; the link stays below it for desktop. The code arrives as an image rather than as the half-block rows `kettu pair` prints: a page's code face draws those rows with white gaps between them, which no scanner reads, and an image stays square.
Setup is safe to run again: it checks the address Kettu already lists instead of adding it twice, so a sandbox whose Tailscale and Kettu are up comes back ready.
Kettu listens on `127.0.0.1:4567` inside the sandbox. Tailscale Serve publishes only that port to your private tailnet. There is no public listener, public ingress, relay or funnel.

## Light by design

- One JavaScript plugin in Kettu's QuickJS WebAssembly sandbox.
- No native helper, worker, host shell, local `sbx` CLI, SSH, filesystem, relay or inbound listener on the Kettu host.
- No `process.run` permission and no host shell.
- Exactly two network permissions: `network:hub.docker.com` and `network:public-api.docker.com`.
- Beyond the two network permissions: `background` for the opt-in wake schedule. The schedule needs no agent, no OS cron and no host shell — the plugin script wakes itself while Kettu runs.
- The Docker PAT goes only to `hub.docker.com` for a short-lived bearer token. That bearer token goes only to `public-api.docker.com` and is cached in memory only.
- The PAT, bearer token, Tailscale auth key and pairing links are never written to plugin storage.
- Tailscale, Kettu and Git commands run inside the remote sandbox through Docker's process API. No command runs on the Kettu host.
- The default kit is `docker.io/antonswebfabrik/vibe-kettu:latest`, a merged set containing Vibe, Vibe config, the Kettu host and Tailscale. It does not include Orca, VS Code Tunnel or Vibe Chat.
- Previous shell/Vibe-plus-Tailscale defaults upgrade to `vibe-kettu` automatically. Custom kit refs are preserved, and the plugin never changes your settings itself.

The publication workflow publishes `kettu-host` and the merged `vibe-kettu` set. Component kits remain on GHCR; the merged set is published to Docker Hub because Docker Cloud refuses GHCR-only refs.

## Set it up

1. In Kettu, open Marketplace › Installed › Plugins › Add plugin and choose this `sbx-kettu` folder. For a published plugin, use Marketplace › Publish with this GitHub repository and the `sbx-kettu` folder.
2. Open the plugin settings. Enter your Docker username and a personal access token with Cloud Sandboxes access (`sandbox:use`). Add Repo Read-only too if you use private kits.
3. Optionally enter a dedicated Tailscale auth key. For automatic join, make it reusable, ephemeral and pre-approved, and restrict it to a tag such as `tag:ai-sandbox`. Leave it empty to get a pairing link instead.
4. Adjust the default kit refs and TTL if needed. A Tailscale kit must install `tailscale` and `tailscaled`, with tailscaled listening on `/var/run/tailscale/tailscaled.sock`. The default Tailscale mixin does this in userspace mode.
5. Optionally open the Wake schedule settings: name the sandboxes to wake (add a sandbox's name when you create a bot on it), and set the cadence and/or the daily wake times (~5 min before the bot's run times).

## Use

Open SBX in the sidebar. Choose New sandbox, enter a name and choose Create. Creation and integration setup continue in the background; the page refreshes while it is open. Use the row menu or detail page to start, stop, delete or retry setup.

Without an auth key, the Tailscale section shows a one-time `https://login.tailscale.com/a/...` link. Open it, approve the device, then choose Retry setup to prepare the Kettu host. The plugin stops the remote `tailscale up` process after reading the link. With an auth key, no browser step appears and the connected Tailscale DNS name is shown instead.

### Wake schedule

The plugin can start stopped sandboxes without anyone opening its page, but only where you opt in — nothing starts on its own by default, and every start goes through the Docker Cloud HTTPS API (`POST /v0/sandboxes/{id}/start`, plus `POST /v0/sandboxes/{id}/renew-timeout` for a fresh window); the plugin never uses the `sbx` CLI and never creates OS cron jobs:

- **Wake schedule.** Set *Sandboxes to wake on a cadence* (comma-separated names) and the cadence, and/or *Wake at times* (daily `HH:MM`, this computer's local time — set each ~5 min before a bot's run time). While Kettu runs on this computer, the plugin's own schedule fires — no OS cron, no agent or harness needed, the script wakes itself — starts the named sandboxes that are stopped, and renews their TTL so each wake gets a fresh runtime window. Cadence + TTL set the windows: e.g. every 720 min with a 360 min TTL runs 6 h per 12 h. Add a sandbox's name here when you create a bot on it: the plugin cannot reliably see bot creation on a remote host (a stopped host's bots are invisible to it), so the setting is the trigger, and the daily times are configured here because the plugin cannot read a stopped sandbox's bot schedule — keep the bot's routine times and these wake times in sync yourself. A bot inside the sandbox then gets runtime during each window and processes the work that queued while it was stopped.

The schedule fires only while Kettu runs on the computer where the plugin is installed. A bot that lives inside a stopped sandbox cannot start it — nothing inside a stopped sandbox runs — so the wake schedule is how an inside bot gets runtime while your Mac is on. Docker Cloud's own always-online automation (schedules and webhook triggers, both also available over the `/v0` API) starts fresh sandboxes from a kit; it cannot resume an existing sandbox, and its auto-resume setting cannot be changed through `/v0`.

### Persistent state

When the kit declares a volume path (the `kettu-host` mixin declares `/home/agent/.kettu-persist`, optional), creating a sandbox attaches a managed volume named `kettu-<sandbox name>` there — the plugin ensures the volume exists (`GET /v0/volumes?filter=display_name=…`, else `POST /v0/volumes`) and passes it as `bindings.volumes` in the create request — and the kit's install step symlinks the Kettu state dirs into it. Bots, bot memory, projects, routines, the host identity and its pairings (`state/` minus transcripts, `remote/`), the installed marketplace extensions and `settings.json` then survive **delete + recreate with the same sandbox name**: delete the old sandbox, wait for the deletion to finish (a volume is held by one sandbox at a time — recreating while the old one still holds it answers 409 with a clear error), then create again with the same name and the volume reattaches with its state.

Chat transcripts deliberately do **not** persist: the kit pre-links `threads.db` and its WAL/SHM/journal files to an ephemeral dir (`/home/agent/.kettu-ephemeral`) so SQLite creates them on the sandbox disk — they grow fast and would fill the fixed 100 MiB cloud volume. Transcripts survive stop/start (wake cycles) but not delete + recreate; `sessions.json` and the search index do persist, so old session entries may reference transcripts that are gone after a recreate.

Cloud limits: one managed volume per sandbox, fixed at 100 MiB, so the daemon cache (`versions/`, ~300 MB) stays on the sandbox disk and is reinstalled on recreate; `settings.json` is symlinked best-effort (an atomic replace turns it back into a local file without breaking anything). Turn it off with *Persistent Kettu state* in the plugin settings. Sandboxes created outside the plugin (env file, CLI) get no managed volume — their state lives on the sandbox disk only. Local sandboxes get a block volume at the declared path directly. Volumes persist until you delete them (`DELETE /v0/volumes/{id}`); a deleted sandbox leaves its volume behind, so clean up orphans when you stop using a name.

### Optional Git repository

Enter a public HTTPS or SSH Git URL in the create form. After sandbox and integration setup, the plugin runs this argument vector as `agent`, without shell interpolation:

```text
git clone -- <url> /home/agent/workspace/<repo>
```

HTTPS URLs with embedded userinfo, SSH passwords, query strings, fragments, local paths and unsafe directory names are rejected. Private repositories still need suitable credentials inside the sandbox; the plugin does not handle Git credentials. If the destination already exists, Git's error is shown in the operation state.

## Scope and security notes

- This plugin uses Docker's experimental cloud `/v0` HTTPS API. It does not use the local daemon, whose Unix socket would require a host helper. API fields may change when Docker changes the experimental API.
- Lifecycle operations poll the exact same-origin `Location` URL returned by Docker rather than reconstructing an operation path. Only `202` responses are operation polls; a `201` create response links to the sandbox itself. Integration commands wait until the sandbox is `running`.
- Docker binds a credential only when the create names it, so the plugin resolves the kits' declared credential services (`/v0/kits/resolve`) and binds the matching account secret (`/v0/secrets`) explicitly. A kit credential that nothing answers leaves its agent without a key; the sandbox view lists each credential as `bound` or unbound so that state is visible instead of silent.
- Docker errors include the method, path, error code, reason, state and `X-Request-Id` when provided. A create conflict with reason `NAME_IN_USE` usually means an earlier attempt already created that name; open the existing sandbox or choose another name instead of repeatedly retrying the create.
- The Tailscale auth key is passed in `tailscale up` argv inside the remote sandbox. Use a dedicated key that you can revoke and rotate. Error output is redacted before it is shown.
- Tailscale and Kettu pairing links are one-time credentials. The plugin redacts them from errors and keeps them only in memory for display. Kettu itself stores the resulting paired-device identity inside the sandbox.
- Delete permanently removes the cloud sandbox and unpulled work. Stop pauses it and keeps its files.
- The wake schedule reaches only the same two Docker hosts as everything else; no new network permission was added for it. It is off until you name sandboxes, and the plugin log records every start it requests.
- Docker Cloud compute is billed separately and needs the appropriate Docker subscription. Pay-as-you-go compute charges continue while a sandbox runs, even idle; a stopped sandbox pauses its TTL and resumes it on start.

## Develop and verify

- Run `npm ci` once for the development-only TypeScript dependency. The plugin itself has no runtime dependencies and needs no build.
- `npm test` runs pure-helper tests and Kettu-harness tests against fake Docker and process APIs, including exact operation-Location polling, safe Git URL handling, integration command ordering and argument-vector cloning.
- `npm run typecheck` checks `sh.kettu/main.js` against the copied Kettu plugin API types. The types and test harness are MIT licensed; their license is in `types/LICENSE`.
- Final verification inside Kettu and Docker Cloud is still required: test list, create, start, stop, delete, automatic Tailscale join, both pairing fallbacks, a real Kettu host connection, a Vibe session and Git cloning with your own accounts.
