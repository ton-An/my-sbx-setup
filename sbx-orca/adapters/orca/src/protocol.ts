export interface SbxSandbox {
  id: string;
  displayName?: string;
  status: string;
}

export {}

declare module "orca" {
  interface PluginRequests {
    "sbx.list": { input: {}; output: { sandboxes: SbxSandbox[] } };
    "sbx.create": { input: { name: string }; output: { created: unknown } };
    "sbx.start": { input: { id: string }; output: { ok: boolean } };
    "sbx.stop": { input: { id: string }; output: { ok: boolean } };
    "sbx.remove": { input: { id: string }; output: { ok: boolean } };
  }
}
