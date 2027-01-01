// adapters/orca/src/panel.tsx
import {
  Badge as Badge2,
  Button as Button3,
  Card as Card2,
  Field as Field2,
  Heading as Heading2,
  Input as Input2,
  read as read6,
  Row as Row3,
  set as set5,
  Stack as Stack3,
  Text as Text3
} from "orca";

// adapters/orca/src/_sandbox-list.tsx
import { Badge, Button, EmptyState, read as read3, Row, set as set2, Stack, Text } from "orca";

// adapters/orca/src/panel-actions.ts
import {
  plugin,
  read as read2,
  set,
  shell
} from "orca";

// adapters/orca/src/panel-state.ts
import { atom, derived, read } from "orca";
var DEFAULT_KIT_REFS = "docker.io/sbx/shell:1.0.0";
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
var authStatus = atom(null);
var busy = atom(false);
var confirmClear = atom(false);
var pendingDelete = atom(null);
var error = atom(null);
var tailscaleLogin = atom(null);
var tailscaleConnected = atom(false);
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
  authStatus,
  busy,
  confirmClear,
  pendingDelete,
  error,
  tailscaleLogin,
  tailscaleConnected
};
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
  return !read(panelState.busy) && status?.protection === "os-keyring" && Boolean(read(panelState.dockerUsername).trim()) && Boolean(read(panelState.tailscaleClientId).trim()) && Boolean(status?.dockerConfigured || read(panelState.dockerPat).trim()) && Boolean(status?.tailscaleConfigured || read(panelState.tailscaleClientSecret).trim());
});
var canCreate = derived(() => Boolean(
  !read(panelState.busy) && read(panelState.sandboxName).trim() && read(panelState.authStatus)?.dockerConfigured && parseKitRefs(read(panelState.kitRefs)).length > 0 && parseTtlSeconds(read(panelState.ttlSeconds)) !== void 0
));

// adapters/orca/src/panel-actions.ts
async function runRequest(request, input) {
  set(panelState.busy, true);
  set(panelState.error, null);
  try {
    await plugin.request(request, input, { timeoutMs: 12e4 });
    return true;
  } catch (cause) {
    set(panelState.error, String(cause));
    return false;
  } finally {
    set(panelState.busy, false);
  }
}
async function openExternal(url) {
  try {
    const result = await shell.openExternal(url);
    if (!result.opened) {
      set(panelState.error, "The browser login was cancelled");
    }
  } catch {
    set(panelState.error, "The Tailscale login page could not be opened");
  }
}
async function loadAuthStatus() {
  try {
    const status = await plugin.request("sbx.auth.status", {});
    set(panelState.authStatus, status);
    set(panelState.dockerUsername, status.dockerUsername);
    set(panelState.tailnet, status.tailnet);
    set(panelState.tailscaleClientId, status.tailscaleClientId);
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
    tailscaleClientSecret: read2(panelState.tailscaleClientSecret)
  })) {
    set(panelState.dockerPat, "");
    set(panelState.tailscaleClientSecret, "");
    await loadAuthStatus();
    await runRequest("sbx.refresh", {});
  }
}
async function clearAuth() {
  set(panelState.confirmClear, false);
  if (await runRequest("sbx.auth.clear", {})) {
    set(panelState.dockerPat, "");
    set(panelState.tailscaleClientSecret, "");
    await loadAuthStatus();
  }
}
async function removeSandbox(id) {
  set(panelState.pendingDelete, null);
  await runRequest("sbx.remove", { id });
}
async function createSandbox() {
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
  })) {
    set(panelState.sandboxName, "");
  }
}

