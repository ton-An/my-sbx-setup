export type SbxSandbox = {
  id: string;
  displayName?: string;
  status: string;
};

export interface SbxAuthInput {
  dockerUsername: string;
  dockerPat: string;
  tailnet: string;
  tailscaleClientId: string;
  tailscaleClientSecret: string;
}

export interface SbxAuthStatus {
  dockerUsername: string;
  tailnet: string;
  tailscaleClientId: string;
  dockerConfigured: boolean;
  tailscaleConfigured: boolean;
  protection: "os-keyring" | "unavailable";
}

export {}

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
  }
  interface PluginPanelEvents {
    "sbx.updated": { sandboxes: SbxSandbox[] };
    "sbx.dockerLoginRequired": { reason?: string };
    "sbx.tailscaleLogin": { url: string; sandboxId: string };
    "sbx.tailscaleConnected": { sandboxId: string };
    "sbx.operationError": { sandboxId: string; message: string };
  }
}
