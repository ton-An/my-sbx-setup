import {
  Button,
  Heading,
  Input,
  read,
  Row,
  set,
  Stack,
  Text,
} from "orca";
import { clearAuth, saveAuth } from "./panel-actions";
import { canSaveAuth, panelState } from "./panel-state";

export function SettingsPage() {
  const status = read(panelState.authStatus);
  return (
    <Stack gap="md">
      <Row justify="between">
        <Heading>Settings</Heading>
        <Button variant="ghost" onPress={() => set(panelState.page, "sandboxes")}>
          Back
        </Button>
      </Row>
      <Stack gap="xs">
        <Heading level={2}>Login</Heading>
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
      <Stack gap="xs">
        <Heading level={2}>Sandbox defaults</Heading>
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
      </Stack>
    </Stack>
  );
}
