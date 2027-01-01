import type { Token, TokenSource } from "@docker/sandbox-sdk";
import { timeoutSignal } from "./async.js";
import { SandboxAuthError } from "./errors.js";
import { tokenExpiry, type OAuthTokenResponse } from "./oauth.js";

const DOCKER_TOKEN_URL = "https://hub.docker.com/v2/auth/token";

export interface DockerCredentials {
  readonly username: string;
  readonly pat: string;
}

export async function exchangeDockerToken(
  credentials: DockerCredentials,
  signal?: AbortSignal,
): Promise<Token> {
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
      throw new SandboxAuthError(reason);
    }
    try {
      return await exchangeDockerToken(credentials, signal);
    } catch (cause) {
      signal?.throwIfAborted();
      const reason = "Docker PAT login failed; update the saved login";
      this.onLoginRequired(reason);
      throw new SandboxAuthError(reason, { cause });
    }
  }
}
