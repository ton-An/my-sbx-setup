import { plugin, read, set, update, type PanelContext } from "orca";
import { autoRefresh, loadAuthStatus, runRequest } from "./panel-actions";
import { DEFAULT_KIT_REFS, OPERATION_MESSAGES, panelState } from "./panel-state";

const AUTO_REFRESH_MS = 15_000;

async function initialize(): Promise<void> {
  await loadAuthStatus();
  if (read(panelState.authStatus)?.dockerConfigured) {
    await runRequest("sbx.refresh", {}, { kind: "refresh" });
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
    plugin.on("sbx.operationError", ({ message }) => set(panelState.error, message)),
    plugin.on("sbx.operation", (event) => {
      update(panelState.operations, (operations) => {
        const next = { ...operations };
        if (event.phase === "done" || event.phase === "error") {
          delete next[event.sandboxId];
        } else {
          next[event.sandboxId] = {
            kind: event.kind,
            message: event.message ?? OPERATION_MESSAGES[event.kind],
          };
        }
        return next;
      });
    }),
  );
  const timer = setInterval(() => {
    if (read(ctx.visible)) {
      void autoRefresh();
    }
  }, AUTO_REFRESH_MS);
  ctx.signal.addEventListener("abort", () => clearInterval(timer));
  void initialize();
}
