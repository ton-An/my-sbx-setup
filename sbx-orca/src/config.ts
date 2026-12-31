export interface SbxConfig {
  dockerUsername: string;
  dockerPat: string;
  tailscaleClientId: string;
  tailscaleClientSecret: string;
  tailnet: string;
  kitRefs: string[];
  ttlSeconds: number;
}

function required(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name];
  if (!value) {
    throw new Error(`missing required environment variable ${name}; see .env.example`);
  }
  return value;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): SbxConfig {
  const ttlRaw = env.SBX_TTL_SECONDS ?? "21600";
  const ttlSeconds = Number.parseInt(ttlRaw, 10);
  if (!Number.isFinite(ttlSeconds) || ttlSeconds <= 0) {
    throw new Error(`SBX_TTL_SECONDS must be a positive integer, got "${ttlRaw}"`);
  }

  const kitRefs = (env.SBX_KIT_REFS ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
  if (kitRefs.length === 0) {
    throw new Error("missing required environment variable SBX_KIT_REFS (comma-separated, base workload first); see .env.example");
  }

  return {
    dockerUsername: required(env, "DOCKER_USERNAME"),
    dockerPat: required(env, "DOCKER_PAT"),
    tailscaleClientId: required(env, "TAILSCALE_OAUTH_CLIENT_ID"),
    tailscaleClientSecret: required(env, "TAILSCALE_OAUTH_CLIENT_SECRET"),
    tailnet: required(env, "TAILNET"),
    kitRefs,
    ttlSeconds,
  };
}
