// adapters/orca/src/panel.tsx
import {
  Button as Button3,
  Callout,
  Field as Field3,
  Heading as Heading2,
  IconButton,
  Input as Input3,
  read as read6,
  Row as Row3,
  set as set5,
  Spinner as Spinner3,
  Stack as Stack3,
  Text as Text3
} from "orca";

// adapters/orca/src/_sandbox-list.tsx
import { Badge, Button, EmptyState, Field, Input, read as read3, Row, set as set2, Spinner, Stack, Text } from "orca";

// adapters/orca/src/panel-actions.ts
import {
  plugin,
  read as read2,
  set,
  update
} from "orca";

// adapters/orca/src/panel-state.ts
import { atom, derived, read } from "orca";

// src/tags.ts
var DEFAULT_TAILSCALE_TAG = "tag:ai-sandbox";

// adapters/orca/src/panel-state.ts
var DEFAULT_KIT_REFS = "docker.io/sbx/shell:1.0.0";
var OPERATION_MESSAGES = {
  refresh: "Refreshing\u2026",
  create: "Creating\u2026",
  save: "Saving\u2026",
  clear: "Clearing\u2026",
  start: "Starting\u2026",
  stop: "Stopping\u2026",
  remove: "Deleting\u2026",
  pair: "Creating pairing link\u2026"
};
var page = atom("sandboxes");
var sandboxes = atom("sandboxes", [], { persist: "storage" });
var kitRefs = atom("kitRefs", DEFAULT_KIT_REFS, { persist: "storage" });
var ttlSeconds = atom("ttlSeconds", "3600", { persist: "storage" });
var sandboxName = atom("");
var dockerUsername = atom("");
var dockerPat = atom("");
var tailnet = atom("");
var tailscaleClientId = atom("");
var tailscaleClientSecret = atom("");
var tailscaleTag = atom(DEFAULT_TAILSCALE_TAG);
var authStatus = atom(null);
var pendingActions = atom([]);
var operations = atom({});
var pairingLinks = atom({});
var confirmClear = atom(false);
var pendingDelete = atom(null);
var error = atom(null);
var panelState = {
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
  error
};
function isPending(kind, id) {
  return read(panelState.pendingActions).some(
    (action) => action.kind === kind && action.id === id
  );
}
function parseKitRefs(value) {
  return value.split(/[\n,]/).map((entry) => entry.trim()).filter(Boolean);
}
function parseTtlSeconds(value) {
  const seconds = Number(value);
  return Number.isInteger(seconds) && seconds > 0 ? seconds : void 0;
}
var runningCount = derived(
  () => read(panelState.sandboxes).filter((sandbox) => sandbox.status === "running").length
);
var unlistedCreate = derived(() => {
  const listed = new Set(read(panelState.sandboxes).map((sandbox) => sandbox.id));
  const entry = Object.entries(read(panelState.operations)).find(
    ([id, operation]) => operation.kind === "create" && !listed.has(id)
  );
  return entry?.[1] ?? null;
});
var createStatus = derived(() => {
  if (isPending("create")) {
    const name = read(panelState.sandboxName).trim();
    return name ? `Creating ${name}\u2026` : OPERATION_MESSAGES.create;
  }
  return read(unlistedCreate)?.message ?? null;
});
var kitRefsError = derived(() => {
  const value = read(panelState.kitRefs).trim();
  if (!value) {
    return null;
  }
  return parseKitRefs(value).length === 0 ? "Enter at least one kit reference." : null;
});
var ttlError = derived(() => {
  const value = read(panelState.ttlSeconds).trim();
  if (!value) {
    return null;
  }
  return parseTtlSeconds(value) === void 0 ? "Enter a positive whole number of seconds." : null;
});
var canSaveAuth = derived(() => {
  const status = read(panelState.authStatus);
  return !isPending("save") && !isPending("clear") && status?.protection === "os-keyring" && Boolean(read(panelState.dockerUsername).trim()) && Boolean(read(panelState.tailscaleClientId).trim()) && Boolean(status?.dockerConfigured || read(panelState.dockerPat).trim()) && Boolean(status?.tailscaleConfigured || read(panelState.tailscaleClientSecret).trim());
});
var canCreate = derived(() => Boolean(
  !read(createStatus) && read(panelState.sandboxName).trim() && read(panelState.authStatus)?.dockerConfigured && parseKitRefs(read(panelState.kitRefs)).length > 0 && parseTtlSeconds(read(panelState.ttlSeconds)) !== void 0
));

