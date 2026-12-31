import type { OrcaWorkerApi } from "orca/worker";
import type { SbxSandbox } from "../src/protocol";

const API = "https://public-api.docker.com";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default async function activate(orca: OrcaWorkerApi): Promise<void> {
  let accessToken: string | undefined;

  const api = async (method: string, path: string, body?: unknown): Promise<any> => {
    if (!accessToken) {
      orca.panels.post("sbx.dockerLoginRequired", { reason: "No token set" });
      throw new Error("No Docker token: provide one in the panel (memory only, never saved)");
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
      throw new Error("Docker session expired: provide a new token");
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

  orca.panels.handle("sbx.token", async ({ token }) => {
    const value = String(token ?? "").trim();
    if (!value) {
      throw new Error("Empty token");
    }
    accessToken = value;
    orca.panels.post("sbx.dockerLoggedIn", {});
    return { ok: true };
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
    const created = await api("POST", "/v0/sandboxes", {
      displayName: clean,
      kits: refs,
      timeoutSeconds: ttl,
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
