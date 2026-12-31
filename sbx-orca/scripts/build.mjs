import { build } from "esbuild";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = join(root, "adapters/orca/dist");

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

const shared = {
  absWorkingDir: root,
  bundle: true,
  format: "esm",
  legalComments: "eof",
  minify: false,
  logLevel: "info",
  tsconfig: join(root, "tsconfig.json"),
};

await Promise.all([
  build({
    ...shared,
    entryPoints: [join(root, "adapters/orca/worker/main.ts")],
    outfile: join(output, "worker.mjs"),
    platform: "node",
    target: "node20",
    banner: {
      js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
    },
    external: ["orca", "orca/*", "bufferutil", "utf-8-validate"],
  }),
  build({
    ...shared,
    entryPoints: [join(root, "adapters/orca/src/panel.tsx")],
    outfile: join(output, "panel.mjs"),
    platform: "browser",
    target: "es2022",
    jsx: "automatic",
    jsxImportSource: "orca",
    external: ["orca", "orca/*"],
  }),
]);

const readPackage = async (path) => JSON.parse(await readFile(join(root, "node_modules", path, "package.json"), "utf8"));
const sdk = await readPackage("@docker/sandbox-sdk");
const ws = await readPackage("ws");
const wsLicense = await readFile(join(root, "node_modules/ws/LICENSE"), "utf8");
const notices = `@docker/sandbox-sdk ${sdk.version}
Repository: https://github.com/docker/public-api
Package: sdk/typescript

ws ${ws.version}
License: ${ws.license}

${wsLicense}`;
await writeFile(join(output, "third-party-notices.txt"), notices);
