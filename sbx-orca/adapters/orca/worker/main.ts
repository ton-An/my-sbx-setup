import type { OrcaWorkerApi } from "orca/worker";
import type { SbxSandbox } from "../src/protocol";

interface Config {
  dockerUsername: string;
  dockerPat: string;
  tailscaleClientId: string;
  tailscaleClientSecret: string;
  tailnet: string;
  kitRefs: string[];
  ttlSeconds: number;
}

interface KeyMaterial {
  id: string;
  key: string;
}

const API = "https://public-api.docker.com";
let cachedToken: string | undefined;

async function config(orca: OrcaWorkerApi): Promise<Config> {
  const cfg: Config = {
    dockerUsername: ((await orca.settings.get("dockerUsername")) as string) || process.env.DOCKER_USERNAME || "",
    dockerPat: ((await orca.settings.get("dockerPat")) as string) || process.env.DOCKER_PAT || "",
    tailscaleClientId: ((await orca.settings.get("tailscaleClientId")) as string) || process.env.TAILSCALE_OAUTH_CLIENT_ID || "",
    tailscaleClientSecret: ((await orca.settings.get("tailscaleClientSecret")) as string) || process.env.TAILSCALE_OAUTH_CLIENT_SECRET || "",
    tailnet: ((await orca.settings.get("tailnet")) as string) || process.env.TAILNET || "-",
    kitRefs: String((await orca.settings.get("kitRefs")) || process.env.SBX_KIT_REFS || "")
      .split(/[\n,]/)
      .map((entry) => entry.trim())
      .filter(Boolean),
    ttlSeconds: Number.parseInt(((await orca.settings.get("ttlSeconds")) as string) || process.env.SBX_TTL_SECONDS || "21600", 10),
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

async function token(cfg: Config): Promise<string> {
  if (cachedToken) {
    return cachedToken;
  }
  const response = await fetch("https://hub.docker.com/v2/users/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: cfg.dockerUsername, password: cfg.dockerPat }),
  });
  if (!response.ok) {
    throw new Error(`Docker Hub login failed: HTTP ${response.status}`);
  }
  const body = (await response.json()) as { token: string };
  cachedToken = body.token;
  return cachedToken;
}

async function api(cfg: Config, method: string, path: string, body?: unknown): Promise<any> {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${await token(cfg)}`,
      "content-type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`Docker API ${method} ${path} failed: HTTP ${response.status} ${await response.text()}`);
  }
  if (response.status === 204) {
    return null;
  }
  return response.json();
}

async function listSandboxes(cfg: Config): Promise<SbxSandbox[]> {
  const data = await api(cfg, "GET", "/v0/sandboxes");
  return data.sandboxes ?? data.items ?? data;
}

async function mintEphemeralKey(cfg: Config, tag = "tag:sandbox"): Promise<KeyMaterial> {
  const basic = Buffer.from(`${cfg.tailscaleClientId}:${cfg.tailscaleClientSecret}`).toString("base64");
  const tokenResponse = await fetch("https://api.tailscale.com/api/v2/oauth/token", {
    method: "POST",
    headers: {
      authorization: `Basic ${basic}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!tokenResponse.ok) {
    throw new Error(`Tailscale OAuth token failed: HTTP ${tokenResponse.status}`);
  }
  const { access_token: accessToken } = (await tokenResponse.json()) as { access_token: string };

  const response = await fetch(
    `https://api.tailscale.com/api/v2/tailnet/${encodeURIComponent(cfg.tailnet)}/keys`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        capabilities: {
          devices: {
            create: {
              reusable: false,
              ephemeral: true,
              preauthorized: true,
              tags: [tag],
            },
          },
        },
      }),
    },
  );
  if (!response.ok) {
    throw new Error(`Tailscale key mint failed: HTTP ${response.status} ${await response.text()}`);
  }
  return (await response.json()) as KeyMaterial;
}

export default async function activate(orca: OrcaWorkerApi): Promise<void> {
  const refresh = async (): Promise<void> => {
    const cfg = await config(orca);
    const sandboxes = await listSandboxes(cfg);
    await orca.storage.set("sandboxes", sandboxes);
    orca.panels.post("sbx.updated", { sandboxes });
  };

  orca.panels.handle("sbx.refresh", async () => {
    await refresh();
    return { ok: true };
  });

  orca.panels.handle("sbx.create", async ({ name }) => {
    const cfg = await config(orca);
    const clean = String(name ?? "").trim();
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(clean)) {
      throw new Error("Name must be 1-64 characters: letters, digits, _ or -");
    }
    const key = await mintEphemeralKey(cfg);
    await api(cfg, "POST", "/v0/sandboxes", {
      displayName: clean,
      kits: cfg.kitRefs,
      environment: { TAILSCALE_AUTH_KEY: key.key },
      timeoutSeconds: cfg.ttlSeconds,
      onTimeout: "stop",
    });
    await refresh();
    return { ok: true };
  });

  orca.panels.handle("sbx.start", async ({ id }) => {
    const cfg = await config(orca);
    await api(cfg, "POST", `/v0/sandboxes/${encodeURIComponent(String(id))}/start`);
    await refresh();
    return { ok: true };
  });

  orca.panels.handle("sbx.stop", async ({ id }) => {
    const cfg = await config(orca);
    await api(cfg, "POST", `/v0/sandboxes/${encodeURIComponent(String(id))}/stop`);
    await refresh();
    return { ok: true };
  });

  orca.panels.handle("sbx.remove", async ({ id }) => {
    const cfg = await config(orca);
    await api(cfg, "DELETE", `/v0/sandboxes/${encodeURIComponent(String(id))}`);
    await refresh();
    return { ok: true };
  });
}
