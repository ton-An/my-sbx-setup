export interface SbxConfig {
  kitRefs: string[];
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): SbxConfig {
  const kitRefs = (env.SBX_KIT_REFS ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
  if (kitRefs.length === 0) {
    throw new Error("missing required environment variable SBX_KIT_REFS (comma-separated, base workload first)");
  }

  return { kitRefs };
}
