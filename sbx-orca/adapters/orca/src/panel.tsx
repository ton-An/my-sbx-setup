import {
  Button,
  Callout,
  Field,
  Heading,
  IconButton,
  Input,
  read,
  Row,
  set,
  Spinner,
  Stack,
  Text,
} from "orca";
import { SandboxList } from "./_sandbox-list";
import { SettingsPage } from "./_settings-page";
import { createSandbox, refreshSandboxes } from "./panel-actions";
import { canCreate, createStatus, isPending, panelState, runningCount } from "./panel-state";

export { setupPanel as setup } from "./panel-setup";

function SandboxPage() {
  const status = read(panelState.authStatus);
  const running = read(runningCount);
  const refreshing = isPending("refresh");
  const creating = read(createStatus);
  return (
    <Stack gap="md">
      <Row justify="between" align="center" gap="sm">
        <Row gap="sm" align="center">
          <Heading>SBX Orca</Heading>
          {running > 0 ? (
            <Text muted size="sm">
              {running} running
            </Text>
          ) : null}
        </Row>
        <Row gap="xs" align="center">
          {refreshing ? <Spinner label="Refreshing sandboxes" labelHidden /> : null}
          <IconButton
            icon="refresh"
            label="Refresh"
            tooltip="Refresh now"
            variant="ghost"
            size="sm"
            onPress={() => void refreshSandboxes()}
            disabled={refreshing}
          />
          <IconButton
            icon="settings"
            label="Settings"
            tooltip="Settings"
            variant="ghost"
            size="sm"
            onPress={() => set(panelState.page, "settings")}
          />
        </Row>
      </Row>
      {status === null ? (
        <Row gap="xs" align="center">
          <Spinner label="Loading credential status" labelHidden />
          <Text muted size="sm">Loading credential status…</Text>
        </Row>
      ) : null}
      {status && !status.dockerConfigured ? (
        <Callout tone="warning" icon="warning" title="Docker not configured">
          Save your Docker credentials in Settings to create and manage sandboxes.
        </Callout>
      ) : null}
      <Field label="Sandbox name">
        <Row gap="xs">
          <Input
            label="Sandbox name"
            labelHidden
            placeholder="my-sandbox"
            value={read(panelState.sandboxName)}
            onChange={(value) => set(panelState.sandboxName, value)}
            onSubmit={() => void createSandbox()}
          />
          <Button
            icon="add"
            onPress={() => void createSandbox()}
            disabled={!read(canCreate)}
          >
            Create
          </Button>
        </Row>
      </Field>
      {creating ? (
        <Row gap="xs" align="center">
          <Spinner label={creating} labelHidden />
          <Text muted size="sm">{creating}</Text>
        </Row>
      ) : null}
      <SandboxList />
    </Stack>
  );
}

export default function Panel() {
  return (
    <Stack gap="md">
      {read(panelState.error) ? (
        <Callout tone="danger" icon="error">{read(panelState.error)}</Callout>
      ) : null}
      {read(panelState.page) === "settings" ? <SettingsPage /> : <SandboxPage />}
    </Stack>
  );
}
