import type { OrcaWorkerApi } from "orca/worker";
import {
  DockerAuthError,
  DockerPatTokenSource,
  exchangeDockerToken,
} from "../../../src/auth.js";
import { SbxClient } from "../../../src/client.js";
import type { KitRef } from "../../../src/kits.js";
import {
  TailscaleService,
  validateTailscaleCredentials,
} from "../../../src/tailscale.js";
import type { SbxAuthStatus } from "../src/protocol.js";

const AUTH_CONFIG_KEY = "authConfig";
const DOCKER_PAT_KEY = "dockerPat";
const TAILSCALE_SECRET_KEY = "tailscaleClientSecret";
const OPERATION_TIMEOUT_MS = 10 * 60 * 1000;

type AuthConfig = {
  dockerUsername: string;
  tailnet: string;
  tailscaleClientId: string;
};

export default async function activate(orca: OrcaWorkerApi): Promise<void> {
  let docker: SbxClient | undefined;
  let tailscale: TailscaleService | undefined;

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

  const readDockerCredentials = async () => {
    const config = await readAuthConfig();
    const pat = await orca.secrets.get(DOCKER_PAT_KEY);
    return config.dockerUsername && pat
      ? { username: config.dockerUsername, pat }
      : undefined;
  };

  const readTailscaleCredentials = async () => {
    const config = await readAuthConfig();
    const clientSecret = await orca.secrets.get(TAILSCALE_SECRET_KEY);
    return config.tailscaleClientId && clientSecret
      ? {
          tailnet: config.tailnet,
          clientId: config.tailscaleClientId,
          clientSecret,
        }
      : undefined;
  };

  const getDocker = (): SbxClient => {
    docker ??= new SbxClient(new DockerPatTokenSource(
      readDockerCredentials,
      (reason) => orca.panels.post("sbx.dockerLoginRequired", { reason }),
    ));
    return docker;
  };

  const getTailscale = (): TailscaleService => {
    tailscale ??= new TailscaleService({
      credentials: readTailscaleCredentials,
      events: {
        onLogin: (url, sandboxId) => orca.panels.post("sbx.tailscaleLogin", { url, sandboxId }),
        onConnected: (sandboxId) => orca.panels.post("sbx.tailscaleConnected", { sandboxId }),
      },
    });
    return tailscale;
  };

  const resetClients = (): void => {
    docker = undefined;
    tailscale = undefined;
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

  const refresh = async (signal?: AbortSignal): Promise<void> => {
    const sandboxes = await getDocker().list(signal);
    await orca.storage.set("sandboxes", sandboxes);
    orca.panels.post("sbx.updated", { sandboxes });
  };

  const reportError = (cause: unknown, sandboxId: string): void => {
    if (cause instanceof DockerAuthError) {
      return;
    }
    orca.panels.post("sbx.operationError", {
      sandboxId,
      message: cause instanceof Error ? cause.message : String(cause),
    });
  };

  const inBackground = (
    sandboxId: string,
    work: (signal: AbortSignal) => Promise<void>,
  ): void => {
    void work(AbortSignal.timeout(OPERATION_TIMEOUT_MS)).catch((cause: unknown) => {
      reportError(cause, sandboxId);
    });
  };

  orca.panels.handle("sbx.auth.status", async () => authStatus());

  orca.panels.handle("sbx.auth.configure", async ({
    dockerUsername,
    dockerPat,
    tailnet,
    tailscaleClientId,
    tailscaleClientSecret,
  }, { signal }) => {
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
    try {
      await exchangeDockerToken({ username: config.dockerUsername, pat }, signal);
    } catch (cause) {
      signal.throwIfAborted();
      throw new Error("Docker PAT login failed; check the username, PAT, and its scopes", { cause });
    }
    try {
      await validateTailscaleCredentials({
        tailnet: config.tailnet,
        clientId: config.tailscaleClientId,
        clientSecret,
      }, signal);
    } catch (cause) {
      signal.throwIfAborted();
      throw new Error("Tailscale OAuth login failed; check the client ID and secret", { cause });
    }
    await orca.secrets.set(DOCKER_PAT_KEY, pat);
    await orca.secrets.set(TAILSCALE_SECRET_KEY, clientSecret);
    await orca.storage.set(AUTH_CONFIG_KEY, config);
    resetClients();
    return authStatus();
  });

  orca.panels.handle("sbx.auth.clear", async () => {
    await Promise.all([
      orca.secrets.delete(DOCKER_PAT_KEY),
      orca.secrets.delete(TAILSCALE_SECRET_KEY),
      orca.storage.delete(AUTH_CONFIG_KEY),
    ]);
    resetClients();
    return authStatus();
  });

  orca.panels.handle("sbx.refresh", async (_input, { signal }) => {
    await refresh(signal);
    return { ok: true };
  });

  orca.panels.handle("sbx.create", async ({ name, kitRefs, ttlSeconds }, { signal }) => {
    const clean = String(name ?? "").trim();
    const kits: KitRef[] = (Array.isArray(kitRefs) ? kitRefs : [])
      .map((ref) => ({ ref: String(ref).trim() }))
      .filter((kit) => kit.ref.length > 0);
    const client = getDocker();
    const composition = await client.preview(kits, signal);
    const operation = await client.beginCreate({
      name: clean,
      kitRefs: kits,
      ttlSeconds: Number(ttlSeconds ?? 3600),
    }, signal);
    const id = operation.id;
    inBackground(id, async (backgroundSignal) => {
      await operation.wait(backgroundSignal);
      await getTailscale().configure(
        client,
        id,
        clean,
        composition,
        kits,
        backgroundSignal,
      );
      await refresh(backgroundSignal);
    });
    await refresh(signal);
    return { ok: true };
  });

  orca.panels.handle("sbx.start", async ({ id }, { signal }) => {
    const sandboxId = String(id ?? "");
    const operation = await getDocker().beginStart(sandboxId, signal);
    inBackground(sandboxId, async (backgroundSignal) => {
      await operation.wait(backgroundSignal);
      await refresh(backgroundSignal);
    });
    await refresh(signal);
    return { ok: true };
  });

  orca.panels.handle("sbx.stop", async ({ id }, { signal }) => {
    const sandboxId = String(id ?? "");
    const operation = await getDocker().beginStop(sandboxId, signal);
    inBackground(sandboxId, async (backgroundSignal) => {
      await operation.wait(backgroundSignal);
      await refresh(backgroundSignal);
    });
    await refresh(signal);
    return { ok: true };
  });

  orca.panels.handle("sbx.remove", async ({ id }, { signal }) => {
    const sandboxId = String(id ?? "");
    const operation = await getDocker().beginDelete(sandboxId, signal);
    inBackground(sandboxId, async (backgroundSignal) => {
      await operation.wait(backgroundSignal);
      await refresh(backgroundSignal);
    });
    await refresh(signal);
    return { ok: true };
  });
}