// adapters/orca/src/panel-actions.ts
function sameAction(a, b) {
  return a.kind === b.kind && a.id === b.id;
}
function beginAction(action) {
  update(panelState.pendingActions, (actions) => [
    ...actions.filter((existing) => !sameAction(existing, action)),
    action
  ]);
}
function endAction(action) {
  update(
    panelState.pendingActions,
    (actions) => actions.filter((existing) => !sameAction(existing, action))
  );
}
async function runRequest(request, input, action) {
  beginAction(action);
  set(panelState.error, null);
  try {
    return await plugin.request(request, input, { timeoutMs: 12e4 });
  } catch (cause) {
    set(panelState.error, String(cause));
    return null;
  } finally {
    endAction(action);
  }
}
async function refreshSandboxes() {
  await runRequest("sbx.refresh", {}, { kind: "refresh" });
}
async function autoRefresh() {
  if (!read2(panelState.authStatus)?.dockerConfigured) {
    return;
  }
  await plugin.request("sbx.refresh", {}).catch(() => void 0);
}
async function loadAuthStatus() {
  try {
    const status = await plugin.request("sbx.auth.status", {});
    set(panelState.authStatus, status);
    set(panelState.dockerUsername, status.dockerUsername);
    set(panelState.tailnet, status.tailnet);
    set(panelState.tailscaleClientId, status.tailscaleClientId);
    set(panelState.tailscaleTag, status.tailscaleTag);
  } catch (cause) {
    set(panelState.error, String(cause));
  }
}
async function saveAuth() {
  if (await runRequest("sbx.auth.configure", {
    dockerUsername: read2(panelState.dockerUsername),
    dockerPat: read2(panelState.dockerPat),
    tailnet: read2(panelState.tailnet),
    tailscaleClientId: read2(panelState.tailscaleClientId),
    tailscaleClientSecret: read2(panelState.tailscaleClientSecret),
    tailscaleTag: read2(panelState.tailscaleTag)
  }, { kind: "save" })) {
    set(panelState.dockerPat, "");
    set(panelState.tailscaleClientSecret, "");
    await loadAuthStatus();
    await runRequest("sbx.refresh", {}, { kind: "refresh" });
  }
}
async function clearAuth() {
  set(panelState.confirmClear, false);
  if (await runRequest("sbx.auth.clear", {}, { kind: "clear" })) {
    set(panelState.dockerPat, "");
    set(panelState.tailscaleClientSecret, "");
    await loadAuthStatus();
  }
}
async function startSandbox(id) {
  await runRequest("sbx.start", { id }, { kind: "start", id });
}
async function stopSandbox(id) {
  await runRequest("sbx.stop", { id }, { kind: "stop", id });
}
async function removeSandbox(id) {
  set(panelState.pendingDelete, null);
  await runRequest("sbx.remove", { id }, { kind: "remove", id });
}
async function pairSandbox(id) {
  const result = await runRequest("sbx.pair", { id }, { kind: "pair", id });
  if (result) {
    update(panelState.pairingLinks, (links) => ({ ...links, [id]: result.pairingUrl }));
  }
}
async function createSandbox() {
  if (read2(createStatus)) {
    return;
  }
  const name = read2(panelState.sandboxName).trim();
  const refs = parseKitRefs(read2(panelState.kitRefs));
  const ttlSeconds2 = parseTtlSeconds(read2(panelState.ttlSeconds));
  if (!name || refs.length === 0 || ttlSeconds2 === void 0) {
    set(panelState.error, "Enter a sandbox name, at least one kit reference, and a positive whole-number TTL.");
    return;
  }
  if (!read2(panelState.authStatus)?.dockerConfigured) {
    set(panelState.error, "Save Docker credentials in Settings before creating a sandbox.");
    return;
  }
  if (await runRequest("sbx.create", {
    name,
    kitRefs: refs,
    ttlSeconds: ttlSeconds2
  }, { kind: "create" })) {
    set(panelState.sandboxName, "");
  }
}

