import type { OrcaWorkerApi } from "orca/worker";
import type { SbxAuthStatus, SbxSandbox } from "../src/protocol";

const API = "https://public-api.docker.com";
const DOCKER_TOKEN_URL = "https://hub.docker.com/v2/auth/token";
const TAILSCALE_API = "https://api.tailscale.com/api/v2";
const TAILSCALE_SOCKET = "/var/run/tailscale/tailscaled.sock";
const AUTH_CONFIG_KEY = "authConfig";
const DOCKER_PAT_KEY = "dockerPat";
const TAILSCALE_SECRET_KEY = "tailscaleClientSecret";

type AuthConfig = {
  dockerUsername: string;
  tailnet: string;
  tailscaleClientId: string;
};

interface CachedToken {
  value: string;
  expiresAt: number;
}

interface ExecResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const sanitizeHostname = (name: string): string => {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "-")
    .replace(/^-+/, "")
    .slice(0, 20)
    .replace(/-+$/, "");
  return cleaned || "sandbox";
};

const tokenExpiry = (value: unknown): number => {
  const seconds = Number(value);
  const lifetime = Number.isFinite(seconds) && seconds > 0 ? seconds : 3600;
  return Date.now() + Math.max(1, lifetime - 300) * 1000;
};

export default async function activate(orca: OrcaWorkerApi): Promise<void> {
  let dockerAccess: CachedToken | undefined;
  let tailscaleAccess: CachedToken | undefined;

  const secretProtection = async (): Promise<"os-keyring" | "unavailable"> => {
    if (!orca.host.has("secrets.protection")) {
      return "unavailable";
    }
    try {
      return (await orca.host.call("secrets.protection")).status;
    } catch {
      return "unavailable";
    }
  };

  const readAuthConfig = async (): Promise<AuthConfig> => {
    const stored = await orca.storage.get(AUTH_CONFIG_KEY);
    const record = stored && typeof stored === "object" && !Array.isArray(stored)
      ? stored as Record<string, unknown>
      : {};
    return {
      dockerUsername: String(record.dockerUsername ?? ""),
      tailnet: String(record.tailnet ?? "-") || "-",
      tailscaleClientId: String(record.tailscaleClientId ?? ""),
    };
  };

  const authStatus = async (): Promise<SbxAuthStatus> => {
    const config = await readAuthConfig();
    const [dockerPat, tailscaleClientSecret, protection] = await Promise.all([
      orca.secrets.get(DOCKER_PAT_KEY),
      orca.secrets.get(TAILSCALE_SECRET_KEY),
      secretProtection(),
    ]);
    return {
      ...config,
      dockerConfigured: Boolean(config.dockerUsername && dockerPat),
      tailscaleConfigured: Boolean(config.tailscaleClientId && tailscaleClientSecret),
      protection,
    };
  };

  const exchangeDockerToken = async (username: string, pat: string): Promise<CachedToken> => {
    const response = await fetch(DOCKER_TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ identifier: username, secret: pat }),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) {
      throw new Error(`Docker token exchange failed: HTTP ${response.status}`);
    }
    const data = await response.json();
    if (typeof data.access_token !== "string" || !data.access_token) {
      throw new Error("Docker token exchange returned no access token");
    }
    return { value: data.access_token, expiresAt: tokenExpiry(data.expires_in) };
  };

  const exchangeTailscaleToken = async (clientId: string, clientSecret: string): Promise<CachedToken> => {
    const response = await fetch(`${TAILSCALE_API}/oauth/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) {
      throw new Error(`Tailscale token exchange failed: HTTP ${response.status}`);
    }
    const data = await response.json();
    if (typeof data.access_token !== "string" || !data.access_token) {
      throw new Error("Tailscale token exchange returned no access token");
    }
    return { value: data.access_token, expiresAt: tokenExpiry(data.expires_in) };
  };

  const dockerToken = async (): Promise<string> => {
    if (dockerAccess && dockerAccess.expiresAt > Date.now()) {
      return dockerAccess.value;
    }
    const config = await readAuthConfig();
    const pat = await orca.secrets.get(DOCKER_PAT_KEY);
    if (!config.dockerUsername || !pat) {
      orca.panels.post("sbx.dockerLoginRequired", { reason: "Configure the Docker username and PAT" });
      throw new Error("Configure the Docker username and PAT in the panel");
    }
    try {
      dockerAccess = await exchangeDockerToken(config.dockerUsername, pat);
      return dockerAccess.value;
    } catch {
      dockerAccess = undefined;
      orca.panels.post("sbx.dockerLoginRequired", { reason: "Docker PAT login failed" });
      throw new Error("Docker PAT login failed; update the saved login");
    }
  };

  const tailscaleToken = async (): Promise<string> => {
    if (tailscaleAccess && tailscaleAccess.expiresAt > Date.now()) {
      return tailscaleAccess.value;
    }
    const config = await readAuthConfig();
    const clientSecret = await orca.secrets.get(TAILSCALE_SECRET_KEY);
    if (!config.tailscaleClientId || !clientSecret) {
      throw new Error("Configure the Tailscale OAuth client in the panel");
    }
    tailscaleAccess = await exchangeTailscaleToken(config.tailscaleClientId, clientSecret);
    return tailscaleAccess.value;
  };

  const api = async (method: string, path: string, body?: unknown): Promise<any> => {
    const send = (token: string) => fetch(`${API}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    let response = await send(await dockerToken());
    if (response.status === 401) {
      dockerAccess = undefined;
      response = await send(await dockerToken());
    }
    if (response.status === 401) {
      orca.panels.post("sbx.dockerLoginRequired", { reason: "Docker rejected the saved PAT" });
      throw new Error("Docker rejected the saved PAT; update the login");
    }
    if (!response.ok) {
      throw new Error(`Docker API ${method} ${path} failed: HTTP ${response.status}`);
    }
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  };

  const tailscaleApi = async (path: string, body: unknown): Promise<any> => {
    const send = (token: string) => fetch(`${TAILSCALE_API}${path}`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    let response = await send(await tailscaleToken());
    if (response.status === 401) {
      tailscaleAccess = undefined;
      response = await send(await tailscaleToken());
    }
    if (!response.ok) {
      throw new Error(`Tailscale API request failed: HTTP ${response.status}`);
    }
    return response.json();
  };

  const refresh = async (): Promise<void> => {
    const data = await api("GET", "/v0/sandboxes");
    const rows = (Array.isArray(data) ? data : data.sandboxes ?? data.items ?? []) as any[];
    const sandboxes: SbxSandbox[] = rows.map((row) => ({
      id: String(row.id),
      displayName: row.display_name ?? row.displayName,
      status: String(row.status ?? "unknown"),
    }));
    await orca.storage.set("sandboxes", sandboxes);
    orca.panels.post("sbx.updated", { sandboxes });
  };

  const execInSandbox = async (id: string, cmd: string[]): Promise<ExecResult> => {
    const base = `/v0/sandboxes/${encodeURIComponent(id)}/processes`;
    const started = await api("POST", base, { cmd, user: "0" });
    const processId = String(started?.id ?? started?.process?.id ?? "");
    if (!processId) {
      throw new Error("Docker did not return a process ID");
    }
    let cursor = "0";
    let stdout = "";
    let stderr = "";
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const output = await api(
        "GET",
        `${base}/${encodeURIComponent(processId)}/output?resume_from=${encodeURIComponent(cursor)}`,
      );
      const chunks = Array.isArray(output?.chunks) ? output.chunks : [];
      for (const chunk of chunks) {
        const text = Buffer.from(String(chunk.data ?? ""), "base64").toString("utf8");
        if (chunk.stream === "stderr") {
          stderr += text;
        } else {
          stdout += text;
        }
      }
      cursor = String(output?.next_resume_from ?? cursor);
      if (output?.exited) {
        return { exitCode: Number(output.exited.exit_code), stdout, stderr };
      }
      await sleep(500);
    }
    throw new Error("Sandbox command timed out");
  };

  const waitForTailscale = async (id: string): Promise<void> => {
    for (let attempt = 0; attempt < 60; attempt += 1) {
      try {
        const result = await execInSandbox(id, [
          "tailscale",
          `--socket=${TAILSCALE_SOCKET}`,
          "status",
          "--json",
        ]);
        if (result.exitCode === 0) {
          return;
        }
      } catch {
        await sleep(5000);
        continue;
      }
      await sleep(5000);
    }
    throw new Error("Tailscale did not become ready in the sandbox");
  };

  const mintTailscaleAuthKey = async (name: string): Promise<string> => {
    const config = await readAuthConfig();
    const data = await tailscaleApi(`/tailnet/${encodeURIComponent(config.tailnet || "-")}/keys`, {
      capabilities: {
        devices: {
          create: {
            reusable: false,
            ephemeral: true,
            preauthorized: true,
            tags: ["tag:sandbox"],
          },
        },
      },
      expirySeconds: 3600,
      description: `sbx-orca ${name}`,
    });
    if (typeof data.key !== "string" || !data.key) {
      throw new Error("Tailscale returned no auth key");
    }
    return data.key;
  };

  const watchTailscaleLogin = async (id: string): Promise<void> => {
    for (let attempt = 0; attempt < 36; attempt += 1) {
      const result = await execInSandbox(id, ["sh", "-c", "cat /tmp/tailscale.log 2>/dev/null"]);
      const match = result.stdout.match(/https:\/\/login\.tailscale\.com\/\S+/);
      if (match) {
        orca.panels.post("sbx.tailscaleLogin", { url: match[0], sandboxId: id });
        return;
      }
      await sleep(5000);
    }
    throw new Error("Tailscale login link did not appear");
  };

  const configureTailscale = async (id: string, name: string): Promise<void> => {
    const config = await readAuthConfig();
    const clientSecret = await orca.secrets.get(TAILSCALE_SECRET_KEY);
    const automatic = Boolean(config.tailscaleClientId && clientSecret);
    await waitForTailscale(id);
    const hostname = sanitizeHostname(name);
    const upArgs = [
      "tailscale",
      `--socket=${TAILSCALE_SOCKET}`,
      "up",
      `--hostname=${hostname}`,
      "--accept-dns=false",
      "--netfilter-mode=off",
    ];
    if (automatic) {
      const authKey = await mintTailscaleAuthKey(name);
      const result = await execInSandbox(id, [...upArgs, `--auth-key=${authKey}`]);
      if (result.exitCode !== 0) {
        throw new Error("Tailscale automatic login failed");
      }
      orca.panels.post("sbx.tailscaleConnected", { sandboxId: id });
      return;
    }
    const script = `nohup tailscale --socket=${TAILSCALE_SOCKET} up --hostname=${hostname} --accept-dns=false --netfilter-mode=off >/tmp/tailscale.log 2>&1 </dev/null &`;
    const result = await execInSandbox(id, ["sh", "-c", script]);
    if (result.exitCode !== 0) {
      throw new Error("Tailscale login could not be started");
    }
    await watchTailscaleLogin(id);
  };

  orca.panels.handle("sbx.auth.status", async () => authStatus());

  orca.panels.handle("sbx.auth.configure", async ({
    dockerUsername,
    dockerPat,
    tailnet,
    tailscaleClientId,
    tailscaleClientSecret,
  }) => {
    if (await secretProtection() !== "os-keyring") {
      throw new Error("Orca's OS keyring is unavailable; unlock it before saving credentials");
    }
    const previous = await readAuthConfig();
    const config: AuthConfig = {
      dockerUsername: String(dockerUsername ?? "").trim() || previous.dockerUsername,
      tailnet: String(tailnet ?? "").trim() || previous.tailnet || "-",
      tailscaleClientId: String(tailscaleClientId ?? "").trim() || previous.tailscaleClientId,
    };
    const pat = String(dockerPat ?? "").trim() || await orca.secrets.get(DOCKER_PAT_KEY);
    const clientSecret = String(tailscaleClientSecret ?? "").trim()
      || await orca.secrets.get(TAILSCALE_SECRET_KEY);
    if (!config.dockerUsername || !pat) {
      throw new Error("Docker username and PAT are required");
    }
    if (!config.tailscaleClientId || !clientSecret) {
      throw new Error("Tailscale OAuth client ID and secret are required");
    }

    let dockerTokenValue: CachedToken;
    let tailscaleTokenValue: CachedToken;
    try {
      dockerTokenValue = await exchangeDockerToken(config.dockerUsername, pat);
    } catch {
      throw new Error("Docker PAT login failed; check the username, PAT, and its scopes");
    }
    try {
      tailscaleTokenValue = await exchangeTailscaleToken(config.tailscaleClientId, clientSecret);
    } catch {
      throw new Error("Tailscale OAuth login failed; check the client ID and secret");
    }

    await orca.secrets.set(DOCKER_PAT_KEY, pat);
    await orca.secrets.set(TAILSCALE_SECRET_KEY, clientSecret);
    await orca.storage.set(AUTH_CONFIG_KEY, config);
    dockerAccess = dockerTokenValue;
    tailscaleAccess = tailscaleTokenValue;
    return authStatus();
  });

  orca.panels.handle("sbx.auth.clear", async () => {
    await Promise.all([
      orca.secrets.delete(DOCKER_PAT_KEY),
      orca.secrets.delete(TAILSCALE_SECRET_KEY),
      orca.storage.delete(AUTH_CONFIG_KEY),
    ]);
    dockerAccess = undefined;
    tailscaleAccess = undefined;
    return authStatus();
  });

  orca.panels.handle("sbx.refresh", async () => {
    await refresh();
    return { ok: true };
  });

  orca.panels.handle("sbx.create", async ({ name, kitRefs, ttlSeconds }) => {
    const clean = String(name ?? "").trim();
    const ttl = Number(ttlSeconds ?? 3600);
    const refs = (Array.isArray(kitRefs) ? kitRefs : [])
      .map((entry) => String(entry).trim())
      .filter(Boolean);
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(clean)) {
      throw new Error("Name must be 1-64 characters: letters, digits, _ or -");
    }
    if (refs.length === 0) {
      throw new Error("Add at least one kit reference, base workload first");
    }
    if (!Number.isSafeInteger(ttl) || ttl <= 0) {
      throw new Error("TTL must be a positive integer in seconds");
    }
    const kits = refs.map((ref) => ({ ref }));
    const resolved = await api("POST", "/v0/kits/resolve", { kits });
    const resolution = JSON.stringify(resolved ?? {});
    const usesTailscale = resolution.includes("tailscaled")
      || resolution.includes("/tailscale:")
      || refs.some((ref) => ref.includes("/tailscale:"));
    const created = await api("POST", "/v0/sandboxes", {
      display_name: clean,
      kits,
      timeout_seconds: ttl,
      on_timeout: "stop",
    });
    const id = String(created?.id ?? created?.sandbox?.id ?? created?.resourceId ?? "");
    if (id && usesTailscale) {
      void configureTailscale(id, clean).catch((cause: unknown) => {
        orca.panels.post("sbx.tailscaleError", {
          sandboxId: id,
          message: cause instanceof Error ? cause.message : "Tailscale setup failed",
        });
      });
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
