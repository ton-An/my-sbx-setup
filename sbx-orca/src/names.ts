export function sanitizeHostname(name: string): string {
  const hostname = name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "-")
    .replace(/^-+/, "")
    .slice(0, 20)
    .replace(/-+$/, "");
  return hostname || "sandbox";
}
