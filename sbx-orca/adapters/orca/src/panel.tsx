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
  Text,
  type PanelContext,
  type PluginRequestInput,
  type PluginRequests,
} from "orca";
import type { SbxAuthStatus, SbxSandbox } from "./protocol";

interface LoginLink {
  url: string;
  sandboxId?: string;
}

const DEFAULT_KIT_REFS = "docker.io/sbx/shell:1.0.0";
const sandboxes = atom<readonly SbxSandbox[]>("sandboxes", [], { persist: "storage" });
const kitRefs = atom("kitRefs", DEFAULT_KIT_REFS, { persist: "storage" });
const ttlSeconds = atom("ttlSeconds", "3600", { persist: "storage" });
const runningCount = derived(
  () => read(sandboxes).filter((sandbox) => sandbox.status === "running").length,
);
const draft = atom("");
const dockerUsername = atom("");
const dockerPat = atom("");
const tailnet = atom("-");
const tailscaleClientId = atom("");
const tailscaleClientSecret = atom("");
const authStatus = atom<SbxAuthStatus | null>(null);
const busy = atom(false);
const error = atom<string | null>(null);
const tailscaleLogin = atom<LoginLink | null>(null);
const tailscaleConnected = atom<string | null>(null);

async function openExternal(url: string): Promise<void> {
  try {
    const result = await shell.openExternal(url);
    if (!result.opened) {
      set(error, "The browser login was cancelled");
    }
  } catch {
    set(error, "The Tailscale login page could not be opened");
  }
}

async function run<K extends keyof PluginRequests>(
  request: K,
  input: PluginRequestInput<K>,
): Promise<boolean> {
  set(busy, true);
  set(error, null);
  try {
    await plugin.request(request, input, { timeoutMs: 120000 });
    return true;
  } catch (cause) {
    set(error, String(cause));
    return false;
  } finally {
    set(busy, false);
  }
}

async function loadAuthStatus(): Promise<void> {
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

async function saveAuth(): Promise<void> {
  if (await run("sbx.auth.configure", {
    dockerUsername: read(dockerUsername),
    dockerPat: read(dockerPat),
    tailnet: read(tailnet),
    tailscaleClientId: read(tailscaleClientId),
    tailscaleClientSecret: read(tailscaleClientSecret),
  })) {
    set(dockerPat, "");
    set(tailscaleClientSecret, "");
    await loadAuthStatus();
    await run("sbx.refresh", {});
  }
}

async function clearAuth(): Promise<void> {
  if (await run("sbx.auth.clear", {})) {
    set(dockerPat, "");
    set(tailscaleClientSecret, "");
    await loadAuthStatus();
  }
}

async function create(): Promise<void> {
  const name = read(draft).trim();
  const refs = read(kitRefs)
    .split(/[\n,]/)
    .map((entry) => entry.trim())
    .filter(Boolean);
  if (!name || refs.length === 0) {
    return;
  }
  if (await run("sbx.create", { name, kitRefs: refs, ttlSeconds: Number(read(ttlSeconds)) })) {
    set(draft, "");
  }
}

export function setup(ctx: PanelContext): void {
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
    plugin.on("sbx.operationError", ({ message: reason }) => set(error, reason)),
  );
  void (async () => {
    await loadAuthStatus();
    if (read(authStatus)?.dockerConfigured) {
      await run("sbx.refresh", {});
    }
  })();
}

