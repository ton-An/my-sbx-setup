import type { Token, TokenSource } from "@docker/sandbox-sdk";
import { timeoutSignal } from "./async.js";

const DOCKER_TOKEN_URL = "https://hub.docker.com/v2/auth/token";

export interface DockerCredentials {
  username: string;
  pat: string;
}

export class DockerAuthError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "DockerAuthError";
  }
}

export function tokenExpiry(value: unknown): Date {
  const seconds = Number(value);
  const lifetime = Number.isFinite(seconds) && seconds > 0 ? seconds : 3600;
  return new Date(Date.now() + lifetime * 1000);
}

async function jsonObject(response: Response): Promise<Record<string, unknown>> {
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Authentication returned an invalid response");
  }
  return data as Record<string, unknown>;
}

export async function exchangeDockerToken(
  credentials: DockerCredentials,
  signal?: AbortSignal,
): Promise<Token> {
  signal?.throwIfAborted();
  const response = await fetch(DOCKER_TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ identifier: credentials.username, secret: credentials.pat }),
    signal: timeoutSignal(signal),
  });
  if (!response.ok) {
    throw new Error(`Docker token exchange failed: HTTP ${response.status}`);
  }
  const data = await jsonObject(response);
  if (typeof data.access_token !== "string" || !data.access_token) {
    throw new Error("Docker token exchange returned no access token");
  }
  return { value: data.access_token, expiry: tokenExpiry(data.expires_in) };
}

export class DockerPatTokenSource implements TokenSource {
  constructor(
    private readonly credentials: () => Promise<DockerCredentials | undefined>,
    private readonly onLoginRequired: (reason: string) => void,
  ) {}

  async getToken(signal?: AbortSignal): Promise<Token> {
    const credentials = await this.credentials();
    if (!credentials) {
      const reason = "Configure the Docker username and PAT in the panel";
      this.onLoginRequired(reason);
      throw new DockerAuthError(reason);
    }
    try {
      return await exchangeDockerToken(credentials, signal);
    } catch (cause) {
      signal?.throwIfAborted();
      const reason = "Docker PAT login failed; update the saved login";
      this.onLoginRequired(reason);
      throw new DockerAuthError(reason, { cause });
    }
  }
}
