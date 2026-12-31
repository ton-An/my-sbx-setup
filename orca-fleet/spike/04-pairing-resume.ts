import { FleetClient } from "../src/client.js";
import { TailscaleKeys } from "../src/keys.js";
import { parseKitRefs } from "../src/kits.js";
import { sanitizeHostname } from "../src/names.js";
import { log, spikeConfig } from "./lib/env.js";

const step = "04";
const port = 6768;
const config = spikeConfig();
const name = sanitizeHostname(`spike04-${Date.now()}`);

const keys = new TailscaleKeys({
  clientId: config.tailscaleClientId,
  clientSecret: config.tailscaleClientSecret,
  tailnet: config.tailnet,
});
const key = await keys.mintEphemeralKey();
log(step, `minted ephemeral key id=${key.id}`);

const client = new FleetClient(config);
const sandbox = await client.create({
  name,
  kitRefs: parseKitRefs(config.kitRefs),
  environment: { TAILSCALE_AUTH_KEY: key.key },
  ttlSeconds: config.ttlSeconds,
});

try {
  log(step, "waiting for tailscale join and orcad startup");
  await new Promise((resolve) => setTimeout(resolve, 45000));
  const status = await sandbox.exec([
    "sh",
    "-c",
    "tailscale --socket=/var/run/tailscale/tailscaled.sock status 2>&1 | head -6; echo ---; tail -3 /tmp/orca-server.log 2>/dev/null",
  ]);
  log(step, `status:\n${status.stdout}${status.stderr}`);

  const host = `${name}.${config.tailnet}`;
  log(step, `minting Orca access link inside the sandbox for ${host}:${port}`);
  const pair = await sandbox.exec(["sh", "-c", `orca pair --address "${host}:${port}" 2>&1 | head -25`]);
  log(step, `pair output:\n${pair.stdout}${pair.stderr}`);
  log(step, "desktop: Settings > Remote hosts > Add server, paste the access link");
  log(step, "phone: orca pair --mobile --relay inside the sandbox (Orca Relay), or pair via the tailnet address");

  log(step, "stopping sandbox (processes pause, disk kept)");
  await sandbox.stop();
  await sandbox.refresh();
  log(step, `status after stop: ${sandbox.info().status}`);
  log(step, "phone resume path: Docker Sandboxes web console > Sandboxes > select sandbox > resume");

  log(step, "starting again from the API");
  await sandbox.start();
  await sandbox.renewTimeout(config.ttlSeconds);
  await sandbox.refresh();
  log(step, `status after start: ${sandbox.info().status}; TTL renewed to ${config.ttlSeconds}s`);
  log(step, "after resume, open connections drop; Orca Mobile and desktop clients reconnect, agent processes continue from memory");
} finally {
  log(step, "deleting sandbox");
  await client.remove(sandbox.info().id);
}
log(step, "done");
