export interface FleetSandbox {
  id: string;
  displayName?: string;
  status: string;
}

export {}

declare module "orca" {
  interface PluginRequests {
    "fleet.list": { input: {}; output: { sandboxes: FleetSandbox[] } };
    "fleet.create": { input: { name: string }; output: { created: unknown } };
    "fleet.start": { input: { id: string }; output: { ok: boolean } };
    "fleet.stop": { input: { id: string }; output: { ok: boolean } };
    "fleet.remove": { input: { id: string }; output: { ok: boolean } };
  }
}
