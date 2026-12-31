export interface TailscaleKeyMaterial {
  id: string;
  key: string;
}

export interface TailscaleKeysOptions {
  clientId: string;
  clientSecret: string;
  tailnet: string;
  fetchImpl?: typeof fetch;
}

interface OAuthTokenResponse {
  access_token: string;
}

interface CreateKeyResponse {
  id: string;
  key: string;
}

export class TailscaleKeys {
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly options: TailscaleKeysOptions) {
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async mintEphemeralKey(tag = "tag:sandbox"): Promise<TailscaleKeyMaterial> {
    const token = await this.accessToken();
    const tailnet = encodeURIComponent(this.options.tailnet);
    const response = await this.fetchImpl(`https://api.tailscale.com/api/v2/tailnet/${tailnet}/keys`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        capabilities: {
          devices: {
            create: {
              reusable: false,
              ephemeral: true,
              preauthorized: true,
              tags: [tag],
            },
          },
        },
      }),
    });
    if (!response.ok) {
      throw new Error(`tailscale key mint failed: HTTP ${response.status} ${await response.text()}`);
    }
    const body = (await response.json()) as CreateKeyResponse;
    return { id: body.id, key: body.key };
  }

  private async accessToken(): Promise<string> {
    const basic = Buffer.from(`${this.options.clientId}:${this.options.clientSecret}`).toString("base64");
    const response = await this.fetchImpl("https://api.tailscale.com/api/v2/oauth/token", {
      method: "POST",
      headers: {
        authorization: `Basic ${basic}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });
    if (!response.ok) {
      throw new Error(`tailscale oauth token failed: HTTP ${response.status} ${await response.text()}`);
    }
    const body = (await response.json()) as OAuthTokenResponse;
    return body.access_token;
  }
}
