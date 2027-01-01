import { Badge, Button, EmptyState, Field, Input, read, Row, set, Spinner, Stack, Text } from "orca";
import { pairSandbox, removeSandbox, startSandbox, stopSandbox } from "./panel-actions";
import { isPending, OPERATION_MESSAGES, panelState } from "./panel-state";
import type { SbxSandbox } from "./protocol";

const ROW_ACTIONS = ["start", "stop", "remove", "pair"] as const;

function SandboxRow({ sandbox }: { readonly sandbox: SbxSandbox }) {
  const operation = read(panelState.operations)[sandbox.id];
  const pendingKind = ROW_ACTIONS.find((kind) => isPending(kind, sandbox.id));
  const statusMessage = operation?.message ?? (pendingKind ? OPERATION_MESSAGES[pendingKind] : null);
  const pairingLink = read(panelState.pairingLinks)[sandbox.id];
  return (
    <Stack gap="xs">
      <Row justify="between" align="center" gap="sm" wrap>
        <Stack gap="xs">
          <Text>{sandbox.displayName ?? sandbox.id}</Text>
          <Badge tone={sandbox.status === "running" ? "success" : "accent"}>{sandbox.status}</Badge>
        </Stack>
        {statusMessage ? (
          <Row gap="xs" align="center">
            <Spinner label={statusMessage} labelHidden />
            <Text muted size="sm">{statusMessage}</Text>
          </Row>
        ) : read(panelState.pendingDelete) === sandbox.id ? (
          <Stack gap="xs">
            <Text tone="danger" size="sm">Delete this sandbox? This cannot be undone.</Text>
            <Row gap="xs" wrap>
              <Button variant="ghost" onPress={() => set(panelState.pendingDelete, null)}>
                Cancel
              </Button>
              <Button tone="danger" icon="delete" onPress={() => void removeSandbox(sandbox.id)}>
                Confirm delete
              </Button>
            </Row>
          </Stack>
        ) : (
          <Row gap="xs" wrap>
            <Button variant="ghost" icon="link" onPress={() => void pairSandbox(sandbox.id)}>
              Pair
            </Button>
            {sandbox.status === "running" ? (
              <Button variant="ghost" icon="stop" onPress={() => void stopSandbox(sandbox.id)}>
                Stop
              </Button>
            ) : (
              <Button variant="ghost" icon="play" onPress={() => void startSandbox(sandbox.id)}>
                Start
              </Button>
            )}
            <Button variant="ghost" tone="danger" icon="delete" onPress={() => set(panelState.pendingDelete, sandbox.id)}>
              Delete
            </Button>
          </Row>
        )}
      </Row>
      {pairingLink ? (
        <Field
          label="Pairing link"
          description="Paste in Orca: Settings → Remote Orca Servers → Add Server."
        >
          <Input label="Pairing link" labelHidden value={pairingLink} />
        </Field>
      ) : null}
    </Stack>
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
