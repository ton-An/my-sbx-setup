# Phone runbook (stock apps only)

No custom apps, no webpages of ours. Two stock surfaces:

## Agent work: Orca Mobile

1. Pair once per sandbox. Either over the tailnet (the sandbox's
   `tailscale serve` address, `<node>.<tailnet>:6768`) or through Orca Relay:
   run `orca pair --mobile --relay` inside the sandbox (via the laptop plugin
   or API exec) and approve on the phone.
2. Use Orca Mobile natively: agent chat, diffs, terminals, files, source
   control, quick replies. The sandbox's `orcad` owns the sessions, so agents
   keep running while the phone or laptop is offline.
3. After a sandbox resume, open connections have dropped: reopen the app and
   reconnect. Agent processes continue from memory.

## Resume and stop: Docker's Sandboxes web console

1. Open Docker's Sandboxes web console in the phone browser
   (https://docs.docker.com/sandboxes-web/ describes it) and sign in with the
   same Docker account.
2. Sandboxes list: select the sandbox and resume (or stop). Processes pause on
   stop and continue from memory on resume; the disk is kept.
3. Watch the TTL: cloud sandboxes start with a one-hour deadline. The laptop
   plugin sets a longer `timeoutSeconds` at creation and can renew it
   (`renewTimeout`). The console also shows the remaining time.

## Accepted limitation

No sandbox creation from the phone (for now). Creation happens from the laptop
plugin. Docker's console can also launch sandboxes, so this limitation can be
lifted later without any new code of ours.
