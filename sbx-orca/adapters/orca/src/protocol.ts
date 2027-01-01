import type { SbxSandbox } from "../../../src/client.js";

export type { SbxSandbox } from "../../../src/client.js";

export interface SbxAuthInput {
  readonly dockerUsername: string;
  readonly dockerPat: string;
  readonly tailnet: string;
  readonly tailscaleClientId: string;
  readonly tailscaleClientSecret: string;
  readonly tailscaleTag: string;
}

export interface SbxAuthStatus {
  readonly dockerUsername: string;
  readonly tailnet: string;
  readonly tailscaleClientId: string;
  readonly tailscaleTag: string;
  readonly dockerConfigured: boolean;
  readonly tailscaleConfigured: boolean;
  readonly protection: "os-keyring" | "unavailable";
}

declare module "orca" {
  interface PluginRequests {
    "sbx.auth.status": { input: {}; output: SbxAuthStatus };
    "sbx.auth.configure": { input: SbxAuthInput; output: SbxAuthStatus };
    "sbx.auth.clear": { input: {}; output: SbxAuthStatus };
    "sbx.refresh": { input: {}; output: { ok: boolean } };
    "sbx.create": { input: { name: string; kitRefs: string[]; ttlSeconds: number }; output: { ok: boolean } };
    "sbx.start": { input: { id: string }; output: { ok: boolean } };
    "sbx.stop": { input: { id: string }; output: { ok: boolean } };
    "sbx.remove": { input: { id: string }; output: { ok: boolean } };
    "sbx.pair": { input: { id: string }; output: { pairingUrl: string } };
  }
  interface PluginPanelEvents {
    "sbx.updated": { sandboxes: SbxSandbox[] };
    "sbx.dockerLoginRequired": { reason?: string };
    "sbx.tailscaleConnected": { sandboxId: string };
    "sbx.operationError": { sandboxId: string; message: string };
    "sbx.operation": {
      sandboxId: string;
      kind: "create" | "start" | "stop" | "remove";
      phase: "waiting" | "tailscale" | "done" | "error";
      message?: string;
    };
  }
}
