import { existsSync } from "node:fs";
import { loadConfig } from "../../src/config.js";
import type { FleetConfig } from "../../src/config.js";

export function loadEnv(): void {
  const path = new URL("../.env", import.meta.url);
  if (existsSync(path)) {
    process.loadEnvFile(path);
  }
}

export function spikeConfig(): FleetConfig {
  loadEnv();
  return loadConfig();
}

export function log(step: string, message: string): void {
  console.log(`[${step}] ${message}`);
}
