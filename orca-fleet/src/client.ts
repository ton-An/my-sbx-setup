import { Client, Size } from "@docker/sandbox-sdk";
import type { CreateOptions, KitComposition, Sandbox, SandboxSpec } from "@docker/sandbox-sdk";
import type { FleetConfig } from "./config.js";
import type { KitRef } from "./kits.js";

export type FleetSize = "micro" | "small" | "medium";

export interface CreateFleetSandboxInput {
  name: string;
  kitRefs: KitRef[];
  environment?: Record<string, string>;
  ttlSeconds?: number;
  size?: FleetSize;
}

export class FleetClient {
  private readonly client: Client;

  constructor(config: FleetConfig) {
    this.client = Client.cloud({ username: config.dockerUsername, pat: config.dockerPat });
  }

  features() {
    return this.client.features.get();
  }

  preview(spec: SandboxSpec): Promise<KitComposition> {
    return this.client.kits.resolve(spec);
  }

  create(input: CreateFleetSandboxInput): Promise<Sandbox> {
    const options: CreateOptions = {
      displayName: input.name,
      kits: input.kitRefs,
      environment: input.environment,
      timeoutSeconds: input.ttlSeconds,
      onTimeout: "stop",
      size: input.size ? Size[input.size] : Size.small,
    };
    return this.client.sandboxes.create(options);
  }

  list() {
    return this.client.sandboxes.list();
  }

  getByName(name: string): Promise<Sandbox> {
    return this.client.sandboxes.getByDisplayName(name);
  }

  async remove(id: string): Promise<void> {
    await this.client.sandboxes.delete(id);
  }
}