// adapters/orca/src/_sandbox-list.tsx
import { jsx, jsxs } from "orca/jsx-runtime";
var ROW_ACTIONS = ["start", "stop", "remove", "pair"];
function SandboxRow({ sandbox }) {
  const operation = read3(panelState.operations)[sandbox.id];
  const pendingKind = ROW_ACTIONS.find((kind) => isPending(kind, sandbox.id));
  const statusMessage = operation?.message ?? (pendingKind ? OPERATION_MESSAGES[pendingKind] : null);
  const pairingLink = read3(panelState.pairingLinks)[sandbox.id];
  return /* @__PURE__ */ jsxs(Stack, { gap: "xs", children: [
    /* @__PURE__ */ jsxs(Row, { justify: "between", align: "center", gap: "sm", wrap: true, children: [
      /* @__PURE__ */ jsxs(Stack, { gap: "xs", children: [
        /* @__PURE__ */ jsx(Text, { children: sandbox.displayName ?? sandbox.id }),
        /* @__PURE__ */ jsx(Badge, { tone: sandbox.status === "running" ? "success" : "accent", children: sandbox.status })
      ] }),
      statusMessage ? /* @__PURE__ */ jsxs(Row, { gap: "xs", align: "center", children: [
        /* @__PURE__ */ jsx(Spinner, { label: statusMessage, labelHidden: true }),
        /* @__PURE__ */ jsx(Text, { muted: true, size: "sm", children: statusMessage })
      ] }) : read3(panelState.pendingDelete) === sandbox.id ? /* @__PURE__ */ jsxs(Stack, { gap: "xs", children: [
        /* @__PURE__ */ jsx(Text, { tone: "danger", size: "sm", children: "Delete this sandbox? This cannot be undone." }),
        /* @__PURE__ */ jsxs(Row, { gap: "xs", wrap: true, children: [
          /* @__PURE__ */ jsx(Button, { variant: "ghost", onPress: () => set2(panelState.pendingDelete, null), children: "Cancel" }),
          /* @__PURE__ */ jsx(Button, { tone: "danger", icon: "delete", onPress: () => void removeSandbox(sandbox.id), children: "Confirm delete" })
        ] })
      ] }) : /* @__PURE__ */ jsxs(Row, { gap: "xs", wrap: true, children: [
        /* @__PURE__ */ jsx(Button, { variant: "ghost", icon: "link", onPress: () => void pairSandbox(sandbox.id), children: "Pair" }),
        sandbox.status === "running" ? /* @__PURE__ */ jsx(Button, { variant: "ghost", icon: "stop", onPress: () => void stopSandbox(sandbox.id), children: "Stop" }) : /* @__PURE__ */ jsx(Button, { variant: "ghost", icon: "play", onPress: () => void startSandbox(sandbox.id), children: "Start" }),
        /* @__PURE__ */ jsx(Button, { variant: "ghost", tone: "danger", icon: "delete", onPress: () => set2(panelState.pendingDelete, sandbox.id), children: "Delete" })
      ] })
    ] }),
    pairingLink ? /* @__PURE__ */ jsx(
      Field,
      {
        label: "Pairing link",
        description: "Paste in Orca: Settings \u2192 Remote Orca Servers \u2192 Add Server.",
        children: /* @__PURE__ */ jsx(Input, { label: "Pairing link", labelHidden: true, value: pairingLink })
      }
    ) : null
  ] });
}
function SandboxList() {
  const sandboxes2 = read3(panelState.sandboxes);
  return /* @__PURE__ */ jsxs(Stack, { gap: "sm", children: [
    sandboxes2.length === 0 ? /* @__PURE__ */ jsx(
      EmptyState,
      {
        icon: "cloud",
        title: "No sandboxes",
        description: "Open Settings to save credentials, then create one."
      }
    ) : null,
    sandboxes2.map((sandbox) => /* @__PURE__ */ jsx(SandboxRow, { sandbox }, sandbox.id))
  ] });
}

