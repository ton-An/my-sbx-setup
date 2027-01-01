import { Client, SandboxApiError } from "@docker/sandbox-sdk";
import { setTimeout as sleep } from "node:timers/promises";
import type {
  CreateOptions,
  Operation,
  Sandbox,
  TokenSource,
} from "@docker/sandbox-sdk";
import { timeoutSignal } from "./async.js";
import { errorMessage } from "./errors.js";

export interface KitRef {
  readonly ref: string;
  readonly args?: Readonly<Record<string, string>>;
}

export type SbxSandbox = {
  readonly id: string;
  readonly displayName?: string;
  readonly status: string;
};

export type SbxCommand = readonly [string, ...string[]];

export interface SbxOperation<T> {
  readonly id: string;
  wait(signal?: AbortSignal): Promise<T>;
}

export interface CreateSbxSandboxInput {
  readonly name: string;
  readonly kitRefs: readonly KitRef[];
  readonly ttlSeconds?: number;
}

export interface SbxExecResult {
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
}

export class SbxClient {
  private readonly client: Client;

  constructor(tokenSource: TokenSource) {
    this.client = Client.cloud({ tokenSource });
  }

  async beginCreate(
    input: CreateSbxSandboxInput,
    signal?: AbortSignal,
  ): Promise<SbxOperation<SbxSandbox>> {
    const options: CreateOptions = {
      displayName: input.name,
      kits: input.kitRefs,
      timeoutSeconds: input.ttlSeconds ?? 3600,
      onTimeout: "stop",
    };
    try {
      const operation = await this.client.sandboxes.beginCreate({ ...options, signal });
      return this.operationView(operation, (sandbox) => this.sandboxResult(sandbox));
    } catch (cause) {
      throw await this.createFailure(cause, input, signal);
    }
  }

  async list(signal?: AbortSignal, displayName?: string): Promise<SbxSandbox[]> {
    const sandboxes: SbxSandbox[] = [];
    for await (const sandbox of this.client.sandboxes.list({ signal, displayName })) {
      sandboxes.push(this.sandboxSummary(sandbox));
    }
    return sandboxes;
  }

  async beginStart(id: string, signal?: AbortSignal): Promise<SbxOperation<SbxSandbox>> {
    const sandbox = await this.get(id, signal);
    const operation = await sandbox.beginStart({ signal });
    return this.operationView(operation, (sandbox) => this.sandboxResult(sandbox));
  }

  async beginStop(id: string, signal?: AbortSignal): Promise<SbxOperation<SbxSandbox>> {
    const sandbox = await this.get(id, signal);
    const operation = await sandbox.beginStop({ signal });
    return this.operationView(operation, (sandbox) => this.sandboxResult(sandbox));
  }

  async beginDelete(id: string, signal?: AbortSignal): Promise<SbxOperation<void>> {
    const operation = await this.client.sandboxes.beginDelete(id, { signal });
    return this.operationView(operation, () => undefined);
  }

  async exec({
    id,
    cmd,
    signal,
    user = "0",
    env,
  }: {
    readonly id: string;
    readonly cmd: SbxCommand;
    readonly signal?: AbortSignal;
    readonly user?: string;
    readonly env?: Record<string, string>;
  }): Promise<SbxExecResult> {
    const [file, ...args] = cmd;
    const sandbox = await this.get(id, signal);
    const execSignal = timeoutSignal(signal, 60000);
    const process = await sandbox.command(file, ...args).start({ user, env, signal: execSignal });
    let cursor = "0";
    let stdout = "";
    let stderr = "";
    const stdoutDecoder = new TextDecoder();
    const stderrDecoder = new TextDecoder();
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const output = await process.readOutput({ resumeFrom: cursor, signal: execSignal });
      stdout += stdoutDecoder.decode(output.stdout(), { stream: true });
      stderr += stderrDecoder.decode(output.stderr(), { stream: true });
      cursor = output.position;
      if (output.exited) {
        stdout += stdoutDecoder.decode();
        stderr += stderrDecoder.decode();
        return { exitCode: output.exited.exitCode, stdout, stderr };
      }
      await sleep(500, undefined, { signal: execSignal });
    }
    throw new Error("Sandbox command timed out");
  }

  private async createFailure(
    cause: unknown,
    input: CreateSbxSandboxInput,
    signal?: AbortSignal,
  ): Promise<Error> {
    const request = [
      `Create name: ${JSON.stringify(input.name)}`,
      `Create kits: ${JSON.stringify(input.kitRefs.map((kit) => kit.ref))}`,
      `Create TTL: ${input.ttlSeconds ?? 3600} seconds; on timeout: stop`,
    ].join("\n");
    const message = `${request}\n${errorMessage(cause)}`;
    if (!(cause instanceof SandboxApiError) || cause.statusCode !== 409) {
      return new Error(message, { cause });
    }
    try {
      const matches = (await this.list(signal, input.name)).filter(
        (sandbox) => sandbox.displayName === input.name,
      );
      const state = matches.length === 0
        ? "No existing sandbox has that exact name."
        : `Existing sandboxes with that exact name: ${matches.map(
          (sandbox) => `${sandbox.id} (${sandbox.status})`,
        ).join(", ")}`;
      return new Error(`${message}\n${state}`, { cause });
    } catch (readCause) {
      return new Error(`${message}\nState read failed: ${errorMessage(readCause)}`, { cause });
    }
  }

  private sandboxSummary(sandbox: Sandbox): SbxSandbox {
    const info = sandbox.info();
    return { id: info.id, displayName: info.displayName, status: info.status };
  }

  private sandboxResult(sandbox: Sandbox): SbxSandbox {
    sandbox.detach();
    return this.sandboxSummary(sandbox);
  }

  private operationView<T, R>(
    operation: Operation<T>,
    map: (value: T) => R,
  ): SbxOperation<R> {
    return {
      id: operation.resourceId,
      async wait(signal?: AbortSignal): Promise<R> {
        const value = await operation.wait({ signal });
        return map(value);
      },
    };
  }

  private get(id: string, signal?: AbortSignal): Promise<Sandbox> {
    return this.client.sandboxes.get(id, { signal });
  }
}
