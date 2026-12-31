export interface SbxSandbox {
  id: string;
  displayName?: string;
  status: string;
}

export {}

declare module "orca" {
  interface PluginRequests {
    "sbx.refresh": { input: {}; output: { ok: boolean } };
    "sbx.create": { input: { name: string }; output: { ok: boolean } };
    "sbx.start": { input: { id: string }; output: { ok: boolean } };
    "sbx.stop": { input: { id: string }; output: { ok: boolean } };
    "sbx.remove": { input: { id: string }; output: { ok: boolean } };
  }
  interface PluginPanelEvents {
    "sbx.updated": { sandboxes: SbxSandbox[] };
  }
}
