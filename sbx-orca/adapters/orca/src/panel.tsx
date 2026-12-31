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
  Stack,
  Text,
  type PanelContext,
} from "orca";
import type { SbxSandbox } from "./protocol";

interface LoginLink {
  url: string;
  sandboxId?: string;
}

const sandboxes = atom<readonly SbxSandbox[]>("sandboxes", [], { persist: "storage" });
const kitRefs = atom("kitRefs", "docker.io/docker/sbx-kit-shell:1.0.0", { persist: "storage" });
const ttlSeconds = atom("ttlSeconds", "3600", { persist: "storage" });
const runningCount = derived(
  () => read(sandboxes).filter((sandbox) => sandbox.status === "running").length,
);
const draft = atom("");
const tokenDraft = atom("");
const busy = atom(false);
const error = atom<string | null>(null);
const loggedIn = atom(false);
const tailscaleLogin = atom<LoginLink | null>(null);

function message(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

function openExternal(url: string): void {
  const guest = (globalThis as { orca?: { shell?: { openExternal?: (target: string) => void } } }).orca;
  if (guest?.shell?.openExternal) {
    guest.shell.openExternal(url);
  } else {
    set(error, `Open this URL in your browser: ${url}`);
  }
}

async function run(
  request: "sbx.token" | "sbx.refresh" | "sbx.create" | "sbx.start" | "sbx.stop" | "sbx.remove",
  input: unknown,
): Promise<boolean> {
  set(busy, true);
  set(error, null);
  try {
    await plugin.request(request, input);
    return true;
  } catch (cause) {
    set(error, message(cause));
    return false;
  } finally {
    set(busy, false);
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

async function useToken(): Promise<void> {
  const token = read(tokenDraft).trim();
  if (!token) {
    return;
  }
  if (await run("sbx.token", { token })) {
    set(tokenDraft, "");
    await run("sbx.refresh", {});
  }
}

export function setup(ctx: PanelContext): void {
  ctx.subscriptions.push(
    plugin.on("sbx.updated", ({ sandboxes: list }) => set(sandboxes, list)),
    plugin.on("sbx.dockerLoggedIn", () => {
      set(loggedIn, true);
      void run("sbx.refresh", {});
    }),
    plugin.on("sbx.dockerLoginRequired", ({ reason }) => {
      set(loggedIn, false);
      if (reason) {
        set(error, reason);
      }
    }),
    plugin.on("sbx.tailscaleLogin", ({ url, sandboxId }) => set(tailscaleLogin, { url, sandboxId })),
  );
  void run("sbx.refresh", {});
}

export default function Panel() {
  const tsLogin = read(tailscaleLogin);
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
      {!read(loggedIn) ? (
        <Stack gap="xs">
          <Text>Docker access token (memory only, never saved):</Text>
          <Row gap="xs">
            <Input
              label="Docker access token"
              labelHidden
              placeholder="Token"
              value={read(tokenDraft)}
              onChange={(value) => set(tokenDraft, value)}
              onSubmit={() => void useToken()}
            />
            <Button icon="check" onPress={() => void useToken()} disabled={read(busy) || !read(tokenDraft).trim()}>
              Use token
            </Button>
          </Row>
        </Stack>
      ) : null}
      {tsLogin ? (
        <Stack gap="xs">
          <Badge tone="warning">Tailscale login needed</Badge>
          <Button variant="ghost" icon="open-external" onPress={() => openExternal(tsLogin.url)}>
            Approve Tailscale login
          </Button>
          <Text>One-time browser approval for this sandbox. No credentials are stored.</Text>
        </Stack>
      ) : null}
      {read(error) ? <Text tone="error">{read(error)}</Text> : null}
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
        <Text>No sandboxes yet. Provide a Docker token, then create one above.</Text>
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
