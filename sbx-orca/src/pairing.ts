import type { SbxClient } from "./client.js";

const TAILSCALE_SOCKET = "/var/run/tailscale/tailscaled.sock";
const ORCA_IDE = "/home/agent/.local/bin/orca-ide";
const SERVE_PORT = 6768;
const ADDRESS_PATTERN = /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?:\d{2,5}$/;
const PAIRING_URL_PATTERN = /orca:\/\/pair\?code=[A-Za-z0-9_-]+/;

export async function mintPairingLink(
  client: SbxClient,
  id: string,
  signal?: AbortSignal,
): Promise<string> {
  const status = await client.exec({
    id,
    cmd: ["tailscale", `--socket=${TAILSCALE_SOCKET}`, "status", "--json"],
    signal,
  });
  if (status.exitCode !== 0) {
    throw new Error("Tailscale is not running in this sandbox");
  }
  const dnsName = readDnsName(status.stdout);
  if (!dnsName) {
    throw new Error("The sandbox has no Tailscale name yet");
  }
  const address = `${dnsName}:${SERVE_PORT}`;
  if (!ADDRESS_PATTERN.test(address)) {
    throw new Error(`Unexpected Tailscale name: ${dnsName}`);
  }
  const result = await client.exec({
    id,
    cmd: ["sh", "-c", `HOME=/home/agent ${ORCA_IDE} pair --address ${address} --json`],
    user: "agent",
    signal,
  });
  const pairingUrl = extractPairingUrl(result.stdout);
  if (result.exitCode !== 0 || !pairingUrl) {
    const detail = `${result.stderr}${result.stdout}`
      .replace(PAIRING_URL_PATTERN, "<redacted>")
      .trim()
      .slice(0, 300);
    throw new Error(`Pairing failed (exit ${result.exitCode})${detail ? `: ${detail}` : ""}`);
  }
  return pairingUrl;
}

function readDnsName(stdout: string): string | undefined {
  try {
    const status = JSON.parse(stdout) as { Self?: { DNSName?: string } };
    const name = status.Self?.DNSName?.replace(/\.$/, "");
    return name ? name : undefined;
  } catch {
    return undefined;
  }
}

function extractPairingUrl(stdout: string): string | null {
  try {
    const parsed = JSON.parse(stdout) as {
      result?: { pairingUrl?: unknown };
      pairingUrl?: unknown;
    };
    const url = parsed.result?.pairingUrl ?? parsed.pairingUrl;
    if (typeof url === "string" && url.startsWith("orca://pair")) {
      return url;
    }
  } catch {}
  return PAIRING_URL_PATTERN.exec(stdout)?.[0] ?? null;
}
