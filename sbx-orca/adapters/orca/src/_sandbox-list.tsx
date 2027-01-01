import { Badge, Button, EmptyState, read, Row, set, Stack, Text } from "orca";
import { removeSandbox, runRequest } from "./panel-actions";
import { panelState } from "./panel-state";
import type { SbxSandbox } from "./protocol";

function SandboxRow({ sandbox }: { readonly sandbox: SbxSandbox }) {
  return (
    <Row justify="between" align="center" gap="sm" wrap>
      <Stack gap="xs">
        <Text>{sandbox.displayName ?? sandbox.id}</Text>
        <Badge tone={sandbox.status === "running" ? "success" : "accent"}>{sandbox.status}</Badge>
      </Stack>
      {read(panelState.pendingDelete) === sandbox.id ? (
        <Stack gap="xs">
          <Text tone="danger" size="sm">Delete this sandbox? This cannot be undone.</Text>
          <Row gap="xs" wrap>
            <Button variant="ghost" onPress={() => set(panelState.pendingDelete, null)} disabled={read(panelState.busy)}>
              Cancel
            </Button>
            <Button tone="danger" icon="delete" onPress={() => void removeSandbox(sandbox.id)} disabled={read(panelState.busy)}>
              Confirm delete
            </Button>
          </Row>
        </Stack>
      ) : (
        <Row gap="xs" wrap>
          {sandbox.status === "running" ? (
            <Button variant="ghost" icon="stop" onPress={() => void runRequest("sbx.stop", { id: sandbox.id })} disabled={read(panelState.busy)}>
              Stop
            </Button>
          ) : (
            <Button variant="ghost" icon="play" onPress={() => void runRequest("sbx.start", { id: sandbox.id })} disabled={read(panelState.busy)}>
              Start
            </Button>
          )}
          <Button variant="ghost" tone="danger" icon="delete" onPress={() => set(panelState.pendingDelete, sandbox.id)} disabled={read(panelState.busy)}>
            Delete
          </Button>
        </Row>
      )}
    </Row>
  );
}

export function SandboxList() {
  const sandboxes = read(panelState.sandboxes);
  return (
    <Stack gap="sm">
      {sandboxes.length === 0 ? (
        <EmptyState
          icon="cloud"
          title="No sandboxes"
          description="Open Settings to save credentials, then create one."
        />
      ) : null}
      {sandboxes.map((sandbox) => <SandboxRow key={sandbox.id} sandbox={sandbox} />)}
    </Stack>
  );
}
