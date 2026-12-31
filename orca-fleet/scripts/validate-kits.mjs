import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv from "ajv";
import { parse } from "yaml";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SCHEMA_REPO = "docker/sandbox-kit-spec";
const SCHEMA_REF = "a09a310bee80ce8d680437a04e5c0f0c889403f6";
const cacheDir = join(root, "node_modules", ".cache", "orca-fleet-schema", SCHEMA_REF);

async function fetchJson(url) {
  const headers = {};
  if (process.env.GH_TOKEN) {
    headers.authorization = `Bearer ${process.env.GH_TOKEN}`;
  }
  const response = await fetch(url, { headers });
  if (!response.ok) {
    throw new Error(`fetch failed: HTTP ${response.status} for ${url}`);
  }
  return response;
}

async function ensureSchema() {
  if (existsSync(join(cacheDir, "kit.schema.json"))) {
    return cacheDir;
  }
  const treeResponse = await fetchJson(
    `https://api.github.com/repos/${SCHEMA_REPO}/git/trees/${SCHEMA_REF}?recursive=1`,
  );
  const tree = await treeResponse.json();
  for (const item of tree.tree) {
    if (!item.path.startsWith("schema/") || !item.path.endsWith(".schema.json")) continue;
    const response = await fetchJson(
      `https://raw.githubusercontent.com/${SCHEMA_REPO}/${SCHEMA_REF}/${item.path}`,
    );
    const dest = join(cacheDir, item.path.slice("schema/".length));
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, Buffer.from(await response.arrayBuffer()));
  }
  return cacheDir;
}

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      yield* walk(path);
    } else if (entry.name.endsWith(".schema.json")) {
      yield path;
    }
  }
}

const schemaRoot = await ensureSchema();
const ajv = new Ajv({ allErrors: true, strict: false, validateFormats: false });
for (const file of walk(schemaRoot)) {
  const key = relative(schemaRoot, file).split(sep).join("/");
  ajv.addSchema(JSON.parse(readFileSync(file, "utf8")), key);
}
const validate = ajv.getSchema("kit.schema.json");
if (!validate) {
  throw new Error("root kit.schema.json not registered");
}

const kitsDir = join(root, "kits");
let failures = 0;

for (const entry of readdirSync(kitsDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const file = join(kitsDir, entry.name, `${entry.name}.yaml`);
  let doc;
  try {
    doc = parse(readFileSync(file, "utf8"));
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${file}: YAML parse error: ${error.message}`);
    continue;
  }
  if (validate(doc)) {
    console.log(`OK   ${file}`);
  } else {
    failures += 1;
    console.error(`FAIL ${file}`);
    for (const error of validate.errors ?? []) {
      console.error(`  ${error.instancePath} ${error.message}`);
    }
  }
}

if (failures > 0) {
  console.error(`${failures} kit(s) failed validation`);
  process.exit(1);
}
console.log(`all kits valid (schema ${SCHEMA_REF.slice(0, 7)} from ${SCHEMA_REPO}, cached under node_modules/.cache)`);
