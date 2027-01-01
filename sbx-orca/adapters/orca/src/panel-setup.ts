import { plugin, read, set, type PanelContext } from "orca";
import { loadAuthStatus, runRequest } from "./panel-actions";
import { DEFAULT_KIT_REFS, panelState } from "./panel-state";

async function initialize(): Promise<void> {
  await loadAuthStatus();
  if (read(panelState.authStatus)?.dockerConfigured) {
    await runRequest("sbx.refresh", {});
  }
}

export function setupPanel(ctx: PanelContext): void {
  if (read(panelState.kitRefs) === "docker.io/docker/sbx-kit-shell:1.0.0") {
    set(panelState.kitRefs, DEFAULT_KIT_REFS);
  }
  ctx.subscriptions.push(
    plugin.on("sbx.updated", ({ sandboxes }) => set(panelState.sandboxes, sandboxes)),
    plugin.on("sbx.dockerLoginRequired", ({ reason }) => {
      if (reason) {
        set(panelState.error, reason);
      }
    }),
    plugin.on("sbx.tailscaleLogin", ({ url }) => set(panelState.tailscaleLogin, url)),
    plugin.on("sbx.tailscaleConnected", () => {
      set(panelState.tailscaleConnected, true);
      set(panelState.tailscaleLogin, null);
    }),
    plugin.on("sbx.operationError", ({ message }) => set(panelState.error, message)),
  );
  void initialize();
}
