import {
  plugin,
  read,
  set,
  shell,
  type PluginRequestInput,
  type PluginRequests,
} from "orca";
import { parseKitRefs, parseTtlSeconds, panelState } from "./panel-state";

export async function runRequest<K extends keyof PluginRequests>(
  request: K,
  input: PluginRequestInput<K>,
): Promise<boolean> {
  set(panelState.busy, true);
  set(panelState.error, null);
  try {
    await plugin.request(request, input, { timeoutMs: 120000 });
    return true;
  } catch (cause) {
    set(panelState.error, String(cause));
    return false;
  } finally {
    set(panelState.busy, false);
  }
}

export async function openExternal(url: string): Promise<void> {
  try {
    const result = await shell.openExternal(url);
    if (!result.opened) {
      set(panelState.error, "The browser login was cancelled");
    }
  } catch {
    set(panelState.error, "The Tailscale login page could not be opened");
  }
}

export async function loadAuthStatus(): Promise<void> {
  try {
    const status = await plugin.request("sbx.auth.status", {});
    set(panelState.authStatus, status);
    set(panelState.dockerUsername, status.dockerUsername);
    set(panelState.tailnet, status.tailnet);
    set(panelState.tailscaleClientId, status.tailscaleClientId);
  } catch (cause) {
    set(panelState.error, String(cause));
  }
}

export async function saveAuth(): Promise<void> {
  if (await runRequest("sbx.auth.configure", {
    dockerUsername: read(panelState.dockerUsername),
    dockerPat: read(panelState.dockerPat),
    tailnet: read(panelState.tailnet),
    tailscaleClientId: read(panelState.tailscaleClientId),
    tailscaleClientSecret: read(panelState.tailscaleClientSecret),
  })) {
    set(panelState.dockerPat, "");
    set(panelState.tailscaleClientSecret, "");
    await loadAuthStatus();
    await runRequest("sbx.refresh", {});
  }
}

export async function clearAuth(): Promise<void> {
  set(panelState.confirmClear, false);
  if (await runRequest("sbx.auth.clear", {})) {
    set(panelState.dockerPat, "");
    set(panelState.tailscaleClientSecret, "");
    await loadAuthStatus();
  }
}

export async function removeSandbox(id: string): Promise<void> {
  set(panelState.pendingDelete, null);
  await runRequest("sbx.remove", { id });
}

export async function createSandbox(): Promise<void> {
  const name = read(panelState.sandboxName).trim();
  const refs = parseKitRefs(read(panelState.kitRefs));
  const ttlSeconds = parseTtlSeconds(read(panelState.ttlSeconds));
  if (!name || refs.length === 0 || ttlSeconds === undefined) {
    set(panelState.error, "Enter a sandbox name, at least one kit reference, and a positive whole-number TTL.");
    return;
  }
  if (!read(panelState.authStatus)?.dockerConfigured) {
    set(panelState.error, "Save Docker credentials in Settings before creating a sandbox.");
    return;
  }
  if (await runRequest("sbx.create", {
    name,
    kitRefs: refs,
    ttlSeconds,
  })) {
    set(panelState.sandboxName, "");
  }
}
