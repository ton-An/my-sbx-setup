import { SandboxApiError } from "@docker/sandbox-sdk";

export class SandboxAuthError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "SandboxAuthError";
  }
}

export function errorMessage(cause: unknown): string {
  if (!(cause instanceof SandboxApiError)) {
    return String(cause);
  }
  const info = cause.info ? `\n${cause.info}` : "";
  const details = cause.details ? `\n${JSON.stringify(cause.details)}` : "";
  return `${cause.message}${info}${details}`;
}
