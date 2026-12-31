import {
  atom,
  Badge,
  Button,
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
import type { FleetSandbox } from "./protocol";

const sandboxes = atom<readonly FleetSandbox[]>([]);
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
    const { sandboxes: list } = await plugin.request("fleet.list", {});
    set(sandboxes, list);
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
    await plugin.request("fleet.create", { name });
    set(draft, "");
    await refresh();
  } catch (cause) {
    set(error, message(cause));
    set(busy, false);
  }
}

async function act(id: string, request: "fleet.start" | "fleet.stop" | "fleet.remove"): Promise<void> {
  set(busy, true);
  set(error, null);
  try {
    await plugin.request(request, { id });
    await refresh();
  } catch (cause) {
    set(error, message(cause));
    set(busy, false);
  }
}

export function setup(ctx: PanelContext): void {
  void ctx;
  void refresh();
}

export default function Panel() {
  return (
    <Stack gap="md">
      <Row justify="between">
        <Heading>Sandbox Fleet</Heading>
        <Button variant="ghost" icon="refresh" onPress={() => void refresh()} disabled={read(busy)}>
          Refresh
        </Button>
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
              <Button variant="ghost" icon="stop" onPress={() => void act(sandbox.id, "fleet.stop")} disabled={read(busy)}>
                Stop
              </Button>
            ) : (
              <Button variant="ghost" icon="play" onPress={() => void act(sandbox.id, "fleet.start")} disabled={read(busy)}>
                Start
              </Button>
            )}
            <Button variant="ghost" icon="delete" onPress={() => void act(sandbox.id, "fleet.remove")} disabled={read(busy)}>
              Delete
            </Button>
          </Row>
        </Row>
      ))}
    </Stack>
  );
}
