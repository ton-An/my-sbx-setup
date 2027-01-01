import { pollUntil } from "./async.js";
import type { SbxClient, SbxCommand } from "./client.js";
import { sanitizeHostname } from "./names.js";
import type { TailscaleApi, TailscaleCredentials } from "./tailscale-api.js";

const TAILSCALE_SOCKET = "/var/run/tailscale/tailscaled.sock";

export interface TailscaleEvents {
  onConnected(sandboxId: string): void;
}

interface TailscaleServiceOptions {
  readonly api: TailscaleApi;
  readonly credentials: () => Promise<TailscaleCredentials | undefined>;
  readonly events: TailscaleEvents;
}

interface TailscaleStatus {
  readonly BackendState: string;
}

interface SandboxTarget {
  readonly client: SbxClient;
  readonly id: string;
  readonly signal: AbortSignal;
}

interface NamedSandboxTarget extends SandboxTarget {
  readonly name: string;
}

interface JoinTarget extends NamedSandboxTarget {
  readonly credentials: TailscaleCredentials;
}

export class TailscaleService {
  constructor(private readonly options: TailscaleServiceOptions) {}

  async configure({
    client,
    id,
    name,
    signal,
  }: NamedSandboxTarget): Promise<void> {
    const installed = await client.exec({
      id,
      cmd: ["sh", "-c", "command -v tailscale >/dev/null 2>&1"],
      signal,
    });
    if (installed.exitCode !== 0) {
      return;
    }
    const status = await this.waitForStatus({ client, id, signal });
    if (status.BackendState === "Running") {
      this.options.events.onConnected(id);
      return;
    }
    const credentials = await this.options.credentials();
    if (!credentials) {
      throw new Error("Tailscale OAuth is not configured; save the OAuth client in Settings");
    }
    await this.join({ client, id, name, credentials, signal });
  }

  private async join({
    client,
    id,
    name,
    credentials,
    signal,
  }: JoinTarget): Promise<void> {
    const authKey = await this.options.api.mintAuthKey({ credentials, name, signal });
    const result = await client.exec({
      id,
      cmd: [...this.createUpArgs(name), `--auth-key=${authKey}`],
      signal,
    });
    if (result.exitCode !== 0) {
      const detail = `${result.stderr}${result.stdout}`.replaceAll(authKey, "<redacted>").trim();
      throw new Error(`Tailscale automatic login failed (exit ${result.exitCode})${detail ? `: ${detail}` : ""}`);
    }
    this.options.events.onConnected(id);
  }

  private createUpArgs(name: string): SbxCommand {
    return [
      "tailscale",
      `--socket=${TAILSCALE_SOCKET}`,
      "up",
      `--hostname=${sanitizeHostname(name)}`,
      "--accept-dns=false",
      "--netfilter-mode=off",
    ];
  }

  private waitForStatus({ client, id, signal }: SandboxTarget): Promise<TailscaleStatus> {
    return pollUntil({
      attempts: 60,
      intervalMs: 5000,
      signal,
      timeoutMessage: "Tailscale did not become ready in the sandbox",
      read: async () => {
        const result = await client.exec({
          id,
          cmd: ["tailscale", `--socket=${TAILSCALE_SOCKET}`, "status", "--json"],
          signal,
        });
        if (result.exitCode !== 0) {
          return undefined;
        }
        const status = JSON.parse(result.stdout) as TailscaleStatus;
        return status.BackendState === "NeedsLogin" || status.BackendState === "Running"
          ? status
          : undefined;
      },
    });
  }
}
