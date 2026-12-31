import { FleetClient } from "../src/client.js";
import { parseKitRefs } from "../src/kits.js";
import { log, spikeConfig } from "./lib/env.js";

const step = "01";
const config = spikeConfig();
const client = new FleetClient(config);

log(step, "querying deployment features (/v0/features)");
const features = await client.features();
log(step, `features: ${JSON.stringify(features).slice(0, 600)}`);

const kitRefs = parseKitRefs(config.kitRefs);
log(step, `previewing composition of ${kitRefs.length} kits (no sandbox created)`);
const composition = await client.preview({ kits: kitRefs });
for (const kit of composition.kits) {
  log(step, `kit ${kit.ref} kind=${kit.kind} name=${kit.name} version=${kit.version ?? "?"} digest=${kit.digest.slice(0, 12)}`);
}
for (const warning of composition.warnings) {
  log(step, `composition warning: ${JSON.stringify(warning)}`);
}

const name = `spike01-${Date.now()}`;
log(step, `creating sandbox ${name}`);
const sandbox = await client.create({ name, kitRefs, ttlSeconds: config.ttlSeconds });
try {
  const info = sandbox.info();
  log(step, `created id=${info.id} status=${info.status}`);
  const result = await sandbox.exec([
    "sh",
    "-c",
    "uname -m; head -3 /etc/os-release; ls /usr/share/sandbox/kit 2>/dev/null",
  ]);
  log(step, `exec exit=${result.exitCode}\n${result.stdout}${result.stderr}`);
} finally {
  log(step, "deleting sandbox");
  await client.remove(sandbox.info().id);
}
log(step, "done");
