import { Badge, Button, read, Row, Stack, Text } from "orca";
import { runRequest } from "./panel-actions";
import { panelState } from "./panel-state";
import type { SbxSandbox } from "./protocol";

function SandboxRow({ sandbox }: { readonly sandbox: SbxSandbox }) {
  return (
    <Row justify="between">
      <Stack gap="xs">
        <Text>{sandbox.displayName ?? sandbox.id}</Text>
        <Badge tone={sandbox.status === "running" ? "success" : "accent"}>{sandbox.status}</Badge>
      </Stack>
      <Row gap="xs">
        {sandbox.status === "running" ? (
          <Button variant="ghost" icon="stop" onPress={() => void runRequest("sbx.stop", { id: sandbox.id })} disabled={read(panelState.busy)}>
            Stop
          </Button>
        ) : (
          <Button variant="ghost" icon="play" onPress={() => void runRequest("sbx.start", { id: sandbox.id })} disabled={read(panelState.busy)}>
            Start
          </Button>
        )}
        <Button variant="ghost" icon="delete" onPress={() => void runRequest("sbx.remove", { id: sandbox.id })} disabled={read(panelState.busy)}>
          Delete
        </Button>
      </Row>
    </Row>
  );
}

export function SandboxList() {
  const sandboxes = read(panelState.sandboxes);
  return (
    <Stack gap="md">
      {sandboxes.length === 0 ? (
        <Text>No sandboxes yet. Open Settings to save the Docker login, then create one.</Text>
      ) : null}
      {sandboxes.map((sandbox) => <SandboxRow key={sandbox.id} sandbox={sandbox} />)}
    </Stack>
  );
}
