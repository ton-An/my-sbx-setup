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
import {
  clearAuth,
  createSandbox,
  openExternal,
  runRequest,
  saveAuth,
} from "./panel-actions";
import {
  canCreate,
  canSaveAuth,
  panelState,
  runningCount,
} from "./panel-state";

export { setupPanel as setup } from "./panel-setup";

export default function Panel() {
  const status = read(panelState.authStatus);
  const loginUrl = read(panelState.tailscaleLogin);
  return (
    <Stack gap="md">
      <Row justify="between">
        <Heading>SBX Orca</Heading>
        <Row gap="xs">
          <Badge tone="accent">{read(runningCount)} running</Badge>
          <Button variant="ghost" icon="refresh" onPress={() => void runRequest("sbx.refresh", {})} disabled={read(panelState.busy)}>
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
          value={read(panelState.dockerUsername)}
          onChange={(value) => set(panelState.dockerUsername, value)}
        />
        <Input
          label="Docker PAT (not your account password)"
          type="password"
          placeholder={status?.dockerConfigured ? "Saved; enter to replace" : "PAT with sandbox:use"}
          value={read(panelState.dockerPat)}
          onChange={(value) => set(panelState.dockerPat, value)}
        />
        <Input
          label="Tailnet (or - for the default)"
          value={read(panelState.tailnet)}
          onChange={(value) => set(panelState.tailnet, value)}
        />
        <Input
          label="Tailscale OAuth client ID"
          value={read(panelState.tailscaleClientId)}
          onChange={(value) => set(panelState.tailscaleClientId, value)}
        />
        <Input
          label="Tailscale OAuth client secret"
          type="password"
          placeholder={status?.tailscaleConfigured ? "Saved; enter to replace" : "auth_keys write + tag:sandbox"}
          value={read(panelState.tailscaleClientSecret)}
          onChange={(value) => set(panelState.tailscaleClientSecret, value)}
        />
        <Row gap="xs">
          <Button
            icon="check"
            onPress={() => void saveAuth()}
            disabled={!read(canSaveAuth)}
          >
            Save login
          </Button>
          {status?.dockerConfigured || status?.tailscaleConfigured ? (
            <Button variant="ghost" icon="delete" onPress={() => void clearAuth()} disabled={read(panelState.busy)}>
              Clear saved login
            </Button>
          ) : null}
        </Row>
      </Stack>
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
      {read(panelState.error) ? <Text tone="danger">{read(panelState.error)}</Text> : null}
      <Input
        label="Kit references (comma-separated, base workload first)"
        value={read(panelState.kitRefs)}
        onChange={(value) => set(panelState.kitRefs, value)}
      />
      <Input
        label="TTL in seconds (default: 3600 = one hour)"
        value={read(panelState.ttlSeconds)}
        onChange={(value) => set(panelState.ttlSeconds, value)}
      />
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
