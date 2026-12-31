import type { OrcaWorkerApi } from "orca/worker";
import type { SbxSandbox } from "../src/protocol";

interface Config {
  tailnet: string;
  kitRefs: string[];
  ttlSeconds: number;
}

interface DeviceCode {
  device_code: string;
  user_code: string;
  verification_uri_complete: string;
  expires_in: number;
  interval: number;
}

interface TokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

const TENANT = "https://login.docker.com";
const CLIENT_ID = "L4v0dmlNBpYUjGGab0C2JtgTgXr1Qz4d";
const AUDIENCE = "https://hub.docker.com";
const API = "https://public-api.docker.com";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default async function activate(orca: OrcaWorkerApi): Promise<void> {
  let accessToken: string | undefined;

  const config = async (): Promise<Config> => {
    const cfg: Config = {
      tailnet: ((await orca.settings.get("tailnet")) as string) || process.env.TAILNET || "-",
      kitRefs: String((await orca.settings.get("kitRefs")) || process.env.SBX_KIT_REFS || "")
        .split(/[\n,]/)
        .map((entry) => entry.trim())
        .filter(Boolean),
      ttlSeconds: Number.parseInt(
        ((await orca.settings.get("ttlSeconds")) as string) || process.env.SBX_TTL_SECONDS || "21600",
        10,
      ),
    };
    if (cfg.kitRefs.length === 0) {
      throw new Error("No kit references configured: add them in the plugin settings, base workload first");
    }
    if (!Number.isFinite(cfg.ttlSeconds) || cfg.ttlSeconds <= 0) {
      throw new Error("TTL must be a positive number of seconds");
    }
    return cfg;
  };

  const pollForToken = async (state: DeviceCode): Promise<void> => {
    const deadline = Date.now() + state.expires_in * 1000;
    const interval = Math.max(state.interval, 1) * 1000;
    while (Date.now() < deadline) {
      await sleep(interval);
      const response = await fetch(`${TENANT}/oauth/token`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "urn:ietf:params:oauth:grant-type:device_code",
          client_id: CLIENT_ID,
          device_code: state.device_code,
        }),
      });
      const body = (await response.json()) as TokenResponse;
      if (body.access_token) {
        accessToken = body.access_token;
        orca.panels.post("sbx.dockerLoggedIn", {});
        return;
      }
      if (body.error === "authorization_pending") {
        continue;
      }
      if (body.error === "slow_down") {
        await sleep(interval);
        continue;
      }
      orca.panels.post("sbx.dockerLoginRequired", {
        reason: body.error_description ?? body.error ?? `HTTP ${response.status}`,
      });
      return;
    }
    orca.panels.post("sbx.dockerLoginRequired", { reason: "Device code expired" });
  };

  const api = async (method: string, path: string, body?: unknown): Promise<any> => {
    if (!accessToken) {
      orca.panels.post("sbx.dockerLoginRequired", { reason: "Not logged in" });
      throw new Error("Log in to Docker first (button in the panel)");
    }
    const response = await fetch(`${API}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.status === 401) {
      accessToken = undefined;
      orca.panels.post("sbx.dockerLoginRequired", { reason: "Session expired" });
      throw new Error("Docker session expired: log in again");
    }
    if (!response.ok) {
      throw new Error(`Docker API ${method} ${path} failed: HTTP ${response.status} ${await response.text()}`);
    }
    if (response.status === 204) {
      return null;
    }
    return response.json();
  };

  const refresh = async (): Promise<void> => {
    const data = await api("GET", "/v0/sandboxes");
    const sandboxes = (data.sandboxes ?? data.items ?? data) as SbxSandbox[];
    await orca.storage.set("sandboxes", sandboxes);
    orca.panels.post("sbx.updated", { sandboxes });
  };

  const execInSandbox = async (id: string, script: string): Promise<string> => {
    const data = await api("POST", `/v0/sandboxes/${encodeURIComponent(id)}/exec`, {
      command: ["sh", "-c", script],
    });
    return `${data.stdout ?? ""}${data.stderr ?? ""}`;
  };

  const watchTailscaleLogin = async (id: string): Promise<void> => {
    for (let attempt = 0; attempt < 24; attempt += 1) {
      await sleep(5000);
      try {
        const log = await execInSandbox(id, "cat /tmp/tailscale.log 2>/dev/null");
        const match = log.match(/https:\/\/login\.tailscale\.com\/\S+/);
        if (match) {
          orca.panels.post("sbx.tailscaleLogin", { url: match[0], sandboxId: id });
          return;
        }
      } catch {
        return;
      }
    }
  };

  orca.panels.handle("sbx.login", async () => {
    const response = await fetch(`${TENANT}/oauth/device/code`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        audience: AUDIENCE,
        scope: "openid offline_access",
      }),
    });
    if (!response.ok) {
      throw new Error(`Docker device login failed to start: HTTP ${response.status}`);
    }
    const state = (await response.json()) as DeviceCode;
    orca.panels.post("sbx.dockerLogin", { url: state.verification_uri_complete, code: state.user_code });
    void pollForToken(state);
    return { ok: true };
  });

  orca.panels.handle("sbx.refresh", async () => {
    await refresh();
    return { ok: true };
  });

  orca.panels.handle("sbx.create", async ({ name }) => {
    const cfg = await config();
    const clean = String(name ?? "").trim();
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(clean)) {
      throw new Error("Name must be 1-64 characters: letters, digits, _ or -");
    }
    const created = await api("POST", "/v0/sandboxes", {
      displayName: clean,
      kits: cfg.kitRefs,
      timeoutSeconds: cfg.ttlSeconds,
      onTimeout: "stop",
    });
    const id = String(created?.id ?? created?.sandbox?.id ?? created?.resourceId ?? "");
    if (id) {
      void watchTailscaleLogin(id);
    }
    await refresh();
    return { ok: true };
  });

  orca.panels.handle("sbx.start", async ({ id }) => {
    await api("POST", `/v0/sandboxes/${encodeURIComponent(String(id))}/start`);
    await refresh();
    return { ok: true };
  });

  orca.panels.handle("sbx.stop", async ({ id }) => {
    await api("POST", `/v0/sandboxes/${encodeURIComponent(String(id))}/stop`);
    await refresh();
    return { ok: true };
  });

  orca.panels.handle("sbx.remove", async ({ id }) => {
    await api("DELETE", `/v0/sandboxes/${encodeURIComponent(String(id))}`);
    await refresh();
    return { ok: true };
  });
}