export default function Panel() {
  const status = read(authStatus);
  const tsLogin = read(tailscaleLogin);
  const dockerSecretMissing = !status?.dockerConfigured && !read(dockerPat).trim();
  const tailscaleSecretMissing = !status?.tailscaleConfigured && !read(tailscaleClientSecret).trim();
  return (
    <Stack gap="md">
      <Row justify="between">
        <Heading>SBX Orca</Heading>
        <Row gap="xs">
          <Badge tone="accent">{read(runningCount)} running</Badge>
          <Button variant="ghost" icon="refresh" onPress={() => void run("sbx.refresh", {})} disabled={read(busy)}>
            Refresh
          </Button>
        </Row>
      </Row>
      <Stack gap="xs">
        <Row gap="xs">
          <Badge tone={status?.dockerConfigured ? "success" : "warning"}>
            Docker {status?.dockerConfigured ? "saved" : "required"}
          </Badge>
          <Badge tone={status?.tailscaleConfigured ? "success" : "accent"}>
            Tailscale {status?.tailscaleConfigured ? "automatic" : "manual fallback"}
          </Badge>
        </Row>
        <Text>Long-lived credentials stay in Orca's OS-keyring-encrypted secret store. Only short-lived tokens are held in memory.</Text>
        {status?.protection !== "os-keyring" ? (
          <Text tone="danger">Orca's OS keyring is unavailable. Unlock it before saving credentials.</Text>
        ) : null}
        <Input
          label="Docker username"
          value={read(dockerUsername)}
          onChange={(value) => set(dockerUsername, value)}
        />
        <Input
          label="Docker PAT (not your account password)"
          type="password"
          placeholder={status?.dockerConfigured ? "Saved; enter to replace" : "PAT with sandbox:use"}
          value={read(dockerPat)}
          onChange={(value) => set(dockerPat, value)}
        />
        <Input
          label="Tailnet (or - for the default)"
          value={read(tailnet)}
          onChange={(value) => set(tailnet, value)}
        />
        <Input
          label="Tailscale OAuth client ID"
          value={read(tailscaleClientId)}
          onChange={(value) => set(tailscaleClientId, value)}
        />
        <Input
          label="Tailscale OAuth client secret"
          type="password"
          placeholder={status?.tailscaleConfigured ? "Saved; enter to replace" : "auth_keys write + tag:sandbox"}
          value={read(tailscaleClientSecret)}
          onChange={(value) => set(tailscaleClientSecret, value)}
        />
        <Row gap="xs">
          <Button
            icon="check"
            onPress={() => void saveAuth()}
            disabled={read(busy) || status?.protection !== "os-keyring" || !read(dockerUsername).trim() || !read(tailscaleClientId).trim() || dockerSecretMissing || tailscaleSecretMissing}
          >
            Save login
          </Button>
          {status?.dockerConfigured || status?.tailscaleConfigured ? (
            <Button variant="ghost" icon="delete" onPress={() => void clearAuth()} disabled={read(busy)}>
              Clear saved login
            </Button>
          ) : null}
        </Row>
      </Stack>
      {tsLogin ? (
        <Stack gap="xs">
          <Badge tone="warning">Tailscale manual login needed</Badge>
          <Button variant="ghost" icon="open-external" onPress={() => openExternal(tsLogin.url)}>
            Approve Tailscale login
          </Button>
          <Text>Manual fallback only. Configure the Tailscale OAuth client for automatic join.</Text>
        </Stack>
      ) : null}
      {read(tailscaleConnected) ? <Badge tone="success">Tailscale connected automatically</Badge> : null}
      {read(error) ? <Text tone="danger">{read(error)}</Text> : null}
      <Input
        label="Kit references (comma-separated, base workload first)"
        value={read(kitRefs)}
        onChange={(value) => set(kitRefs, value)}
      />
      <Input
        label="TTL in seconds (default: 3600 = one hour)"
        value={read(ttlSeconds)}
        onChange={(value) => set(ttlSeconds, value)}
      />
      <Row gap="xs">
        <Input
          label="Sandbox name"
          labelHidden
          placeholder="my-sandbox"
          value={read(draft)}
          onChange={(value) => set(draft, value)}
          onSubmit={() => void create()}
        />
        <Button
          icon="add"
          onPress={() => void create()}
          disabled={read(busy) || !read(draft).trim() || !read(kitRefs).trim() || !read(ttlSeconds).trim()}
        >
          Create
        </Button>
      </Row>
      {read(sandboxes).length === 0 ? (
        <Text>No sandboxes yet. Save the Docker login, then create one above.</Text>
      ) : null}
      {read(sandboxes).map((sandbox) => (
        <Row key={sandbox.id} justify="between">
          <Stack gap="xs">
            <Text>{sandbox.displayName ?? sandbox.id}</Text>
            <Badge tone={sandbox.status === "running" ? "success" : "accent"}>{sandbox.status}</Badge>
          </Stack>
          <Row gap="xs">
            {sandbox.status === "running" ? (
              <Button variant="ghost" icon="stop" onPress={() => void run("sbx.stop", { id: sandbox.id })} disabled={read(busy)}>
                Stop
              </Button>
            ) : (
              <Button variant="ghost" icon="play" onPress={() => void run("sbx.start", { id: sandbox.id })} disabled={read(busy)}>
                Start
              </Button>
            )}
            <Button variant="ghost" icon="delete" onPress={() => void run("sbx.remove", { id: sandbox.id })} disabled={read(busy)}>
              Delete
            </Button>
          </Row>
        </Row>
      ))}
    </Stack>
  );
}
