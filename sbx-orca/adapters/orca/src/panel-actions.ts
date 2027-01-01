import {
  plugin,
  read,
  set,
  update,
  type PluginRequestInput,
  type PluginRequestOutput,
  type PluginRequests,
} from "orca";
import {
  createStatus,
  parseKitRefs,
  parseTtlSeconds,
  panelState,
  type PendingAction,
} from "./panel-state";

function sameAction(a: PendingAction, b: PendingAction): boolean {
  return a.kind === b.kind && a.id === b.id;
}

function beginAction(action: PendingAction): void {
  update(panelState.pendingActions, (actions) => [
    ...actions.filter((existing) => !sameAction(existing, action)),
    action,
  ]);
}

function endAction(action: PendingAction): void {
  update(panelState.pendingActions, (actions) =>
    actions.filter((existing) => !sameAction(existing, action)),
  );
}

export async function runRequest<K extends keyof PluginRequests>(
  request: K,
  input: PluginRequestInput<K>,
  action: PendingAction,
): Promise<PluginRequestOutput<K> | null> {
  beginAction(action);
  set(panelState.error, null);
  try {
    return await plugin.request(request, input, { timeoutMs: 120000 });
  } catch (cause) {
    set(panelState.error, String(cause));
    return null;
  } finally {
    endAction(action);
  }
}

export async function refreshSandboxes(): Promise<void> {
  await runRequest("sbx.refresh", {}, { kind: "refresh" });
}

export async function autoRefresh(): Promise<void> {
  if (!read(panelState.authStatus)?.dockerConfigured) {
    return;
  }
  await plugin.request("sbx.refresh", {}).catch(() => undefined);
}

export async function loadAuthStatus(): Promise<void> {
  try {
    const status = await plugin.request("sbx.auth.status", {});
    set(panelState.authStatus, status);
    set(panelState.dockerUsername, status.dockerUsername);
    set(panelState.tailnet, status.tailnet);
    set(panelState.tailscaleClientId, status.tailscaleClientId);
    set(panelState.tailscaleTag, status.tailscaleTag);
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
    tailscaleTag: read(panelState.tailscaleTag),
  }, { kind: "save" })) {
    set(panelState.dockerPat, "");
    set(panelState.tailscaleClientSecret, "");
    await loadAuthStatus();
    await runRequest("sbx.refresh", {}, { kind: "refresh" });
  }
}

export async function clearAuth(): Promise<void> {
  set(panelState.confirmClear, false);
  if (await runRequest("sbx.auth.clear", {}, { kind: "clear" })) {
    set(panelState.dockerPat, "");
    set(panelState.tailscaleClientSecret, "");
    await loadAuthStatus();
  }
}

export async function startSandbox(id: string): Promise<void> {
  await runRequest("sbx.start", { id }, { kind: "start", id });
}

export async function stopSandbox(id: string): Promise<void> {
  await runRequest("sbx.stop", { id }, { kind: "stop", id });
}

export async function removeSandbox(id: string): Promise<void> {
  set(panelState.pendingDelete, null);
  await runRequest("sbx.remove", { id }, { kind: "remove", id });
}

export async function pairSandbox(id: string): Promise<void> {
  const result = await runRequest("sbx.pair", { id }, { kind: "pair", id });
  if (result) {
    update(panelState.pairingLinks, (links) => ({ ...links, [id]: result.pairingUrl }));
  }
}

export async function createSandbox(): Promise<void> {
  if (read(createStatus)) {
    return;
  }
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
  }, { kind: "create" })) {
    set(panelState.sandboxName, "");
  }
}
