import { FleetClient } from "../src/client.js";
import { TailscaleKeys } from "../src/keys.js";
import { parseKitRefs } from "../src/kits.js";
import { sanitizeHostname } from "../src/names.js";
import { log, spikeConfig } from "./lib/env.js";

const step = "02";
const config = spikeConfig();
const name = sanitizeHostname(`spike02-${Date.now()}`);

log(step, "minting ephemeral, single-use, tag:sandbox key via Tailscale OAuth client");
const keys = new TailscaleKeys({
  clientId: config.tailscaleClientId,
  clientSecret: config.tailscaleClientSecret,
  tailnet: config.tailnet,
});
const key = await keys.mintEphemeralKey();
log(step, `minted key id=${key.id}`);

const client = new FleetClient(config);
log(step, `creating sandbox ${name} with TAILSCALE_AUTH_KEY as launch env`);
const sandbox = await client.create({
  name,
  kitRefs: parseKitRefs(config.kitRefs),
  environment: { TAILSCALE_AUTH_KEY: key.key },
  ttlSeconds: config.ttlSeconds,
});

try {
  let joined = false;
  for (let attempt = 1; attempt <= 24 && !joined; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    const result = await sandbox.exec([
      "sh",
      "-c",
      "tailscale --socket=/var/run/tailscale/tailscaled.sock status 2>&1 | head -8; echo ---; tail -5 /tmp/tailscale.log 2>/dev/null",
    ]);
    log(step, `attempt ${attempt}:\n${result.stdout}${result.stderr}`);
    joined = result.stdout.includes("Logged in") || result.stdout.includes("online");
  }
  if (!joined) {
    throw new Error("tailscale did not join within 2 minutes; inspect /tmp/tailscale.log and /tmp/tailscale-daemon.log via exec");
  }
  log(step, "auto-join verified without interactive login");

  const serve = await sandbox.exec([
    "sh",
    "-c",
    "tailscale --socket=/var/run/tailscale/tailscaled.sock serve status 2>&1 | head -20",
  ]);
  log(step, `serve status:\n${serve.stdout}${serve.stderr}`);
  log(step, `expected serve address: https://${name}.${config.tailnet}:6768 (MagicDNS name may differ; check tailscale status)`);
} finally {
  log(step, "deleting sandbox; the ephemeral node leaves the tailnet automatically");
  await client.remove(sandbox.info().id);
}
log(step, "done");
