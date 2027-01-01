import { atom, derived, read } from "orca";
import type { SbxAuthStatus, SbxSandbox } from "./protocol";

export const DEFAULT_KIT_REFS = "docker.io/sbx/shell:1.0.0";

const page = atom<"sandboxes" | "settings">("sandboxes");
const sandboxes = atom<readonly SbxSandbox[]>("sandboxes", [], { persist: "storage" });
const kitRefs = atom("kitRefs", DEFAULT_KIT_REFS, { persist: "storage" });
const ttlSeconds = atom("ttlSeconds", "3600", { persist: "storage" });
const sandboxName = atom("");
const dockerUsername = atom("");
const dockerPat = atom("");
const tailnet = atom("");
const tailscaleClientId = atom("");
const tailscaleClientSecret = atom("");
const authStatus = atom<SbxAuthStatus | null>(null);
const busy = atom(false);
const confirmClear = atom(false);
const pendingDelete = atom<string | null>(null);
const error = atom<string | null>(null);
const tailscaleLogin = atom<string | null>(null);
const tailscaleConnected = atom(false);

export const panelState = {
  page,
  sandboxes,
  kitRefs,
  ttlSeconds,
  sandboxName,
  dockerUsername,
  dockerPat,
  tailnet,
  tailscaleClientId,
  tailscaleClientSecret,
  authStatus,
  busy,
  confirmClear,
  pendingDelete,
  error,
  tailscaleLogin,
  tailscaleConnected,
} as const;

export function parseKitRefs(value: string): string[] {
  return value
    .split(/[\n,]/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function parseTtlSeconds(value: string): number | undefined {
  const seconds = Number(value);
  return Number.isInteger(seconds) && seconds > 0 ? seconds : undefined;
}

export const runningCount = derived(
  () => read(panelState.sandboxes).filter((sandbox) => sandbox.status === "running").length,
);

export const kitRefsError = derived(() => {
  const value = read(panelState.kitRefs).trim();
  if (!value) {
    return null;
  }
  return parseKitRefs(value).length === 0 ? "Enter at least one kit reference." : null;
});

export const ttlError = derived(() => {
  const value = read(panelState.ttlSeconds).trim();
  if (!value) {
    return null;
  }
  return parseTtlSeconds(value) === undefined ? "Enter a positive whole number of seconds." : null;
});

export const canSaveAuth = derived(() => {
  const status = read(panelState.authStatus);
  return !read(panelState.busy)
    && status?.protection === "os-keyring"
    && Boolean(read(panelState.dockerUsername).trim())
    && Boolean(read(panelState.tailscaleClientId).trim())
    && Boolean(status?.dockerConfigured || read(panelState.dockerPat).trim())
    && Boolean(status?.tailscaleConfigured || read(panelState.tailscaleClientSecret).trim());
});

export const canCreate = derived(() => Boolean(
  !read(panelState.busy)
  && read(panelState.sandboxName).trim()
  && read(panelState.authStatus)?.dockerConfigured
  && parseKitRefs(read(panelState.kitRefs)).length > 0
  && parseTtlSeconds(read(panelState.ttlSeconds)) !== undefined
));
