// adapters/orca/src/panel.tsx
import {
  Badge as Badge2,
  Button as Button3,
  Heading as Heading2,
  Input as Input2,
  read as read6,
  Row as Row3,
  set as set4,
  Stack as Stack3,
  Text as Text3
} from "orca";

// adapters/orca/src/_sandbox-list.tsx
import { Badge, Button, read as read3, Row, Stack, Text } from "orca";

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
var tailnet = atom("-");
var tailscaleClientId = atom("");
var tailscaleClientSecret = atom("");
var authStatus = atom(null);
var busy = atom(false);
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
  error,
  tailscaleLogin,
  tailscaleConnected
};
var runningCount = derived(
  () => read(panelState.sandboxes).filter((sandbox) => sandbox.status === "running").length
);
var canSaveAuth = derived(() => {
  const status = read(panelState.authStatus);
  return !read(panelState.busy) && status?.protection === "os-keyring" && Boolean(read(panelState.dockerUsername).trim()) && Boolean(read(panelState.tailscaleClientId).trim()) && Boolean(status?.dockerConfigured || read(panelState.dockerPat).trim()) && Boolean(status?.tailscaleConfigured || read(panelState.tailscaleClientSecret).trim());
});
var canCreate = derived(() => Boolean(
  !read(panelState.busy) && read(panelState.sandboxName).trim() && read(panelState.kitRefs).trim() && read(panelState.ttlSeconds).trim()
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
  if (await runRequest("sbx.auth.clear", {})) {
    set(panelState.dockerPat, "");
    set(panelState.tailscaleClientSecret, "");
    await loadAuthStatus();
  }
}
async function createSandbox() {
  const name = read2(panelState.sandboxName).trim();
  const refs = read2(panelState.kitRefs).split(/[\n,]/).map((entry) => entry.trim()).filter(Boolean);
  if (!name || refs.length === 0) {
    return;
  }
  if (await runRequest("sbx.create", {
    name,
    kitRefs: refs,
    ttlSeconds: Number(read2(panelState.ttlSeconds))
  })) {
    set(panelState.sandboxName, "");
  }
}

// adapters/orca/src/_sandbox-list.tsx
import { jsx, jsxs } from "orca/jsx-runtime";
function SandboxRow({ sandbox }) {
  return /* @__PURE__ */ jsxs(Row, { justify: "between", children: [
    /* @__PURE__ */ jsxs(Stack, { gap: "xs", children: [
      /* @__PURE__ */ jsx(Text, { children: sandbox.displayName ?? sandbox.id }),
      /* @__PURE__ */ jsx(Badge, { tone: sandbox.status === "running" ? "success" : "accent", children: sandbox.status })
    ] }),
    /* @__PURE__ */ jsxs(Row, { gap: "xs", children: [
      sandbox.status === "running" ? /* @__PURE__ */ jsx(Button, { variant: "ghost", icon: "stop", onPress: () => void runRequest("sbx.stop", { id: sandbox.id }), disabled: read3(panelState.busy), children: "Stop" }) : /* @__PURE__ */ jsx(Button, { variant: "ghost", icon: "play", onPress: () => void runRequest("sbx.start", { id: sandbox.id }), disabled: read3(panelState.busy), children: "Start" }),
      /* @__PURE__ */ jsx(Button, { variant: "ghost", icon: "delete", onPress: () => void runRequest("sbx.remove", { id: sandbox.id }), disabled: read3(panelState.busy), children: "Delete" })
    ] })
  ] });
}
function SandboxList() {
  const sandboxes2 = read3(panelState.sandboxes);
  return /* @__PURE__ */ jsxs(Stack, { gap: "md", children: [
    sandboxes2.length === 0 ? /* @__PURE__ */ jsx(Text, { children: "No sandboxes yet. Open Settings to save the Docker login, then create one." }) : null,
    sandboxes2.map((sandbox) => /* @__PURE__ */ jsx(SandboxRow, { sandbox }, sandbox.id))
  ] });
}

// adapters/orca/src/_settings-page.tsx
import {
  Button as Button2,
  Heading,
  Input,
  read as read4,
  Row as Row2,
  set as set2,
  Stack as Stack2,
  Text as Text2
} from "orca";
import { jsx as jsx2, jsxs as jsxs2 } from "orca/jsx-runtime";
function SettingsPage() {
  const status = read4(panelState.authStatus);
  return /* @__PURE__ */ jsxs2(Stack2, { gap: "md", children: [
    /* @__PURE__ */ jsxs2(Row2, { justify: "between", children: [
      /* @__PURE__ */ jsx2(Heading, { children: "Settings" }),
      /* @__PURE__ */ jsx2(Button2, { variant: "ghost", onPress: () => set2(panelState.page, "sandboxes"), children: "Back" })
    ] }),
    /* @__PURE__ */ jsxs2(Stack2, { gap: "xs", children: [
      /* @__PURE__ */ jsx2(Heading, { level: 2, children: "Login" }),
      /* @__PURE__ */ jsx2(Text2, { children: "Long-lived credentials stay in Orca's OS-keyring-encrypted secret store. Only short-lived tokens are held in memory." }),
      status?.protection !== "os-keyring" ? /* @__PURE__ */ jsx2(Text2, { tone: "danger", children: "Orca's OS keyring is unavailable. Unlock it before saving credentials." }) : null,
      /* @__PURE__ */ jsx2(
        Input,
        {
          label: "Docker username",
          value: read4(panelState.dockerUsername),
          onChange: (value) => set2(panelState.dockerUsername, value)
        }
      ),
      /* @__PURE__ */ jsx2(
        Input,
        {
          label: "Docker PAT (not your account password)",
          type: "password",
          placeholder: status?.dockerConfigured ? "Saved; enter to replace" : "PAT with sandbox:use",
          value: read4(panelState.dockerPat),
          onChange: (value) => set2(panelState.dockerPat, value)
        }
      ),
      /* @__PURE__ */ jsx2(
        Input,
        {
          label: "Tailnet (or - for the default)",
          value: read4(panelState.tailnet),
          onChange: (value) => set2(panelState.tailnet, value)
        }
      ),
      /* @__PURE__ */ jsx2(
        Input,
        {
          label: "Tailscale OAuth client ID",
          value: read4(panelState.tailscaleClientId),
          onChange: (value) => set2(panelState.tailscaleClientId, value)
        }
      ),
      /* @__PURE__ */ jsx2(
        Input,
        {
          label: "Tailscale OAuth client secret",
          type: "password",
          placeholder: status?.tailscaleConfigured ? "Saved; enter to replace" : "auth_keys write + tag:sandbox",
          value: read4(panelState.tailscaleClientSecret),
          onChange: (value) => set2(panelState.tailscaleClientSecret, value)
        }
      ),
      /* @__PURE__ */ jsxs2(Row2, { gap: "xs", children: [
        /* @__PURE__ */ jsx2(
          Button2,
          {
            icon: "check",
            onPress: () => void saveAuth(),
            disabled: !read4(canSaveAuth),
            children: "Save login"
          }
        ),
        status?.dockerConfigured || status?.tailscaleConfigured ? /* @__PURE__ */ jsx2(Button2, { variant: "ghost", icon: "delete", onPress: () => void clearAuth(), disabled: read4(panelState.busy), children: "Clear saved login" }) : null
      ] })
    ] }),
    /* @__PURE__ */ jsxs2(Stack2, { gap: "xs", children: [
      /* @__PURE__ */ jsx2(Heading, { level: 2, children: "Sandbox defaults" }),
      /* @__PURE__ */ jsx2(
        Input,
        {
          label: "Kit references (comma-separated, base workload first)",
          value: read4(panelState.kitRefs),
          onChange: (value) => set2(panelState.kitRefs, value)
        }
      ),
      /* @__PURE__ */ jsx2(
        Input,
        {
          label: "TTL in seconds (default: 3600 = one hour)",
          value: read4(panelState.ttlSeconds),
          onChange: (value) => set2(panelState.ttlSeconds, value)
        }
      )
    ] })
  ] });
}

// adapters/orca/src/panel-setup.ts
import { plugin as plugin2, read as read5, set as set3 } from "orca";
async function initialize() {
  await loadAuthStatus();
  if (read5(panelState.authStatus)?.dockerConfigured) {
    await runRequest("sbx.refresh", {});
  }
}
function setupPanel(ctx) {
  if (read5(panelState.kitRefs) === "docker.io/docker/sbx-kit-shell:1.0.0") {
    set3(panelState.kitRefs, DEFAULT_KIT_REFS);
  }
  ctx.subscriptions.push(
    plugin2.on("sbx.updated", ({ sandboxes: sandboxes2 }) => set3(panelState.sandboxes, sandboxes2)),
    plugin2.on("sbx.dockerLoginRequired", ({ reason }) => {
      if (reason) {
        set3(panelState.error, reason);
      }
    }),
    plugin2.on("sbx.tailscaleLogin", ({ url }) => set3(panelState.tailscaleLogin, url)),
    plugin2.on("sbx.tailscaleConnected", () => {
      set3(panelState.tailscaleConnected, true);
      set3(panelState.tailscaleLogin, null);
    }),
    plugin2.on("sbx.operationError", ({ message }) => set3(panelState.error, message))
  );
  void initialize();
}

// adapters/orca/src/panel.tsx
import { jsx as jsx3, jsxs as jsxs3 } from "orca/jsx-runtime";
function SandboxPage() {
  const status = read6(panelState.authStatus);
  const loginUrl = read6(panelState.tailscaleLogin);
  return /* @__PURE__ */ jsxs3(Stack3, { gap: "md", children: [
    /* @__PURE__ */ jsxs3(Row3, { justify: "between", children: [
      /* @__PURE__ */ jsx3(Heading2, { children: "SBX Orca" }),
      /* @__PURE__ */ jsxs3(Row3, { gap: "xs", wrap: true, children: [
        /* @__PURE__ */ jsxs3(Badge2, { tone: "accent", children: [
          read6(runningCount),
          " running"
        ] }),
        /* @__PURE__ */ jsx3(Button3, { variant: "ghost", icon: "settings", onPress: () => set4(panelState.page, "settings"), children: "Settings" }),
        /* @__PURE__ */ jsx3(Button3, { variant: "ghost", icon: "refresh", onPress: () => void runRequest("sbx.refresh", {}), disabled: read6(panelState.busy), children: "Refresh" })
      ] })
    ] }),
    /* @__PURE__ */ jsxs3(Row3, { gap: "xs", wrap: true, children: [
      /* @__PURE__ */ jsxs3(Badge2, { tone: status?.dockerConfigured ? "success" : "warning", children: [
        "Docker ",
        status?.dockerConfigured ? "saved" : "required"
      ] }),
      /* @__PURE__ */ jsxs3(Badge2, { tone: status?.tailscaleConfigured ? "success" : "accent", children: [
        "Tailscale ",
        status?.tailscaleConfigured ? "automatic" : "manual fallback"
      ] })
    ] }),
    loginUrl ? /* @__PURE__ */ jsxs3(Stack3, { gap: "xs", children: [
      /* @__PURE__ */ jsx3(Badge2, { tone: "warning", children: "Tailscale manual login needed" }),
      /* @__PURE__ */ jsx3(Button3, { variant: "ghost", icon: "open-external", onPress: () => openExternal(loginUrl), children: "Approve Tailscale login" }),
      /* @__PURE__ */ jsx3(Text3, { children: "Manual fallback only. Configure the Tailscale OAuth client for automatic join." })
    ] }) : null,
    read6(panelState.tailscaleConnected) ? /* @__PURE__ */ jsx3(Badge2, { tone: "success", children: "Tailscale connected automatically" }) : null,
    /* @__PURE__ */ jsxs3(Row3, { gap: "xs", children: [
      /* @__PURE__ */ jsx3(
        Input2,
        {
          label: "Sandbox name",
          labelHidden: true,
          placeholder: "my-sandbox",
          value: read6(panelState.sandboxName),
          onChange: (value) => set4(panelState.sandboxName, value),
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
    ] }),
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