// adapters/orca/src/_settings-page.tsx
import {
  Button as Button2,
  Card,
  Field as Field2,
  Heading,
  Input as Input2,
  read as read4,
  Row as Row2,
  set as set3,
  Spinner as Spinner2,
  Stack as Stack2,
  Text as Text2
} from "orca";
import { jsx as jsx2, jsxs as jsxs2 } from "orca/jsx-runtime";
function SettingsPage() {
  const status = read4(panelState.authStatus);
  const kitRefsMessage = read4(kitRefsError);
  const ttlMessage = read4(ttlError);
  const saving = isPending("save");
  const clearing = isPending("clear");
  return /* @__PURE__ */ jsxs2(Stack2, { gap: "md", children: [
    /* @__PURE__ */ jsxs2(Row2, { gap: "sm", align: "center", children: [
      /* @__PURE__ */ jsx2(
        Button2,
        {
          variant: "ghost",
          size: "sm",
          onPress: () => set3(panelState.page, "sandboxes"),
          children: "\u2190 Back"
        }
      ),
      /* @__PURE__ */ jsx2(Heading, { children: "Settings" })
    ] }),
    /* @__PURE__ */ jsx2(
      Card,
      {
        title: "Login",
        description: "Long-lived credentials stay in Orca's OS-keyring-encrypted secret store. Only short-lived tokens are held in memory.",
        children: /* @__PURE__ */ jsxs2(Stack2, { gap: "sm", children: [
          status === null ? /* @__PURE__ */ jsxs2(Row2, { gap: "xs", align: "center", children: [
            /* @__PURE__ */ jsx2(Spinner2, { label: "Loading credential status", labelHidden: true }),
            /* @__PURE__ */ jsx2(Text2, { muted: true, size: "sm", children: "Loading credential status\u2026" })
          ] }) : null,
          status?.protection === "unavailable" ? /* @__PURE__ */ jsx2(Text2, { tone: "danger", size: "sm", children: "Orca's OS keyring is unavailable. Unlock it before saving credentials." }) : null,
          /* @__PURE__ */ jsx2(Field2, { label: "Docker username", children: /* @__PURE__ */ jsx2(
            Input2,
            {
              label: "Docker username",
              labelHidden: true,
              value: read4(panelState.dockerUsername),
              onChange: (value) => set3(panelState.dockerUsername, value)
            }
          ) }),
          /* @__PURE__ */ jsx2(
            Field2,
            {
              label: "Docker PAT",
              description: "Use a PAT with sandbox:use and Repo Read-only, not your account password.",
              children: /* @__PURE__ */ jsx2(
                Input2,
                {
                  label: "Docker PAT",
                  labelHidden: true,
                  type: "password",
                  placeholder: status?.dockerConfigured ? "Saved; enter to replace" : "Enter PAT",
                  value: read4(panelState.dockerPat),
                  onChange: (value) => set3(panelState.dockerPat, value)
                }
              )
            }
          ),
          /* @__PURE__ */ jsx2(Field2, { label: "Tailnet", description: "Leave blank to use the default tailnet.", children: /* @__PURE__ */ jsx2(
            Input2,
            {
              label: "Tailnet",
              labelHidden: true,
              placeholder: "Default tailnet",
              value: read4(panelState.tailnet),
              onChange: (value) => set3(panelState.tailnet, value)
            }
          ) }),
          /* @__PURE__ */ jsx2(
            Field2,
            {
              label: "Tailscale tag",
              description: `Tag for the sandbox auth keys; the OAuth client must be scoped to it. Leave blank for ${DEFAULT_TAILSCALE_TAG}.`,
              children: /* @__PURE__ */ jsx2(
                Input2,
                {
                  label: "Tailscale tag",
                  labelHidden: true,
                  placeholder: DEFAULT_TAILSCALE_TAG,
                  value: read4(panelState.tailscaleTag),
                  onChange: (value) => set3(panelState.tailscaleTag, value)
                }
              )
            }
          ),
          /* @__PURE__ */ jsx2(Field2, { label: "Tailscale OAuth client ID", children: /* @__PURE__ */ jsx2(
            Input2,
            {
              label: "Tailscale OAuth client ID",
              labelHidden: true,
              value: read4(panelState.tailscaleClientId),
              onChange: (value) => set3(panelState.tailscaleClientId, value)
            }
          ) }),
          /* @__PURE__ */ jsx2(
            Field2,
            {
              label: "Tailscale OAuth client secret",
              description: "Requires auth_keys write scoped to the Tailscale tag above.",
              children: /* @__PURE__ */ jsx2(
                Input2,
                {
                  label: "Tailscale OAuth client secret",
                  labelHidden: true,
                  type: "password",
                  placeholder: status?.tailscaleConfigured ? "Saved; enter to replace" : "Enter client secret",
                  value: read4(panelState.tailscaleClientSecret),
                  onChange: (value) => set3(panelState.tailscaleClientSecret, value)
                }
              )
            }
          ),
          read4(panelState.confirmClear) ? /* @__PURE__ */ jsxs2(Stack2, { gap: "xs", children: [
            /* @__PURE__ */ jsx2(Text2, { tone: "danger", size: "sm", children: "Remove both saved credentials? This cannot be undone." }),
            clearing ? /* @__PURE__ */ jsxs2(Row2, { gap: "xs", align: "center", children: [
              /* @__PURE__ */ jsx2(Spinner2, { label: "Clearing credentials", labelHidden: true }),
              /* @__PURE__ */ jsx2(Text2, { muted: true, size: "sm", children: "Clearing credentials\u2026" })
            ] }) : /* @__PURE__ */ jsxs2(Row2, { gap: "xs", wrap: true, children: [
              /* @__PURE__ */ jsx2(Button2, { variant: "ghost", onPress: () => set3(panelState.confirmClear, false), disabled: saving, children: "Cancel" }),
              /* @__PURE__ */ jsx2(Button2, { tone: "danger", icon: "delete", onPress: () => void clearAuth(), disabled: saving, children: "Confirm clear" })
            ] })
          ] }) : saving ? /* @__PURE__ */ jsxs2(Row2, { gap: "xs", align: "center", children: [
            /* @__PURE__ */ jsx2(Spinner2, { label: "Saving credentials", labelHidden: true }),
            /* @__PURE__ */ jsx2(Text2, { muted: true, size: "sm", children: "Saving credentials\u2026" })
          ] }) : /* @__PURE__ */ jsxs2(Row2, { gap: "xs", wrap: true, children: [
            /* @__PURE__ */ jsx2(
              Button2,
              {
                icon: "check",
                onPress: () => void saveAuth(),
                disabled: !read4(canSaveAuth),
                children: "Save credentials"
              }
            ),
            status?.dockerConfigured || status?.tailscaleConfigured ? /* @__PURE__ */ jsx2(
              Button2,
              {
                variant: "ghost",
                tone: "danger",
                icon: "delete",
                onPress: () => set3(panelState.confirmClear, true),
                children: "Clear saved credentials"
              }
            ) : null
          ] })
        ] })
      }
    ),
    /* @__PURE__ */ jsx2(Card, { title: "Sandbox defaults", description: "Applied when creating a sandbox.", children: /* @__PURE__ */ jsxs2(Stack2, { gap: "sm", children: [
      /* @__PURE__ */ jsx2(
        Field2,
        {
          label: "Kit references",
          description: "Comma-separated or one per line; list the base workload first.",
          error: kitRefsMessage ?? void 0,
          children: /* @__PURE__ */ jsx2(
            Input2,
            {
              label: "Kit references",
              labelHidden: true,
              invalid: Boolean(kitRefsMessage),
              value: read4(panelState.kitRefs),
              onChange: (value) => set3(panelState.kitRefs, value)
            }
          )
        }
      ),
      /* @__PURE__ */ jsx2(
        Field2,
        {
          label: "TTL (seconds)",
          description: "Default: 3600 (one hour).",
          error: ttlMessage ?? void 0,
          children: /* @__PURE__ */ jsx2(
            Input2,
            {
              label: "TTL (seconds)",
              labelHidden: true,
              invalid: Boolean(ttlMessage),
              value: read4(panelState.ttlSeconds),
              onChange: (value) => set3(panelState.ttlSeconds, value)
            }
          )
        }
      )
    ] }) })
  ] });
}

