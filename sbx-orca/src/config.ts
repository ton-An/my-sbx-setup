export interface SbxConfig {
  kitRefs: string[];
  ttlSeconds: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): SbxConfig {
  const kitRefs = (env.SBX_KIT_REFS ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
  if (kitRefs.length === 0) {
    throw new Error("missing required environment variable SBX_KIT_REFS (comma-separated, base workload first)");
  }

  const ttlRaw = env.SBX_TTL_SECONDS ?? "3600";
  const ttlSeconds = Number(ttlRaw);
  if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
    throw new Error(`SBX_TTL_SECONDS must be a positive integer, got "${ttlRaw}"`);
  }

  return { kitRefs, ttlSeconds };
}
