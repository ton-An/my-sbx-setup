import { setTimeout as sleep } from "node:timers/promises";
import { SandboxAuthError } from "./errors.js";

export function timeoutSignal(
  signal: AbortSignal | undefined,
  timeoutMs = 30000,
): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

export async function pollUntil<T>({
  read,
  attempts,
  intervalMs,
  signal,
  timeoutMessage,
}: {
  readonly read: () => Promise<T | undefined>;
  readonly attempts: number;
  readonly intervalMs: number;
  readonly signal: AbortSignal;
  readonly timeoutMessage: string;
}): Promise<T> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const result = await read();
      if (result !== undefined) {
        return result;
      }
    } catch (cause) {
      signal.throwIfAborted();
      if (cause instanceof SandboxAuthError) {
        throw cause;
      }
    }
    await sleep(intervalMs, undefined, { signal });
  }
  throw new Error(timeoutMessage);
}
