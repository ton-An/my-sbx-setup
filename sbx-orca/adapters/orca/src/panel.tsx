import {
  Badge,
  Button,
  Card,
  Field,
  Heading,
  Input,
  read,
  Row,
  set,
  Stack,
  Text,
} from "orca";
import { SandboxList } from "./_sandbox-list";
import { SettingsPage } from "./_settings-page";
import { createSandbox, openExternal, runRequest } from "./panel-actions";
import { canCreate, panelState, runningCount } from "./panel-state";

export { setupPanel as setup } from "./panel-setup";

function SandboxPage() {
  const status = read(panelState.authStatus);
  const loginUrl = read(panelState.tailscaleLogin);
  return (
    <Stack gap="md">
      <Row justify="between" align="center">
        <Heading>SBX Orca</Heading>
        <Row gap="xs" wrap>
          <Badge tone="accent">{read(runningCount)} running</Badge>
          <Button variant="ghost" icon="settings" onPress={() => set(panelState.page, "settings")}>
            Settings
          </Button>
          <Button variant="ghost" icon="refresh" onPress={() => void runRequest("sbx.refresh", {})} disabled={read(panelState.busy)}>
            Refresh
          </Button>
        </Row>
      </Row>
      {status ? (
        <Row gap="xs" wrap>
          <Badge tone={status.dockerConfigured ? "success" : "warning"}>
            Docker {status.dockerConfigured ? "configured" : "not configured"}
          </Badge>
          <Badge tone={status.tailscaleConfigured ? "success" : "accent"}>
            Tailscale {status.tailscaleConfigured ? "automatic join" : "manual login"}
          </Badge>
          {read(panelState.tailscaleConnected) ? <Badge tone="success">Tailscale connected</Badge> : null}
        </Row>
      ) : (
        <Text muted size="sm">Loading credential status…</Text>
      )}
      {loginUrl ? (
        <Card
          title="Tailscale login required"
          description="Automatic join is not configured. Approve the login or add OAuth credentials in Settings."
        >
          <Button variant="ghost" icon="open-external" onPress={() => openExternal(loginUrl)}>
            Open Tailscale login
          </Button>
        </Card>
      ) : null}
      <Field
        label="Sandbox name"
        description={status && !status.dockerConfigured ? "Save Docker credentials in Settings to create a sandbox." : undefined}
      >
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
      <SandboxList />
    </Stack>
  );
}

export default function Panel() {
  return (
    <Stack gap="md">
      {read(panelState.page) === "settings" ? <SettingsPage /> : <SandboxPage />}
      {read(panelState.error) ? <Text tone="danger">{read(panelState.error)}</Text> : null}
    </Stack>
  );
}
