import {
  plugin,
  read,
  set,
  shell,
  type PluginRequestInput,
  type PluginRequests,
} from "orca";
import { panelState } from "./panel-state";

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
  if (await runRequest("sbx.auth.clear", {})) {
    set(panelState.dockerPat, "");
    set(panelState.tailscaleClientSecret, "");
    await loadAuthStatus();
  }
}

export async function createSandbox(): Promise<void> {
  const name = read(panelState.sandboxName).trim();
  const refs = read(panelState.kitRefs)
    .split(/[\n,]/)
    .map((entry) => entry.trim())
    .filter(Boolean);
  if (!name || refs.length === 0) {
    return;
  }
  if (await runRequest("sbx.create", {
    name,
    kitRefs: refs,
    ttlSeconds: Number(read(panelState.ttlSeconds)),
  })) {
    set(panelState.sandboxName, "");
  }
}
