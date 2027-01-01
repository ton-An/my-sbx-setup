import {
  Badge,
  Button,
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
import {
  createSandbox,
  openExternal,
  runRequest,
} from "./panel-actions";
import {
  canCreate,
  panelState,
  runningCount,
} from "./panel-state";

export { setupPanel as setup } from "./panel-setup";

function SandboxPage() {
  const status = read(panelState.authStatus);
  const loginUrl = read(panelState.tailscaleLogin);
  return (
    <Stack gap="md">
      <Row justify="between">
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
      <Row gap="xs" wrap>
        <Badge tone={status?.dockerConfigured ? "success" : "warning"}>
          Docker {status?.dockerConfigured ? "saved" : "required"}
        </Badge>
        <Badge tone={status?.tailscaleConfigured ? "success" : "accent"}>
          Tailscale {status?.tailscaleConfigured ? "automatic" : "manual fallback"}
        </Badge>
      </Row>
      {loginUrl ? (
        <Stack gap="xs">
          <Badge tone="warning">Tailscale manual login needed</Badge>
          <Button variant="ghost" icon="open-external" onPress={() => openExternal(loginUrl)}>
            Approve Tailscale login
          </Button>
          <Text>Manual fallback only. Configure the Tailscale OAuth client for automatic join.</Text>
        </Stack>
      ) : null}
      {read(panelState.tailscaleConnected) ? <Badge tone="success">Tailscale connected automatically</Badge> : null}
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