// adapters/orca/src/panel-setup.ts
import { plugin as plugin2, read as read5, set as set4, update as update2 } from "orca";
var AUTO_REFRESH_MS = 15e3;
async function initialize() {
  await loadAuthStatus();
  if (read5(panelState.authStatus)?.dockerConfigured) {
    await runRequest("sbx.refresh", {}, { kind: "refresh" });
  }
}
function setupPanel(ctx) {
  if (read5(panelState.kitRefs) === "docker.io/docker/sbx-kit-shell:1.0.0") {
    set4(panelState.kitRefs, DEFAULT_KIT_REFS);
  }
  ctx.subscriptions.push(
    plugin2.on("sbx.updated", ({ sandboxes: sandboxes2 }) => set4(panelState.sandboxes, sandboxes2)),
    plugin2.on("sbx.dockerLoginRequired", ({ reason }) => {
      if (reason) {
        set4(panelState.error, reason);
      }
    }),
    plugin2.on("sbx.operationError", ({ message }) => set4(panelState.error, message)),
    plugin2.on("sbx.operation", (event) => {
      update2(panelState.operations, (operations2) => {
        const next = { ...operations2 };
        if (event.phase === "done" || event.phase === "error") {
          delete next[event.sandboxId];
        } else {
          next[event.sandboxId] = {
            kind: event.kind,
            message: event.message ?? OPERATION_MESSAGES[event.kind]
          };
        }
        return next;
      });
    })
  );
  const timer = setInterval(() => {
    if (read5(ctx.visible)) {
      void autoRefresh();
    }
  }, AUTO_REFRESH_MS);
  ctx.signal.addEventListener("abort", () => clearInterval(timer));
  void initialize();
}

