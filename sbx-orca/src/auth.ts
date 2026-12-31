import type { Token, TokenSource } from "@docker/sandbox-sdk";
import { timeoutSignal } from "./async.js";

const DOCKER_TOKEN_URL = "https://hub.docker.com/v2/auth/token";

export interface DockerCredentials {
  username: string;
  pat: string;
}

export interface OAuthTokenResponse {
  access_token: string;
  expires_in: number;
}

interface JwtClaims {
  exp: number;
}

export class DockerAuthError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "DockerAuthError";
  }
}

export function tokenExpiry(token: string, expiresIn: number): Date {
  const payload = token.split(".")[1];
  if (!payload) {
    return new Date(Date.now() + expiresIn * 1000);
  }
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as JwtClaims;
  return new Date(claims.exp * 1000);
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
  const data = await response.json() as OAuthTokenResponse;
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
