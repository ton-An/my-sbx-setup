import { Client } from "@docker/sandbox-sdk";
import { setTimeout as sleep } from "node:timers/promises";
import type {
  CreateOptions,
  KitComposition,
  Operation,
  Sandbox,
  TokenSource,
} from "@docker/sandbox-sdk";
import { timeoutSignal } from "./async.js";
import type { KitRef } from "./kits.js";

export type SbxSandbox = {
  id: string;
  displayName?: string;
  status: string;
};

export interface SbxOperation<T> {
  readonly id: string;
  wait(signal?: AbortSignal): Promise<T>;
}

export interface CreateSbxSandboxInput {
  name: string;
  kitRefs: readonly KitRef[];
  ttlSeconds?: number;
}

export interface SbxExecResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

function sandboxSummary(sandbox: Sandbox): SbxSandbox {
  const info = sandbox.info();
  return { id: info.id, displayName: info.displayName, status: info.status };
}

function sandboxResult(sandbox: Sandbox): SbxSandbox {
  sandbox.detach();
  return sandboxSummary(sandbox);
}

function operationView<T, R>(
  operation: Operation<T>,
  map: (value: T) => R,
): SbxOperation<R> {
  return {
    id: operation.resourceId,
    async wait(signal?: AbortSignal): Promise<R> {
      return map(await operation.wait({ signal }));
    },
  };
}

export class SbxClient {
  private readonly client: Client;

  constructor(tokenSource: TokenSource) {
    this.client = Client.cloud({ tokenSource });
  }

  preview(kitRefs: readonly KitRef[], signal?: AbortSignal): Promise<KitComposition> {
    return this.client.kits.resolve({ kits: kitRefs }, { signal });
  }

  async beginCreate(
    input: CreateSbxSandboxInput,
    signal?: AbortSignal,
  ): Promise<SbxOperation<SbxSandbox>> {
    const name = input.name.trim();
    const ttlSeconds = input.ttlSeconds ?? 3600;
    const kits = input.kitRefs.map((kit) => ({
      ref: kit.ref.trim(),
      ...(kit.args ? { args: kit.args } : {}),
    }));
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(name)) {
      throw new Error("Name must be 1-64 characters: letters, digits, _ or -");
    }
    if (kits.length === 0 || kits.some((kit) => !kit.ref)) {
      throw new Error("Add at least one valid kit reference, base workload first");
    }
    if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
      throw new Error("TTL must be a positive integer in seconds");
    }
    const options: CreateOptions = {
      displayName: name,
      kits,
      timeoutSeconds: ttlSeconds,
      onTimeout: "stop",
    };
    const operation = await this.client.sandboxes.beginCreate({ ...options, signal });
    return operationView(operation, sandboxResult);
  }

  async list(signal?: AbortSignal): Promise<SbxSandbox[]> {
    const sandboxes: SbxSandbox[] = [];
    for await (const sandbox of this.client.sandboxes.list({ signal })) {
      sandboxes.push(sandboxSummary(sandbox));
    }
    return sandboxes;
  }

  async beginStart(id: string, signal?: AbortSignal): Promise<SbxOperation<SbxSandbox>> {
    const sandbox = await this.get(id, signal);
    const operation = await sandbox.beginStart({ signal });
    return operationView(operation, sandboxResult);
  }

  async beginStop(id: string, signal?: AbortSignal): Promise<SbxOperation<SbxSandbox>> {
    const sandbox = await this.get(id, signal);
    const operation = await sandbox.beginStop({ signal });
    return operationView(operation, sandboxResult);
  }

  async beginDelete(id: string, signal?: AbortSignal): Promise<SbxOperation<void>> {
    const clean = id.trim();
    if (!clean) {
      throw new Error("A sandbox ID is required");
    }
    const operation = await this.client.sandboxes.beginDelete(clean, { signal });
    return operationView(operation, () => undefined);
  }

  async exec(
    id: string,
    cmd: readonly string[],
    signal?: AbortSignal,
  ): Promise<SbxExecResult> {
    const [file, ...args] = cmd;
    if (!file) {
      throw new Error("A sandbox command is required");
    }
    const sandbox = await this.get(id, signal);
    const execSignal = timeoutSignal(signal, 60000);
    const process = await sandbox.command(file, ...args).start({ user: "0", signal: execSignal });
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

  private get(id: string, signal?: AbortSignal): Promise<Sandbox> {
    const clean = id.trim();
    if (!clean) {
      throw new Error("A sandbox ID is required");
    }
    return this.client.sandboxes.get(clean, { signal });
  }
}
