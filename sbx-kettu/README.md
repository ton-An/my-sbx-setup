Control Docker Cloud Sandboxes from Kettu over the HTTPS API. Create, start, stop and delete sandboxes, then join Tailscale automatically with a pre-authorized key or show a one-time pairing link.

What you get
- A Sandboxes page in Kettu's sidebar with every cloud sandbox and its state.
- A New sandbox form for the name, kit refs and TTL.
- Start, stop, delete, refresh and detail actions on every sandbox.
- Automatic Tailscale setup after create and start, and a Tailscale action to run it again.
- The sandbox's Tailscale DNS name once connected.
- A clickable one-time Tailscale pairing link when no auth key is configured.
- English and Simplified Chinese UI text.

Light by design
- One JavaScript plugin in Kettu's QuickJS WebAssembly sandbox.
- No native helper, worker, host shell, local sbx CLI, SSH, filesystem, relay or inbound listener.
- No process.run permission and no agent tools permission.
- Only two network permissions: network:hub.docker.com and network:public-api.docker.com.
- The Docker PAT goes only to hub.docker.com for a short-lived bearer token. That bearer token goes only to public-api.docker.com.
- The PAT, bearer token and Tailscale auth key are never written to plugin storage. The bearer token is cached in memory only.
- Tailscale commands run inside the remote sandbox through Docker's process API. No command runs on the Kettu host.
- The default kits are docker.io/sbx/vibe:2.25.5 and docker.io/antonswebfabrik/tailscale:3.1.4. They run Vibe without the Orca server.
- Docker Cloud currently accepts the official Vibe 2.25.5 kit from Docker Hub. This repository's newer Vibe kit is on GHCR, which the cloud refuses; use a newer kit only after publishing it or a set containing it to an allowed registry such as Docker Hub.
- The create form upgrades the previous shell-plus-Tailscale default to Vibe automatically. Custom kit refs are preserved, and the plugin never changes your settings itself.

Set it up
1. In Kettu, open Marketplace › Installed › Plugins › Add plugin and choose this sbx-kettu folder. For a published plugin, use Marketplace › Publish with this GitHub repository and the sbx-kettu folder.
2. Open the plugin settings. Enter your Docker username and a personal access token with Cloud Sandboxes access (sandbox:use). Add Repo Read-only too if you use private kits.
3. Optionally enter a dedicated Tailscale auth key. For automatic join, make it reusable, ephemeral and pre-approved, and restrict it to a tag such as tag:ai-sandbox. Leave it empty to get a pairing link instead.
4. Adjust the default kit refs and TTL if needed. A Tailscale kit must install tailscale and tailscaled, with tailscaled listening on /var/run/tailscale/tailscaled.sock. The default Tailscale mixin does this in userspace mode.

Use
Open SBX in the sidebar. Choose New sandbox, enter a name and choose Create. Creation and Tailscale setup continue in the background; the page refreshes while it is open. Use the row menu or the detail page to start, stop, delete or retry Tailscale setup.

Without an auth key, the Tailscale section shows a one-time https://login.tailscale.com/a/... link. Open it and approve the device. The plugin reads the link through Docker's API and then stops the remote tailscale up process. With an auth key, no browser step appears and the connected Tailscale DNS name is shown instead.

Use from the Kettu app and paired clients
The plugin runs inside Kettu, not in kettu-relay. Kettu's normal paired desktop, web and mobile clients can use its views through the connection you already configured: LAN, Tailscale, SSH or a self-hosted Kettu relay. The plugin adds no relay of its own and opens no port. Operations need the Kettu host and plugin to be running; there is no always-on host worker.

Scope and security notes
- This plugin uses Docker's experimental cloud /v0 HTTPS API. It does not use the local daemon, whose Unix socket would require a host helper. API fields may change when Docker changes the experimental API.
- The Tailscale auth key is passed in tailscale up argv inside the remote sandbox, as in sbx-orca. Use a dedicated key that you can revoke and rotate. Error output is redacted before it is shown.
- A pairing link is a one-time credential. Kettu asks before opening links, and the plugin keeps it only in memory for display.
- Delete permanently removes the cloud sandbox and unpulled work. Stop pauses it and keeps its files.
- Docker Cloud compute is billed separately and needs the appropriate Docker subscription.

Develop and verify
- Run npm ci once for the development-only TypeScript dependency. The plugin itself has no runtime dependencies and needs no build.
- npm test runs the pure-helper unit tests and a Kettu harness smoke test that loads the plugin without Node or browser globals and renders the native views against a fake Docker API.
- npm run typecheck checks sh.kettu/main.js against the copied Kettu plugin API types. The types and test harness are MIT licensed; their license is in types/LICENSE.
- Final verification inside Kettu is still required: add the folder under Marketplace › Installed › Plugins › Add plugin, or ask an agent to run marketplace_check on it. Then test list, create, start, stop, delete, automatic Tailscale join and the no-key pairing-link fallback with your own Docker and Tailscale accounts.
