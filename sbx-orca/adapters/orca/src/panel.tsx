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

const sandboxes = atom<readonly SbxSandbox[]>("sandboxes", [], { persist: "storage" });
const runningCount = derived(
  () => read(sandboxes).filter((sandbox) => sandbox.status === "running").length,
);
const draft = atom("");
const busy = atom(false);
const error = atom<string | null>(null);

function message(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

async function refresh(): Promise<void> {
  set(busy, true);
  set(error, null);
  try {
    await plugin.request("sbx.refresh", {});
  } catch (cause) {
    set(error, message(cause));
  } finally {
    set(busy, false);
  }
}

async function create(): Promise<void> {
  const name = read(draft).trim();
  if (!name) {
    return;
  }
  set(busy, true);
  set(error, null);
  try {
    await plugin.request("sbx.create", { name });
    set(draft, "");
  } catch (cause) {
    set(error, message(cause));
  } finally {
    set(busy, false);
  }
}

async function act(id: string, request: "sbx.start" | "sbx.stop" | "sbx.remove"): Promise<void> {
  set(busy, true);
  set(error, null);
  try {
    await plugin.request(request, { id });
  } catch (cause) {
    set(error, message(cause));
  } finally {
    set(busy, false);
  }
}

export function setup(ctx: PanelContext): void {
  ctx.subscriptions.push(
    plugin.on("sbx.updated", ({ sandboxes: list }) => set(sandboxes, list)),
  );
  void refresh();
}

export default function Panel() {
  return (
    <Stack gap="md">
      <Row justify="between">
        <Heading>SBX Orca</Heading>
        <Row gap="xs">
          <Badge tone="accent">{read(runningCount)} running</Badge>
          <Button variant="ghost" icon="refresh" onPress={() => void refresh()} disabled={read(busy)}>
            Refresh
          </Button>
        </Row>
      </Row>
      {read(error) ? <Text tone="error">{read(error)}</Text> : null}
      <Row gap="xs">
        <Input
          label="Sandbox name"
          labelHidden
          placeholder="my-sandbox"
          value={read(draft)}
          onChange={(value) => set(draft, value)}
          onSubmit={() => void create()}
        />
        <Button icon="add" onPress={() => void create()} disabled={read(busy) || !read(draft).trim()}>
          Create
        </Button>
      </Row>
      {read(sandboxes).length === 0 ? (
        <Text>No sandboxes yet. Create one above; it joins your tailnet with an ephemeral key.</Text>
      ) : null}
      {read(sandboxes).map((sandbox) => (
        <Row key={sandbox.id} justify="between">
          <Stack gap="xs">
            <Text>{sandbox.displayName ?? sandbox.id}</Text>
            <Badge tone={sandbox.status === "running" ? "success" : "accent"}>{sandbox.status}</Badge>
          </Stack>
          <Row gap="xs">
            {sandbox.status === "running" ? (
              <Button variant="ghost" icon="stop" onPress={() => void act(sandbox.id, "sbx.stop")} disabled={read(busy)}>
                Stop
              </Button>
            ) : (
              <Button variant="ghost" icon="play" onPress={() => void act(sandbox.id, "sbx.start")} disabled={read(busy)}>
                Start
              </Button>
            )}
            <Button variant="ghost" icon="delete" onPress={() => void act(sandbox.id, "sbx.remove")} disabled={read(busy)}>
              Delete
            </Button>
          </Row>
        </Row>
      ))}
    </Stack>
  );
}
