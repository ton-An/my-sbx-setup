import type {
  CreateSbxSandboxInput,
  SbxClient,
  SbxSandbox,
} from "./client.js";
import { errorMessage } from "./errors.js";
import { mintPairingLink } from "./pairing.js";
import type { TailscaleService } from "./tailscale.js";

export type SandboxOperationKind = "create" | "start" | "stop" | "remove";

export interface SandboxOperationEvent {
  readonly sandboxId: string;
  readonly kind: SandboxOperationKind;
  readonly phase: "waiting" | "tailscale" | "done" | "error";
  readonly message?: string;
}

export interface SandboxControllerEvents {
  onUpdated(sandboxes: SbxSandbox[]): Promise<void>;
  onError(sandboxId: string, cause: unknown): void;
  onOperation(event: SandboxOperationEvent): void;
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
    this.emit({ sandboxId: id, kind: "create", phase: "waiting", message: `Creating ${name}…` });
    this.inBackground(id, "create", async (backgroundSignal) => {
      await operation.wait(backgroundSignal);
      this.emit({
        sandboxId: id,
        kind: "create",
        phase: "tailscale",
        message: `Configuring Tailscale on ${name}…`,
      });
      await this.options.tailscale.configure({
        client: this.options.docker,
        id,
        name,
        signal: backgroundSignal,
      });
      await this.refresh(backgroundSignal);
      this.emit({ sandboxId: id, kind: "create", phase: "done" });
    });
    await this.refresh(signal);
  }

  async start(id: string, signal?: AbortSignal): Promise<void> {
    const operation = await this.options.docker.beginStart(id, signal);
    this.emit({ sandboxId: id, kind: "start", phase: "waiting", message: "Starting…" });
    this.inBackground(id, "start", async (backgroundSignal) => {
      const sandbox = await operation.wait(backgroundSignal);
      this.emit({ sandboxId: id, kind: "start", phase: "tailscale", message: "Configuring Tailscale…" });
      await this.options.tailscale.configure({
        client: this.options.docker,
        id,
        name: sandbox.displayName ?? id,
        signal: backgroundSignal,
      });
      await this.refresh(backgroundSignal);
      this.emit({ sandboxId: id, kind: "start", phase: "done" });
    });
    await this.refresh(signal);
  }

  async stop(id: string, signal?: AbortSignal): Promise<void> {
    const operation = await this.options.docker.beginStop(id, signal);
    this.emit({ sandboxId: id, kind: "stop", phase: "waiting", message: "Stopping…" });
    this.inBackground(id, "stop", async (backgroundSignal) => {
      await operation.wait(backgroundSignal);
      await this.refresh(backgroundSignal);
      this.emit({ sandboxId: id, kind: "stop", phase: "done" });
    });
    await this.refresh(signal);
  }

  async remove(id: string, signal?: AbortSignal): Promise<void> {
    const operation = await this.options.docker.beginDelete(id, signal);
    this.emit({ sandboxId: id, kind: "remove", phase: "waiting", message: "Deleting…" });
    this.inBackground(id, "remove", async (backgroundSignal) => {
      await operation.wait(backgroundSignal);
      await this.refresh(backgroundSignal);
      this.emit({ sandboxId: id, kind: "remove", phase: "done" });
    });
    await this.refresh(signal);
  }

  async pair(id: string, signal?: AbortSignal): Promise<string> {
    return mintPairingLink(this.options.docker, id, signal);
  }

  private emit(event: SandboxOperationEvent): void {
    this.options.events.onOperation(event);
  }

  private inBackground(
    sandboxId: string,
    kind: SandboxOperationKind,
    work: (signal: AbortSignal) => Promise<void>,
  ): void {
    void work(AbortSignal.timeout(10 * 60 * 1000)).catch((cause: unknown) => {
      this.emit({ sandboxId, kind, phase: "error", message: errorMessage(cause) });
      this.options.events.onError(sandboxId, cause);
    });
  }
}