// adapters/orca/src/_sandbox-list.tsx
import { jsx, jsxs } from "orca/jsx-runtime";
function SandboxRow({ sandbox }) {
  return /* @__PURE__ */ jsxs(Row, { justify: "between", align: "center", gap: "sm", wrap: true, children: [
    /* @__PURE__ */ jsxs(Stack, { gap: "xs", children: [
      /* @__PURE__ */ jsx(Text, { children: sandbox.displayName ?? sandbox.id }),
      /* @__PURE__ */ jsx(Badge, { tone: sandbox.status === "running" ? "success" : "accent", children: sandbox.status })
    ] }),
    read3(panelState.pendingDelete) === sandbox.id ? /* @__PURE__ */ jsxs(Stack, { gap: "xs", children: [
      /* @__PURE__ */ jsx(Text, { tone: "danger", size: "sm", children: "Delete this sandbox? This cannot be undone." }),
      /* @__PURE__ */ jsxs(Row, { gap: "xs", wrap: true, children: [
        /* @__PURE__ */ jsx(Button, { variant: "ghost", onPress: () => set2(panelState.pendingDelete, null), disabled: read3(panelState.busy), children: "Cancel" }),
        /* @__PURE__ */ jsx(Button, { tone: "danger", icon: "delete", onPress: () => void removeSandbox(sandbox.id), disabled: read3(panelState.busy), children: "Confirm delete" })
      ] })
    ] }) : /* @__PURE__ */ jsxs(Row, { gap: "xs", wrap: true, children: [
      sandbox.status === "running" ? /* @__PURE__ */ jsx(Button, { variant: "ghost", icon: "stop", onPress: () => void runRequest("sbx.stop", { id: sandbox.id }), disabled: read3(panelState.busy), children: "Stop" }) : /* @__PURE__ */ jsx(Button, { variant: "ghost", icon: "play", onPress: () => void runRequest("sbx.start", { id: sandbox.id }), disabled: read3(panelState.busy), children: "Start" }),
      /* @__PURE__ */ jsx(Button, { variant: "ghost", tone: "danger", icon: "delete", onPress: () => set2(panelState.pendingDelete, sandbox.id), disabled: read3(panelState.busy), children: "Delete" })
    ] })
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
  Field,
  Heading,
  Input,
  read as read4,
  Row as Row2,
  set as set3,
  Stack as Stack2,
  Text as Text2
} from "orca";
import { jsx as jsx2, jsxs as jsxs2 } from "orca/jsx-runtime";
function SettingsPage() {
  const status = read4(panelState.authStatus);
  const kitRefsMessage = read4(kitRefsError);
  const ttlMessage = read4(ttlError);
  return /* @__PURE__ */ jsxs2(Stack2, { gap: "md", children: [
    /* @__PURE__ */ jsxs2(Row2, { justify: "between", align: "center", children: [
      /* @__PURE__ */ jsx2(Heading, { children: "Settings" }),
      /* @__PURE__ */ jsx2(Button2, { variant: "ghost", onPress: () => set3(panelState.page, "sandboxes"), children: "Back" })
    ] }),
    /* @__PURE__ */ jsx2(
      Card,
      {
        title: "Login",
        description: "Long-lived credentials stay in Orca's OS-keyring-encrypted secret store. Only short-lived tokens are held in memory.",
        children: /* @__PURE__ */ jsxs2(Stack2, { gap: "sm", children: [
          status === null ? /* @__PURE__ */ jsx2(Text2, { muted: true, size: "sm", children: "Loading credential status\u2026" }) : null,
          status?.protection === "unavailable" ? /* @__PURE__ */ jsx2(Text2, { tone: "danger", size: "sm", children: "Orca's OS keyring is unavailable. Unlock it before saving credentials." }) : null,
          /* @__PURE__ */ jsx2(Field, { label: "Docker username", children: /* @__PURE__ */ jsx2(
            Input,
            {
              label: "Docker username",
              labelHidden: true,
              value: read4(panelState.dockerUsername),
              onChange: (value) => set3(panelState.dockerUsername, value)
            }
          ) }),
          /* @__PURE__ */ jsx2(
            Field,
            {
              label: "Docker PAT",
              description: "Use a PAT with sandbox:use and Repo Read-only, not your account password.",
              children: /* @__PURE__ */ jsx2(
                Input,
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
          /* @__PURE__ */ jsx2(Field, { label: "Tailnet", description: "Leave blank to use the default tailnet.", children: /* @__PURE__ */ jsx2(
            Input,
            {
              label: "Tailnet",
              labelHidden: true,
              placeholder: "Default tailnet",
              value: read4(panelState.tailnet),
              onChange: (value) => set3(panelState.tailnet, value)
            }
          ) }),
          /* @__PURE__ */ jsx2(Field, { label: "Tailscale OAuth client ID", children: /* @__PURE__ */ jsx2(
            Input,
            {
              label: "Tailscale OAuth client ID",
              labelHidden: true,
              value: read4(panelState.tailscaleClientId),
              onChange: (value) => set3(panelState.tailscaleClientId, value)
            }
          ) }),
          /* @__PURE__ */ jsx2(
            Field,
            {
              label: "Tailscale OAuth client secret",
              description: "Requires auth_keys write scoped to tag:sandbox.",
              children: /* @__PURE__ */ jsx2(
                Input,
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
            /* @__PURE__ */ jsxs2(Row2, { gap: "xs", wrap: true, children: [
              /* @__PURE__ */ jsx2(Button2, { variant: "ghost", onPress: () => set3(panelState.confirmClear, false), disabled: read4(panelState.busy), children: "Cancel" }),
              /* @__PURE__ */ jsx2(Button2, { tone: "danger", icon: "delete", onPress: () => void clearAuth(), disabled: read4(panelState.busy), children: "Confirm clear" })
            ] })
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
                disabled: read4(panelState.busy),
                children: "Clear saved credentials"
              }
            ) : null
          ] })
        ] })
      }
    ),
    /* @__PURE__ */ jsx2(Card, { title: "Sandbox defaults", description: "Applied when creating a sandbox.", children: /* @__PURE__ */ jsxs2(Stack2, { gap: "sm", children: [
      /* @__PURE__ */ jsx2(
        Field,
        {
          label: "Kit references",
          description: "Comma-separated or one per line; list the base workload first.",
          error: kitRefsMessage ?? void 0,
          children: /* @__PURE__ */ jsx2(
            Input,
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
        Field,
        {
          label: "TTL (seconds)",
          description: "Default: 3600 (one hour).",
          error: ttlMessage ?? void 0,
          children: /* @__PURE__ */ jsx2(
            Input,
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
import { plugin as plugin2, read as read5, set as set4 } from "orca";
async function initialize() {
  await loadAuthStatus();
  if (read5(panelState.authStatus)?.dockerConfigured) {
    await runRequest("sbx.refresh", {});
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
    plugin2.on("sbx.tailscaleLogin", ({ url }) => set4(panelState.tailscaleLogin, url)),
    plugin2.on("sbx.tailscaleConnected", () => {
      set4(panelState.tailscaleConnected, true);
      set4(panelState.tailscaleLogin, null);
    }),
    plugin2.on("sbx.operationError", ({ message }) => set4(panelState.error, message))
  );
  void initialize();
}

// adapters/orca/src/panel.tsx
import { jsx as jsx3, jsxs as jsxs3 } from "orca/jsx-runtime";
function SandboxPage() {
  const status = read6(panelState.authStatus);
  const loginUrl = read6(panelState.tailscaleLogin);
  return /* @__PURE__ */ jsxs3(Stack3, { gap: "md", children: [
    /* @__PURE__ */ jsxs3(Row3, { justify: "between", align: "center", children: [
      /* @__PURE__ */ jsx3(Heading2, { children: "SBX Orca" }),
      /* @__PURE__ */ jsxs3(Row3, { gap: "xs", wrap: true, children: [
        /* @__PURE__ */ jsxs3(Badge2, { tone: "accent", children: [
          read6(runningCount),
          " running"
        ] }),
        /* @__PURE__ */ jsx3(Button3, { variant: "ghost", icon: "settings", onPress: () => set5(panelState.page, "settings"), children: "Settings" }),
        /* @__PURE__ */ jsx3(Button3, { variant: "ghost", icon: "refresh", onPress: () => void runRequest("sbx.refresh", {}), disabled: read6(panelState.busy), children: "Refresh" })
      ] })
    ] }),
    status ? /* @__PURE__ */ jsxs3(Row3, { gap: "xs", wrap: true, children: [
      /* @__PURE__ */ jsxs3(Badge2, { tone: status.dockerConfigured ? "success" : "warning", children: [
        "Docker ",
        status.dockerConfigured ? "configured" : "not configured"
      ] }),
      /* @__PURE__ */ jsxs3(Badge2, { tone: status.tailscaleConfigured ? "success" : "accent", children: [
        "Tailscale ",
        status.tailscaleConfigured ? "automatic join" : "manual login"
      ] }),
      read6(panelState.tailscaleConnected) ? /* @__PURE__ */ jsx3(Badge2, { tone: "success", children: "Tailscale connected" }) : null
    ] }) : /* @__PURE__ */ jsx3(Text3, { muted: true, size: "sm", children: "Loading credential status\u2026" }),
    loginUrl ? /* @__PURE__ */ jsx3(
      Card2,
      {
        title: "Tailscale login required",
        description: "Automatic join is not configured. Approve the login or add OAuth credentials in Settings.",
        children: /* @__PURE__ */ jsx3(Button3, { variant: "ghost", icon: "open-external", onPress: () => openExternal(loginUrl), children: "Open Tailscale login" })
      }
    ) : null,
    /* @__PURE__ */ jsx3(
      Field2,
      {
        label: "Sandbox name",
        description: status && !status.dockerConfigured ? "Save Docker credentials in Settings to create a sandbox." : void 0,
        children: /* @__PURE__ */ jsxs3(Row3, { gap: "xs", children: [
          /* @__PURE__ */ jsx3(
            Input2,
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
        ] })
      }
    ),
    /* @__PURE__ */ jsx3(SandboxList, {})
  ] });
}
function Panel() {
  return /* @__PURE__ */ jsxs3(Stack3, { gap: "md", children: [
    read6(panelState.page) === "settings" ? /* @__PURE__ */ jsx3(SettingsPage, {}) : /* @__PURE__ */ jsx3(SandboxPage, {}),
    read6(panelState.error) ? /* @__PURE__ */ jsx3(Text3, { tone: "danger", children: read6(panelState.error) }) : null
  ] });
}
export {
  Panel as default,
  setupPanel as setup
};
