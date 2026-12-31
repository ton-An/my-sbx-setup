export interface SbxSandbox {
  id: string;
  displayName?: string;
  status: string;
}

export {}

declare module "orca" {
  interface PluginRequests {
    "sbx.token": { input: { token: string }; output: { ok: boolean } };
    "sbx.refresh": { input: {}; output: { ok: boolean } };
    "sbx.create": { input: { name: string; kitRefs: string[]; ttlSeconds: number }; output: { ok: boolean } };
    "sbx.start": { input: { id: string }; output: { ok: boolean } };
    "sbx.stop": { input: { id: string }; output: { ok: boolean } };
    "sbx.remove": { input: { id: string }; output: { ok: boolean } };
  }
  interface PluginPanelEvents {
    "sbx.updated": { sandboxes: SbxSandbox[] };
    "sbx.dockerLoggedIn": {};
    "sbx.dockerLoginRequired": { reason?: string };
    "sbx.tailscaleLogin": { url: string; sandboxId: string };
  }
}
