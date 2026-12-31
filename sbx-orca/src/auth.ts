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

function jwtExpiry(token: string): Date | undefined {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return undefined;
  }
  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(parts[1] ?? "", "base64url").toString("utf8"));
  } catch {
    throw new Error("Authentication returned a malformed JWT");
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Authentication returned a malformed JWT");
  }
  const exp = (payload as Record<string, unknown>).exp;
  if (exp === undefined) {
    return undefined;
  }
  if (typeof exp !== "number" || !Number.isFinite(exp)) {
    throw new Error("Authentication returned an invalid JWT expiry");
  }
  const expiry = new Date(exp * 1000);
  if (!Number.isFinite(expiry.getTime()) || expiry.getTime() <= Date.now()) {
    throw new Error("Authentication returned an expired token");
  }
  return expiry;
}

export function tokenExpiry(token: string, expiresIn?: unknown): Date {
  const expiry = jwtExpiry(token);
  if (expiry) {
    return expiry;
  }
  const seconds = Number(expiresIn);
  if (Number.isFinite(seconds) && seconds > 0) {
    const fallback = new Date(Date.now() + seconds * 1000);
    if (Number.isFinite(fallback.getTime())) {
      return fallback;
    }
  }
  throw new Error("Authentication response did not include a valid token expiry");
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
  return {
    value: data.access_token,
    expiry: tokenExpiry(data.access_token, data.expires_in),
  };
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
