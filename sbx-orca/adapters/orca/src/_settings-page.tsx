import {
  Button,
  Card,
  Field,
  Heading,
  Input,
  read,
  Row,
  set,
  Spinner,
  Stack,
  Text,
} from "orca";
import { clearAuth, saveAuth } from "./panel-actions";
import { DEFAULT_TAILSCALE_TAG } from "../../../src/tags.js";
import {
  canSaveAuth,
  isPending,
  kitRefsError,
  panelState,
  ttlError,
} from "./panel-state";

export function SettingsPage() {
  const status = read(panelState.authStatus);
  const kitRefsMessage = read(kitRefsError);
  const ttlMessage = read(ttlError);
  const saving = isPending("save");
  const clearing = isPending("clear");
  return (
    <Stack gap="md">
      <Row gap="sm" align="center">
        <Button
          variant="ghost"
          size="sm"
          onPress={() => set(panelState.page, "sandboxes")}
        >
          ← Back
        </Button>
        <Heading>Settings</Heading>
      </Row>
      <Card
        title="Login"
        description="Long-lived credentials stay in Orca's OS-keyring-encrypted secret store. Only short-lived tokens are held in memory."
      >
        <Stack gap="sm">
          {status === null ? (
            <Row gap="xs" align="center">
              <Spinner label="Loading credential status" labelHidden />
              <Text muted size="sm">Loading credential status…</Text>
            </Row>
          ) : null}
          {status?.protection === "unavailable" ? (
            <Text tone="danger" size="sm">Orca's OS keyring is unavailable. Unlock it before saving credentials.</Text>
          ) : null}
          <Field label="Docker username">
            <Input
              label="Docker username"
              labelHidden
              value={read(panelState.dockerUsername)}
              onChange={(value) => set(panelState.dockerUsername, value)}
            />
          </Field>
          <Field
            label="Docker PAT"
            description="Use a PAT with sandbox:use and Repo Read-only, not your account password."
          >
            <Input
              label="Docker PAT"
              labelHidden
              type="password"
              placeholder={status?.dockerConfigured ? "Saved; enter to replace" : "Enter PAT"}
              value={read(panelState.dockerPat)}
              onChange={(value) => set(panelState.dockerPat, value)}
            />
          </Field>
          <Field label="Tailnet" description="Leave blank to use the default tailnet.">
            <Input
              label="Tailnet"
              labelHidden
              placeholder="Default tailnet"
              value={read(panelState.tailnet)}
              onChange={(value) => set(panelState.tailnet, value)}
            />
          </Field>
          <Field
            label="Tailscale tag"
            description={`Tag for the sandbox auth keys; the OAuth client must be scoped to it. Leave blank for ${DEFAULT_TAILSCALE_TAG}.`}
          >
            <Input
              label="Tailscale tag"
              labelHidden
              placeholder={DEFAULT_TAILSCALE_TAG}
              value={read(panelState.tailscaleTag)}
              onChange={(value) => set(panelState.tailscaleTag, value)}
            />
          </Field>
          <Field label="Tailscale OAuth client ID">
            <Input
              label="Tailscale OAuth client ID"
              labelHidden
              value={read(panelState.tailscaleClientId)}
              onChange={(value) => set(panelState.tailscaleClientId, value)}
            />
          </Field>
          <Field
            label="Tailscale OAuth client secret"
            description="Requires auth_keys write scoped to the Tailscale tag above."
          >
            <Input
              label="Tailscale OAuth client secret"
              labelHidden
              type="password"
              placeholder={status?.tailscaleConfigured ? "Saved; enter to replace" : "Enter client secret"}
              value={read(panelState.tailscaleClientSecret)}
              onChange={(value) => set(panelState.tailscaleClientSecret, value)}
            />
          </Field>
          {read(panelState.confirmClear) ? (
            <Stack gap="xs">
              <Text tone="danger" size="sm">Remove both saved credentials? This cannot be undone.</Text>
              {clearing ? (
                <Row gap="xs" align="center">
                  <Spinner label="Clearing credentials" labelHidden />
                  <Text muted size="sm">Clearing credentials…</Text>
                </Row>
              ) : (
                <Row gap="xs" wrap>
                  <Button variant="ghost" onPress={() => set(panelState.confirmClear, false)} disabled={saving}>
                    Cancel
                  </Button>
                  <Button tone="danger" icon="delete" onPress={() => void clearAuth()} disabled={saving}>
                    Confirm clear
                  </Button>
                </Row>
              )}
            </Stack>
          ) : saving ? (
            <Row gap="xs" align="center">
              <Spinner label="Saving credentials" labelHidden />
              <Text muted size="sm">Saving credentials…</Text>
            </Row>
          ) : (
            <Row gap="xs" wrap>
              <Button
                icon="check"
                onPress={() => void saveAuth()}
                disabled={!read(canSaveAuth)}
              >
                Save credentials
              </Button>
              {status?.dockerConfigured || status?.tailscaleConfigured ? (
                <Button
                  variant="ghost"
                  tone="danger"
                  icon="delete"
                  onPress={() => set(panelState.confirmClear, true)}
                >
                  Clear saved credentials
                </Button>
              ) : null}
            </Row>
          )}
        </Stack>
      </Card>
      <Card title="Sandbox defaults" description="Applied when creating a sandbox.">
        <Stack gap="sm">
          <Field
            label="Kit references"
            description="Comma-separated or one per line; list the base workload first."
            error={kitRefsMessage ?? undefined}
          >
            <Input
              label="Kit references"
              labelHidden
              invalid={Boolean(kitRefsMessage)}
              value={read(panelState.kitRefs)}
              onChange={(value) => set(panelState.kitRefs, value)}
            />
          </Field>
          <Field
            label="TTL (seconds)"
            description="Default: 3600 (one hour)."
            error={ttlMessage ?? undefined}
          >
            <Input
              label="TTL (seconds)"
              labelHidden
              invalid={Boolean(ttlMessage)}
              value={read(panelState.ttlSeconds)}
              onChange={(value) => set(panelState.ttlSeconds, value)}
            />
          </Field>
        </Stack>
      </Card>
    </Stack>
  );
}
