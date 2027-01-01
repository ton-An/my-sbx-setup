export const DEFAULT_TAILSCALE_TAG = "tag:ai-sandbox";

export function normalizeTag(value: string | undefined): string {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) {
    return DEFAULT_TAILSCALE_TAG;
  }
  return trimmed.startsWith("tag:") ? trimmed : `tag:${trimmed}`;
}
