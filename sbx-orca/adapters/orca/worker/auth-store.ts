import type { OrcaWorkerApi } from "orca/worker";
import {
  exchangeDockerToken,
  type DockerCredentials,
} from "../../../src/auth.js";
import { normalizeTag } from "../../../src/tags.js";
import type { TailscaleCredentials } from "../../../src/tailscale-api.js";
import type { SbxAuthInput, SbxAuthStatus } from "../src/protocol.js";

const AUTH_CONFIG_KEY = "authConfig";
const DOCKER_PAT_KEY = "dockerPat";
const TAILSCALE_SECRET_KEY = "tailscaleClientSecret";

type AuthConfig = {
  readonly dockerUsername: string;
  readonly tailnet: string;
  readonly tailscaleClientId: string;
  readonly tailscaleTag: string;
};

export class OrcaAuthStore {
  constructor(private readonly orca: OrcaWorkerApi) {}

  async dockerCredentials(): Promise<DockerCredentials | undefined> {
    const config = await this.readConfig();
    const pat = await this.orca.secrets.get(DOCKER_PAT_KEY);
    return config.dockerUsername && pat
      ? { username: config.dockerUsername, pat }
      : undefined;
  }

  async tailscaleCredentials(): Promise<TailscaleCredentials | undefined> {
    const config = await this.readConfig();
    const clientSecret = await this.orca.secrets.get(TAILSCALE_SECRET_KEY);
    return config.tailscaleClientId && clientSecret
      ? {
          tailnet: config.tailnet,
          clientId: config.tailscaleClientId,
          clientSecret,
          tag: config.tailscaleTag,
        }
      : undefined;
  }

  async status(): Promise<SbxAuthStatus> {
    const config = await this.readConfig();
    const [dockerPat, tailscaleClientSecret, protection] = await Promise.all([
      this.orca.secrets.get(DOCKER_PAT_KEY),
      this.orca.secrets.get(TAILSCALE_SECRET_KEY),
      this.protection(),
    ]);
    return {
      ...config,
      dockerConfigured: Boolean(config.dockerUsername && dockerPat),
      tailscaleConfigured: Boolean(config.tailscaleClientId && tailscaleClientSecret),
      protection,
    };
  }

  async save(input: SbxAuthInput, signal: AbortSignal): Promise<SbxAuthStatus> {
    if (await this.protection() !== "os-keyring") {
      throw new Error("Orca's OS keyring is unavailable; unlock it before saving credentials");
    }
    const previous = await this.readConfig();
    const config: AuthConfig = {
      dockerUsername: input.dockerUsername.trim() || previous.dockerUsername,
      tailnet: this.normalizeTailnet(input.tailnet),
      tailscaleClientId: input.tailscaleClientId.trim() || previous.tailscaleClientId,
      tailscaleTag: normalizeTag(input.tailscaleTag),
    };
    const pat = input.dockerPat.trim() || await this.orca.secrets.get(DOCKER_PAT_KEY);
    const clientSecret = input.tailscaleClientSecret.trim()
      || await this.orca.secrets.get(TAILSCALE_SECRET_KEY);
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
    await this.orca.secrets.set(DOCKER_PAT_KEY, pat);
    await this.orca.secrets.set(TAILSCALE_SECRET_KEY, clientSecret);
    await this.orca.storage.set(AUTH_CONFIG_KEY, config);
    return this.status();
  }

  async clear(): Promise<SbxAuthStatus> {
    await Promise.all([
      this.orca.secrets.delete(DOCKER_PAT_KEY),
      this.orca.secrets.delete(TAILSCALE_SECRET_KEY),
      this.orca.storage.delete(AUTH_CONFIG_KEY),
    ]);
    return this.status();
  }

  private normalizeTailnet(value: string | undefined): string {
    return value?.trim() ?? "";
  }

  private async readConfig(): Promise<AuthConfig> {
    const record = await this.orca.storage.get(AUTH_CONFIG_KEY) as Partial<AuthConfig> | undefined;
    return {
      dockerUsername: record?.dockerUsername ?? "",
      tailnet: this.normalizeTailnet(record?.tailnet),
      tailscaleClientId: record?.tailscaleClientId ?? "",
      tailscaleTag: normalizeTag(record?.tailscaleTag),
    };
  }

  private async protection(): Promise<"os-keyring" | "unavailable"> {
    if (!this.orca.host.has("secrets.protection")) {
      return "unavailable";
    }
    try {
      return (await this.orca.host.call("secrets.protection")).status;
    } catch {
      return "unavailable";
    }
  }
}
