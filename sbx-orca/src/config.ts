export interface SbxConfig {
  tailnet: string;
  kitRefs: string[];
  ttlSeconds: number;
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
    throw new Error("missing required environment variable SBX_KIT_REFS (comma-separated, base workload first)");
  }

  return {
    tailnet: env.TAILNET ?? "-",
    kitRefs,
    ttlSeconds,
  };
}
