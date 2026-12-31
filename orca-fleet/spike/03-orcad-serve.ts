import { FleetClient } from "../src/client.js";
import { parseKitRefs } from "../src/kits.js";
import { log, spikeConfig } from "./lib/env.js";

const step = "03";
const config = spikeConfig();
const client = new FleetClient(config);
const name = `spike03-${Date.now()}`;

log(step, `creating sandbox ${name} without a Tailscale key (the tailscale hook will report the missing key; expected)`);
const sandbox = await client.create({
  name,
  kitRefs: parseKitRefs(config.kitRefs),
  ttlSeconds: config.ttlSeconds,
});

try {
  await new Promise((resolve) => setTimeout(resolve, 15000));
  const result = await sandbox.exec([
    "sh",
    "-c",
    "orca --version 2>&1; echo ---LOG---; tail -20 /tmp/orca-server.log 2>/dev/null; echo ---LISTEN---; (ss -ltn 2>/dev/null || netstat -ltn 2>/dev/null) | grep 6768",
  ]);
  log(step, `orcad checks (exit=${result.exitCode}):\n${result.stdout}${result.stderr}`);
  log(step, "verify: orca --version prints a release, the log shows serve startup, loopback :6768 listens");
  log(step, "then watch policy logs for denied orca auth/relay hosts and adjust kits/orca-server network-policy runtime allow");
} finally {
  log(step, "deleting sandbox");
  await client.remove(sandbox.info().id);
}
log(step, "done");
