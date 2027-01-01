import { SandboxApiError } from "@docker/sandbox-sdk";

export class SandboxAuthError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "SandboxAuthError";
  }
}

export function errorMessage(cause: unknown): string {
  if (!(cause instanceof SandboxApiError)) {
    return cause instanceof Error ? cause.message : String(cause);
  }
  const idempotencyKey = cause.idempotencyKey
    ? `\nIdempotency-Key: ${cause.idempotencyKey}`
    : "";
  const info = cause.info ? `\n${cause.info}` : "";
  const details = cause.details ? `\n${JSON.stringify(cause.details)}` : "";
  return `${cause.message}${idempotencyKey}${info}${details}`;
}