// adapters/orca/src/panel.tsx
import { jsx as jsx3, jsxs as jsxs3 } from "orca/jsx-runtime";
function SandboxPage() {
  const status = read6(panelState.authStatus);
  const running = read6(runningCount);
  const refreshing = isPending("refresh");
  const creating = read6(createStatus);
  return /* @__PURE__ */ jsxs3(Stack3, { gap: "md", children: [
    /* @__PURE__ */ jsxs3(Row3, { justify: "between", align: "center", gap: "sm", children: [
      /* @__PURE__ */ jsxs3(Row3, { gap: "sm", align: "center", children: [
        /* @__PURE__ */ jsx3(Heading2, { children: "SBX Orca" }),
        running > 0 ? /* @__PURE__ */ jsxs3(Text3, { muted: true, size: "sm", children: [
          running,
          " running"
        ] }) : null
      ] }),
      /* @__PURE__ */ jsxs3(Row3, { gap: "xs", align: "center", children: [
        refreshing ? /* @__PURE__ */ jsx3(Spinner3, { label: "Refreshing sandboxes", labelHidden: true }) : null,
        /* @__PURE__ */ jsx3(
          IconButton,
          {
            icon: "refresh",
            label: "Refresh",
            tooltip: "Refresh now",
            variant: "ghost",
            size: "sm",
            onPress: () => void refreshSandboxes(),
            disabled: refreshing
          }
        ),
        /* @__PURE__ */ jsx3(
          IconButton,
          {
            icon: "settings",
            label: "Settings",
            tooltip: "Settings",
            variant: "ghost",
            size: "sm",
            onPress: () => set5(panelState.page, "settings")
          }
        )
      ] })
    ] }),
    status === null ? /* @__PURE__ */ jsxs3(Row3, { gap: "xs", align: "center", children: [
      /* @__PURE__ */ jsx3(Spinner3, { label: "Loading credential status", labelHidden: true }),
      /* @__PURE__ */ jsx3(Text3, { muted: true, size: "sm", children: "Loading credential status\u2026" })
    ] }) : null,
    status && !status.dockerConfigured ? /* @__PURE__ */ jsx3(Callout, { tone: "warning", icon: "warning", title: "Docker not configured", children: "Save your Docker credentials in Settings to create and manage sandboxes." }) : null,
    /* @__PURE__ */ jsx3(Field3, { label: "Sandbox name", children: /* @__PURE__ */ jsxs3(Row3, { gap: "xs", children: [
      /* @__PURE__ */ jsx3(
        Input3,
        {
          label: "Sandbox name",
          labelHidden: true,
          placeholder: "my-sandbox",
          value: read6(panelState.sandboxName),
          onChange: (value) => set5(panelState.sandboxName, value),
          onSubmit: () => void createSandbox()
        }
      ),
      /* @__PURE__ */ jsx3(
        Button3,
        {
          icon: "add",
          onPress: () => void createSandbox(),
          disabled: !read6(canCreate),
          children: "Create"
        }
      )
    ] }) }),
    creating ? /* @__PURE__ */ jsxs3(Row3, { gap: "xs", align: "center", children: [
      /* @__PURE__ */ jsx3(Spinner3, { label: creating, labelHidden: true }),
      /* @__PURE__ */ jsx3(Text3, { muted: true, size: "sm", children: creating })
    ] }) : null,
    /* @__PURE__ */ jsx3(SandboxList, {})
  ] });
}
function Panel() {
  return /* @__PURE__ */ jsxs3(Stack3, { gap: "md", children: [
    read6(panelState.error) ? /* @__PURE__ */ jsx3(Callout, { tone: "danger", icon: "error", children: read6(panelState.error) }) : null,
    read6(panelState.page) === "settings" ? /* @__PURE__ */ jsx3(SettingsPage, {}) : /* @__PURE__ */ jsx3(SandboxPage, {})
  ] });
}
export {
  Panel as default,
  setupPanel as setup
};
