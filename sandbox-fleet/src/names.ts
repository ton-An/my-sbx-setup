export function sanitizeHostname(name: string | undefined, fallback = "sandbox"): string {
  if (!name) {
    return fallback;
  }
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "-")
    .replace(/^-+/, "")
    .slice(0, 20)
    .replace(/-+$/, "");
  return cleaned.length > 0 ? cleaned : fallback;
}
