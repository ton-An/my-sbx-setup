// adapters/orca/src/panel.tsx
import {
  atom,
  Badge,
  Button,
  derived,
  Heading,
  Input,
  plugin,
  read,
  Row,
  set,
  shell,
  Stack,
  Text
} from "orca";
import { jsx, jsxs } from "orca/jsx-runtime";
var DEFAULT_KIT_REFS = "docker.io/sbx/shell:1.0.0";
var sandboxes = atom("sandboxes", [], { persist: "storage" });
var kitRefs = atom("kitRefs", DEFAULT_KIT_REFS, { persist: "storage" });
var ttlSeconds = atom("ttlSeconds", "3600", { persist: "storage" });
var runningCount = derived(
  () => read(sandboxes).filter((sandbox) => sandbox.status === "running").length
);
var draft = atom("");
var dockerUsername = atom("");
var dockerPat = atom("");
var tailnet = atom("-");
var tailscaleClientId = atom("");
var tailscaleClientSecret = atom("");
var authStatus = atom(null);
var busy = atom(false);
var error = atom(null);
var tailscaleLogin = atom(null);
var tailscaleConnected = atom(null);
async function openExternal(url) {
  try {
    const result = await shell.openExternal(url);
    if (!result.opened) {
      set(error, "The browser login was cancelled");
    }
  } catch {
    set(error, "The Tailscale login page could not be opened");
  }
}
async function run(request, input) {
  set(busy, true);
  set(error, null);
  try {
    await plugin.request(request, input, { timeoutMs: 12e4 });
    return true;
  } catch (cause) {
    set(error, String(cause));
    return false;
  } finally {
    set(busy, false);
  }
}
async function loadAuthStatus() {
  try {
    const status = await plugin.request("sbx.auth.status", {});
    set(authStatus, status);
    set(dockerUsername, status.dockerUsername);
    set(tailnet, status.tailnet);
    set(tailscaleClientId, status.tailscaleClientId);
  } catch (cause) {
    set(error, String(cause));
  }
}
async function saveAuth() {
  if (await run("sbx.auth.configure", {
    dockerUsername: read(dockerUsername),
    dockerPat: read(dockerPat),
    tailnet: read(tailnet),
    tailscaleClientId: read(tailscaleClientId),
    tailscaleClientSecret: read(tailscaleClientSecret)
  })) {
    set(dockerPat, "");
    set(tailscaleClientSecret, "");
    await loadAuthStatus();
    await run("sbx.refresh", {});
  }
}
async function clearAuth() {
  if (await run("sbx.auth.clear", {})) {
    set(dockerPat, "");
    set(tailscaleClientSecret, "");
    await loadAuthStatus();
  }
}
async function create() {
  const name = read(draft).trim();
  const refs = read(kitRefs).split(/[\n,]/).map((entry) => entry.trim()).filter(Boolean);
  if (!name || refs.length === 0) {
    return;
  }
  if (await run("sbx.create", { name, kitRefs: refs, ttlSeconds: Number(read(ttlSeconds)) })) {
    set(draft, "");
  }
}
function setup(ctx) {
  if (read(kitRefs) === "docker.io/docker/sbx-kit-shell:1.0.0") {
    set(kitRefs, DEFAULT_KIT_REFS);
  }
  ctx.subscriptions.push(
    plugin.on("sbx.updated", ({ sandboxes: list }) => set(sandboxes, list)),
    plugin.on("sbx.dockerLoginRequired", ({ reason }) => {
      if (reason) {
        set(error, reason);
      }
    }),
    plugin.on("sbx.tailscaleLogin", ({ url, sandboxId }) => set(tailscaleLogin, { url, sandboxId })),
    plugin.on("sbx.tailscaleConnected", ({ sandboxId }) => {
      set(tailscaleConnected, sandboxId);
      set(tailscaleLogin, null);
    }),
    plugin.on("sbx.operationError", ({ message: reason }) => set(error, reason))
  );
  void (async () => {
    await loadAuthStatus();
    if (read(authStatus)?.dockerConfigured) {
      await run("sbx.refresh", {});
    }
  })();
}
function Panel() {
  const status = read(authStatus);
  const tsLogin = read(tailscaleLogin);
  const dockerSecretMissing = !status?.dockerConfigured && !read(dockerPat).trim();
  const tailscaleSecretMissing = !status?.tailscaleConfigured && !read(tailscaleClientSecret).trim();
  return /* @__PURE__ */ jsxs(Stack, { gap: "md", children: [
    /* @__PURE__ */ jsxs(Row, { justify: "between", children: [
      /* @__PURE__ */ jsx(Heading, { children: "SBX Orca" }),
      /* @__PURE__ */ jsxs(Row, { gap: "xs", children: [
        /* @__PURE__ */ jsxs(Badge, { tone: "accent", children: [
          read(runningCount),
          " running"
        ] }),
        /* @__PURE__ */ jsx(Button, { variant: "ghost", icon: "refresh", onPress: () => void run("sbx.refresh", {}), disabled: read(busy), children: "Refresh" })
      ] })
    ] }),
    /* @__PURE__ */ jsxs(Stack, { gap: "xs", children: [
      /* @__PURE__ */ jsxs(Row, { gap: "xs", children: [
        /* @__PURE__ */ jsxs(Badge, { tone: status?.dockerConfigured ? "success" : "warning", children: [
          "Docker ",
          status?.dockerConfigured ? "saved" : "required"
        ] }),
        /* @__PURE__ */ jsxs(Badge, { tone: status?.tailscaleConfigured ? "success" : "accent", children: [
          "Tailscale ",
          status?.tailscaleConfigured ? "automatic" : "manual fallback"
        ] })
      ] }),
      /* @__PURE__ */ jsx(Text, { children: "Long-lived credentials stay in Orca's OS-keyring-encrypted secret store. Only short-lived tokens are held in memory." }),
      status?.protection !== "os-keyring" ? /* @__PURE__ */ jsx(Text, { tone: "danger", children: "Orca's OS keyring is unavailable. Unlock it before saving credentials." }) : null,
      /* @__PURE__ */ jsx(
        Input,
        {
          label: "Docker username",
          value: read(dockerUsername),
          onChange: (value) => set(dockerUsername, value)
        }
      ),
      /* @__PURE__ */ jsx(
        Input,
        {
          label: "Docker PAT (not your account password)",
          type: "password",
          placeholder: status?.dockerConfigured ? "Saved; enter to replace" : "PAT with sandbox:use",
          value: read(dockerPat),
          onChange: (value) => set(dockerPat, value)
        }
      ),
      /* @__PURE__ */ jsx(
        Input,
        {
          label: "Tailnet (or - for the default)",
          value: read(tailnet),
          onChange: (value) => set(tailnet, value)
        }
      ),
      /* @__PURE__ */ jsx(
        Input,
        {
          label: "Tailscale OAuth client ID",
          value: read(tailscaleClientId),
          onChange: (value) => set(tailscaleClientId, value)
        }
      ),
      /* @__PURE__ */ jsx(
        Input,
        {
          label: "Tailscale OAuth client secret",
          type: "password",
          placeholder: status?.tailscaleConfigured ? "Saved; enter to replace" : "auth_keys write + tag:sandbox",
          value: read(tailscaleClientSecret),
          onChange: (value) => set(tailscaleClientSecret, value)
        }
      ),
      /* @__PURE__ */ jsxs(Row, { gap: "xs", children: [
        /* @__PURE__ */ jsx(
          Button,
          {
            icon: "check",
            onPress: () => void saveAuth(),
            disabled: read(busy) || status?.protection !== "os-keyring" || !read(dockerUsername).trim() || !read(tailscaleClientId).trim() || dockerSecretMissing || tailscaleSecretMissing,
            children: "Save login"
          }
        ),
        status?.dockerConfigured || status?.tailscaleConfigured ? /* @__PURE__ */ jsx(Button, { variant: "ghost", icon: "delete", onPress: () => void clearAuth(), disabled: read(busy), children: "Clear saved login" }) : null
      ] })
    ] }),
    tsLogin ? /* @__PURE__ */ jsxs(Stack, { gap: "xs", children: [
      /* @__PURE__ */ jsx(Badge, { tone: "warning", children: "Tailscale manual login needed" }),
      /* @__PURE__ */ jsx(Button, { variant: "ghost", icon: "open-external", onPress: () => openExternal(tsLogin.url), children: "Approve Tailscale login" }),
      /* @__PURE__ */ jsx(Text, { children: "Manual fallback only. Configure the Tailscale OAuth client for automatic join." })
    ] }) : null,
    read(tailscaleConnected) ? /* @__PURE__ */ jsx(Badge, { tone: "success", children: "Tailscale connected automatically" }) : null,
    read(error) ? /* @__PURE__ */ jsx(Text, { tone: "danger", children: read(error) }) : null,
    /* @__PURE__ */ jsx(
      Input,
      {
        label: "Kit references (comma-separated, base workload first)",
        value: read(kitRefs),
        onChange: (value) => set(kitRefs, value)
      }
    ),
    /* @__PURE__ */ jsx(
      Input,
      {
        label: "TTL in seconds (default: 3600 = one hour)",
        value: read(ttlSeconds),
        onChange: (value) => set(ttlSeconds, value)
      }
    ),
    /* @__PURE__ */ jsxs(Row, { gap: "xs", children: [
      /* @__PURE__ */ jsx(
        Input,
        {
          label: "Sandbox name",
          labelHidden: true,
          placeholder: "my-sandbox",
          value: read(draft),
          onChange: (value) => set(draft, value),
          onSubmit: () => void create()
        }
      ),
      /* @__PURE__ */ jsx(
        Button,
        {
          icon: "add",
          onPress: () => void create(),
          disabled: read(busy) || !read(draft).trim() || !read(kitRefs).trim() || !read(ttlSeconds).trim(),
          children: "Create"
        }
      )
    ] }),
    read(sandboxes).length === 0 ? /* @__PURE__ */ jsx(Text, { children: "No sandboxes yet. Save the Docker login, then create one above." }) : null,
    read(sandboxes).map((sandbox) => /* @__PURE__ */ jsxs(Row, { justify: "between", children: [
      /* @__PURE__ */ jsxs(Stack, { gap: "xs", children: [
        /* @__PURE__ */ jsx(Text, { children: sandbox.displayName ?? sandbox.id }),
        /* @__PURE__ */ jsx(Badge, { tone: sandbox.status === "running" ? "success" : "accent", children: sandbox.status })
      ] }),
      /* @__PURE__ */ jsxs(Row, { gap: "xs", children: [
        sandbox.status === "running" ? /* @__PURE__ */ jsx(Button, { variant: "ghost", icon: "stop", onPress: () => void run("sbx.stop", { id: sandbox.id }), disabled: read(busy), children: "Stop" }) : /* @__PURE__ */ jsx(Button, { variant: "ghost", icon: "play", onPress: () => void run("sbx.start", { id: sandbox.id }), disabled: read(busy), children: "Start" }),
        /* @__PURE__ */ jsx(Button, { variant: "ghost", icon: "delete", onPress: () => void run("sbx.remove", { id: sandbox.id }), disabled: read(busy), children: "Delete" })
      ] })
    ] }, sandbox.id))
  ] });
}
export {
  Panel as default,
  setup
};
