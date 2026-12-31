import { createSandbox, deleteSandbox, listSandboxes, startSandbox, stopSandbox } from "./docker.mjs";
import { mintEphemeralKey } from "./tailscale.mjs";

async function config(orca) {
  const cfg = {
    dockerUsername: (await orca.settings.get("dockerUsername")) || process.env.DOCKER_USERNAME || "",
    dockerPat: (await orca.settings.get("dockerPat")) || process.env.DOCKER_PAT || "",
    tailscaleClientId: (await orca.settings.get("tailscaleClientId")) || process.env.TAILSCALE_OAUTH_CLIENT_ID || "",
    tailscaleClientSecret: (await orca.settings.get("tailscaleClientSecret")) || process.env.TAILSCALE_OAUTH_CLIENT_SECRET || "",
    tailnet: (await orca.settings.get("tailnet")) || process.env.TAILNET || "-",
    kitRefs: String((await orca.settings.get("kitRefs")) || process.env.FLEET_KIT_REFS || "")
      .split(/[\n,]/)
      .map((entry) => entry.trim())
      .filter(Boolean),
    ttlSeconds: Number.parseInt((await orca.settings.get("ttlSeconds")) || process.env.FLEET_TTL_SECONDS || "21600", 10),
  };
  if (!cfg.dockerUsername || !cfg.dockerPat) {
    throw new Error("Docker credentials missing: fill in the plugin settings or set DOCKER_USERNAME and DOCKER_PAT");
  }
  if (!cfg.tailscaleClientId || !cfg.tailscaleClientSecret) {
    throw new Error("Tailscale OAuth client missing: fill in the plugin settings or set TAILSCALE_OAUTH_CLIENT_ID and TAILSCALE_OAUTH_CLIENT_SECRET");
  }
  if (cfg.kitRefs.length === 0) {
    throw new Error("No kit references configured: add them in the plugin settings, base workload first");
  }
  if (!Number.isFinite(cfg.ttlSeconds) || cfg.ttlSeconds <= 0) {
    throw new Error("TTL must be a positive number of seconds");
  }
  return cfg;
}

/** @type {import('orca/worker').Activate} */
export default async function activate(orca) {
  orca.panels.handle("fleet.list", async () => {
    const cfg = await config(orca);
    const sandboxes = await listSandboxes(cfg);
    return { sandboxes };
  });

  orca.panels.handle("fleet.create", async ({ name }) => {
    const cfg = await config(orca);
    const clean = String(name ?? "").trim();
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(clean)) {
      throw new Error("Name must be 1-64 characters: letters, digits, _ or -");
    }
    const key = await mintEphemeralKey(cfg);
    const created = await createSandbox(cfg, {
      name: clean,
      kitRefs: cfg.kitRefs,
      environment: { TAILSCALE_AUTH_KEY: key.key },
      timeoutSeconds: cfg.ttlSeconds,
    });
    return { created };
  });

  orca.panels.handle("fleet.start", async ({ id }) => {
    const cfg = await config(orca);
    await startSandbox(cfg, String(id));
    return { ok: true };
  });

  orca.panels.handle("fleet.stop", async ({ id }) => {
    const cfg = await config(orca);
    await stopSandbox(cfg, String(id));
    return { ok: true };
  });

  orca.panels.handle("fleet.remove", async ({ id }) => {
    const cfg = await config(orca);
    await deleteSandbox(cfg, String(id));
    return { ok: true };
  });
}
