import type { KitComposition } from "@docker/sandbox-sdk";
import { setTimeout as sleep } from "node:timers/promises";
import { timeoutSignal } from "./async.js";
import { DockerAuthError, tokenExpiry } from "./auth.js";
import type { SbxClient } from "./client.js";
import type { KitRef } from "./kits.js";
import { sanitizeHostname } from "./names.js";

const TAILSCALE_API = "https://api.tailscale.com/api/v2";
const TAILSCALE_SOCKET = "/var/run/tailscale/tailscaled.sock";

export interface TailscaleCredentials {
  tailnet: string;
  clientId: string;
  clientSecret: string;
}

export interface TailscaleEvents {
  onLogin(url: string, sandboxId: string): void;
  onConnected(sandboxId: string): void;
}

interface CachedToken {
  value: string;
  expiresAt: Date;
}

interface TailscaleServiceOptions {
  credentials: () => Promise<TailscaleCredentials | undefined>;
  events: TailscaleEvents;
}

async function jsonObject(response: Response): Promise<Record<string, unknown>> {
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Tailscale returned an invalid response");
  }
  return data as Record<string, unknown>;
}

async function requestTailscaleToken(
  credentials: TailscaleCredentials,
  signal?: AbortSignal,
): Promise<CachedToken> {
  signal?.throwIfAborted();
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
    throw new Error(`Tailscale token exchange failed: HTTP ${response.status}`);
  }
  const data = await jsonObject(response);
  if (typeof data.access_token !== "string" || !data.access_token) {
    throw new Error("Tailscale token exchange returned no access token");
  }
  return {
    value: data.access_token,
    expiresAt: tokenExpiry(data.access_token, data.expires_in),
  };
}

export async function validateTailscaleCredentials(
  credentials: TailscaleCredentials,
  signal?: AbortSignal,
): Promise<void> {
  await requestTailscaleToken(credentials, signal);
}

function usesTailscale(
  composition: KitComposition,
  kitRefs: readonly KitRef[],
): boolean {
  const resolved = JSON.stringify(composition);
  return resolved.includes("tailscaled")
    || resolved.includes("/tailscale:")
    || kitRefs.some((kit) => kit.ref.includes("/tailscale:"));
}

export class TailscaleService {
  private cached: CachedToken | undefined;

  constructor(private readonly options: TailscaleServiceOptions) {}

  async configure(
    client: SbxClient,
    id: string,
    name: string,
    composition: KitComposition,
    kitRefs: readonly KitRef[],
    signal: AbortSignal,
  ): Promise<void> {
    if (!usesTailscale(composition, kitRefs)) {
      return;
    }
    const credentials = await this.options.credentials();
    await this.waitForTailscale(client, id, signal);
    const hostname = sanitizeHostname(name);
    const upArgs = [
      "tailscale",
      `--socket=${TAILSCALE_SOCKET}`,
      "up",
      `--hostname=${hostname}`,
      "--accept-dns=false",
      "--netfilter-mode=off",
    ];
    if (credentials) {
      const authKey = await this.mintAuthKey(credentials, name, signal);
      const result = await client.exec(id, [...upArgs, `--auth-key=${authKey}`], signal);
      if (result.exitCode !== 0) {
        throw new Error("Tailscale automatic login failed");
      }
      this.options.events.onConnected(id);
      return;
    }
    const script = `nohup tailscale --socket=${TAILSCALE_SOCKET} up --hostname=${hostname} --accept-dns=false --netfilter-mode=off >/tmp/tailscale.log 2>&1 </dev/null &`;
    const result = await client.exec(id, ["sh", "-c", script], signal);
    if (result.exitCode !== 0) {
      throw new Error("Tailscale login could not be started");
    }
    await this.watchLogin(client, id, signal);
  }

  private async token(
    credentials: TailscaleCredentials,
    signal: AbortSignal,
  ): Promise<string> {
    if (this.cached && this.cached.expiresAt.getTime() > Date.now() + 60000) {
      return this.cached.value;
    }
    this.cached = await requestTailscaleToken(credentials, signal);
    return this.cached.value;
  }

  private async api(
    credentials: TailscaleCredentials,
    path: string,
    body: unknown,
    signal: AbortSignal,
  ): Promise<Record<string, unknown>> {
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
      throw new Error(`Tailscale API request failed: HTTP ${response.status}`);
    }
    return jsonObject(response);
  }

  private async mintAuthKey(
    credentials: TailscaleCredentials,
    name: string,
    signal: AbortSignal,
  ): Promise<string> {
    const data = await this.api(
      credentials,
      `/tailnet/${encodeURIComponent(credentials.tailnet || "-")}/keys`,
      {
        capabilities: {
          devices: {
            create: {
              reusable: false,
              ephemeral: true,
              preauthorized: true,
              tags: ["tag:sandbox"],
            },
          },
        },
        expirySeconds: 3600,
        description: `sbx-orca ${name}`,
      },
      signal,
    );
    if (typeof data.key !== "string" || !data.key) {
      throw new Error("Tailscale returned no auth key");
    }
    return data.key;
  }

  private async waitForTailscale(
    client: SbxClient,
    id: string,
    signal: AbortSignal,
  ): Promise<void> {
    for (let attempt = 0; attempt < 60; attempt += 1) {
      try {
        const result = await client.exec(id, [
          "tailscale",
          `--socket=${TAILSCALE_SOCKET}`,
          "status",
          "--json",
        ], signal);
        if (result.exitCode === 0) {
          return;
        }
      } catch (cause) {
        signal.throwIfAborted();
        if (cause instanceof DockerAuthError) {
          throw cause;
        }
      }
      await sleep(5000, undefined, { signal });
    }
    throw new Error("Tailscale did not become ready in the sandbox");
  }

  private async watchLogin(
    client: SbxClient,
    id: string,
    signal: AbortSignal,
  ): Promise<void> {
    for (let attempt = 0; attempt < 36; attempt += 1) {
      try {
        const result = await client.exec(id, ["sh", "-c", "cat /tmp/tailscale.log 2>/dev/null"], signal);
        const match = result.stdout.match(/https:\/\/login\.tailscale\.com\/\S+/);
        if (match) {
          this.options.events.onLogin(match[0], id);
          return;
        }
      } catch (cause) {
        signal.throwIfAborted();
        if (cause instanceof DockerAuthError) {
          throw cause;
        }
      }
      await sleep(5000, undefined, { signal });
    }
    throw new Error("Tailscale login link did not appear");
  }
}
