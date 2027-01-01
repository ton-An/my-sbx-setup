import type {
  CreateSbxSandboxInput,
  SbxClient,
  SbxOperation,
  SbxSandbox,
} from "./client.js";
import type { TailscaleService } from "./tailscale.js";

export interface SandboxControllerEvents {
  onUpdated(sandboxes: SbxSandbox[]): Promise<void>;
  onError(sandboxId: string, cause: unknown): void;
}

interface SandboxControllerOptions {
  readonly docker: SbxClient;
  readonly tailscale: TailscaleService;
  readonly events: SandboxControllerEvents;
}

export class SandboxController {
  constructor(private readonly options: SandboxControllerOptions) {}

  async refresh(signal?: AbortSignal): Promise<void> {
    const sandboxes = await this.options.docker.list(signal);
    await this.options.events.onUpdated(sandboxes);
  }

  async create(input: CreateSbxSandboxInput, signal?: AbortSignal): Promise<void> {
    const name = input.name.trim();
    const operation = await this.options.docker.beginCreate({
      ...input,
      name,
      kitRefs: input.kitRefs.map((kit) => ({ ...kit, ref: kit.ref.trim() })),
    }, signal);
    const id = operation.id;
    this.inBackground(id, async (backgroundSignal) => {
      await operation.wait(backgroundSignal);
      await this.options.tailscale.configure({
        client: this.options.docker,
        id,
        name,
        signal: backgroundSignal,
      });
      await this.refresh(backgroundSignal);
    });
    await this.refresh(signal);
  }

  async start(id: string, signal?: AbortSignal): Promise<void> {
    const operation = await this.options.docker.beginStart(id, signal);
    this.inBackground(id, async (backgroundSignal) => {
      const sandbox = await operation.wait(backgroundSignal);
      await this.options.tailscale.configure({
        client: this.options.docker,
        id,
        name: sandbox.displayName ?? id,
        signal: backgroundSignal,
      });
      await this.refresh(backgroundSignal);
    });
    await this.refresh(signal);
  }

  async stop(id: string, signal?: AbortSignal): Promise<void> {
    const operation = await this.options.docker.beginStop(id, signal);
    this.refreshAfter(id, operation);
    await this.refresh(signal);
  }

  async remove(id: string, signal?: AbortSignal): Promise<void> {
    const operation = await this.options.docker.beginDelete(id, signal);
    this.refreshAfter(id, operation);
    await this.refresh(signal);
  }

  private refreshAfter(id: string, operation: SbxOperation<unknown>): void {
    this.inBackground(id, async (signal) => {
      await operation.wait(signal);
      await this.refresh(signal);
    });
  }

  private inBackground(
    sandboxId: string,
    work: (signal: AbortSignal) => Promise<void>,
  ): void {
    void work(AbortSignal.timeout(10 * 60 * 1000)).catch((cause: unknown) => {
      this.options.events.onError(sandboxId, cause);
    });
  }
}
