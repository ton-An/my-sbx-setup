import { timeoutSignal } from "./async.js";
import { tokenExpiry, type OAuthTokenResponse } from "./oauth.js";
import { normalizeTag } from "./tags.js";

const TAILSCALE_API = "https://api.tailscale.com/api/v2";

export interface TailscaleCredentials {
  readonly tailnet: string;
  readonly clientId: string;
  readonly clientSecret: string;
  readonly tag: string;
}

interface CachedToken {
  readonly value: string;
  readonly expiresAt: Date;
}

export class TailscaleApi {
  private cached: CachedToken | undefined;

  async mintAuthKey({
    credentials,
    name,
    signal,
  }: {
    readonly credentials: TailscaleCredentials;
    readonly name: string;
    readonly signal: AbortSignal;
  }): Promise<string> {
    const data = await this.post<{ key: string }>({
      credentials,
      path: `/tailnet/${encodeURIComponent(credentials.tailnet || "-")}/keys`,
      body: {
        capabilities: {
          devices: {
            create: {
              reusable: false,
              ephemeral: true,
              preauthorized: true,
              tags: [normalizeTag(credentials.tag)],
            },
          },
        },
        expirySeconds: 3600,
        description: `sbx-orca ${name}`,
      },
      signal,
    });
    return data.key;
  }

  private async token(
    credentials: TailscaleCredentials,
    signal: AbortSignal,
  ): Promise<string> {
    if (this.cached && this.cached.expiresAt.getTime() > Date.now() + 60000) {
      return this.cached.value;
    }
    this.cached = await this.requestToken(credentials, signal);
    return this.cached.value;
  }

  private async post<T>({
    credentials,
    path,
    body,
    signal,
  }: {
    readonly credentials: TailscaleCredentials;
    readonly path: string;
    readonly body: unknown;
    readonly signal: AbortSignal;
  }): Promise<T> {
    const send = async (): Promise<Response> => fetch(`${TAILSCALE_API}${path}`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${await this.token(credentials, signal)}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
      signal: timeoutSignal(signal),
    });
    let response = await send();
    if (response.status === 401) {
      this.cached = undefined;
      response = await send();
    }
    if (!response.ok) {
      const detail = (await response.text()).trim().slice(0, 300);
      throw new Error(`Tailscale API request failed: HTTP ${response.status}${detail ? `: ${detail}` : ""}`);
    }
    return response.json() as Promise<T>;
  }

  private async requestToken(
    credentials: TailscaleCredentials,
    signal?: AbortSignal,
  ): Promise<CachedToken> {
    const response = await fetch(`${TAILSCALE_API}/oauth/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: credentials.clientId,
        client_secret: credentials.clientSecret,
      }),
      signal: timeoutSignal(signal),
    });
    if (!response.ok) {
      const detail = (await response.text()).trim().slice(0, 300);
      throw new Error(`Tailscale token exchange failed: HTTP ${response.status}${detail ? `: ${detail}` : ""}`);
    }
    const data = await response.json() as OAuthTokenResponse;
    return {
      value: data.access_token,
      expiresAt: tokenExpiry(data.access_token, data.expires_in),
    };
  }
}
