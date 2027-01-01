import { atom, derived, read } from "orca";
import { DEFAULT_TAILSCALE_TAG } from "../../../src/tags.js";
import type { SbxAuthStatus, SbxSandbox } from "./protocol";

export const DEFAULT_KIT_REFS = "docker.io/sbx/shell:1.0.0";

export type PendingActionKind = "refresh" | "create" | "save" | "clear" | "start" | "stop" | "remove" | "pair";

export interface PendingAction {
  readonly kind: PendingActionKind;
  readonly id?: string;
}

export type OperationKind = "create" | "start" | "stop" | "remove";

export interface ActiveOperation {
  readonly kind: OperationKind;
  readonly message: string;
}

export const OPERATION_MESSAGES: Record<PendingActionKind, string> = {
  refresh: "Refreshing…",
  create: "Creating…",
  save: "Saving…",
  clear: "Clearing…",
  start: "Starting…",
  stop: "Stopping…",
  remove: "Deleting…",
  pair: "Creating pairing link…",
};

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
const tailscaleTag = atom(DEFAULT_TAILSCALE_TAG);
const authStatus = atom<SbxAuthStatus | null>(null);
const pendingActions = atom<readonly PendingAction[]>([]);
const operations = atom<Readonly<Record<string, ActiveOperation>>>({});
const pairingLinks = atom<Readonly<Record<string, string>>>({});
const confirmClear = atom(false);
const pendingDelete = atom<string | null>(null);
const error = atom<string | null>(null);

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
  tailscaleTag,
  authStatus,
  pendingActions,
  operations,
  pairingLinks,
  confirmClear,
  pendingDelete,
  error,
} as const;

export function isPending(kind: PendingActionKind, id?: string): boolean {
  return read(panelState.pendingActions).some(
    (action) => action.kind === kind && action.id === id,
  );
}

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

const unlistedCreate = derived(() => {
  const listed = new Set(read(panelState.sandboxes).map((sandbox) => sandbox.id));
  const entry = Object.entries(read(panelState.operations)).find(
    ([id, operation]) => operation.kind === "create" && !listed.has(id),
  );
  return entry?.[1] ?? null;
});

export const createStatus = derived(() => {
  if (isPending("create")) {
    const name = read(panelState.sandboxName).trim();
    return name ? `Creating ${name}…` : OPERATION_MESSAGES.create;
  }
  return read(unlistedCreate)?.message ?? null;
});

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
  return !isPending("save")
    && !isPending("clear")
    && status?.protection === "os-keyring"
    && Boolean(read(panelState.dockerUsername).trim())
    && Boolean(read(panelState.tailscaleClientId).trim())
    && Boolean(status?.dockerConfigured || read(panelState.dockerPat).trim())
    && Boolean(status?.tailscaleConfigured || read(panelState.tailscaleClientSecret).trim());
});

export const canCreate = derived(() => Boolean(
  !read(createStatus)
  && read(panelState.sandboxName).trim()
  && read(panelState.authStatus)?.dockerConfigured
  && parseKitRefs(read(panelState.kitRefs)).length > 0
  && parseTtlSeconds(read(panelState.ttlSeconds)) !== undefined
));
