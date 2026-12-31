import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv from "ajv";
import { parse } from "yaml";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const schemaRoot = join(root, "scripts", "schema");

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
console.log("all kits valid");
