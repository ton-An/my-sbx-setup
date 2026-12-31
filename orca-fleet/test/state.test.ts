import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { FleetState } from "../src/state.js";

async function tempFile(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "fleet-state-"));
  return join(dir, "state", "fleet.json");
}

test("list returns empty array when the file does not exist", async () => {
  const state = new FleetState(await tempFile());
  assert.deepEqual(await state.list(), []);
});

test("upsert inserts and then updates, preserving createdAt", async () => {
  const file = await tempFile();
  const state = new FleetState(file);
  const created = await state.upsert({
    id: "sbx_1",
    name: "folio",
    kitRefs: ["docker.io/acme/fleet-set:latest"],
    status: "running",
    createdAt: "2026-12-31T00:00:00.000Z",
  });
  assert.equal(created.createdAt, "2026-12-31T00:00:00.000Z");

  await new Promise((resolve) => setTimeout(resolve, 5));
  const updated = await state.upsert({
    id: "sbx_1",
    name: "folio",
    kitRefs: ["docker.io/acme/fleet-set:latest"],
    status: "stopped",
  });
  assert.equal(updated.status, "stopped");
  assert.equal(updated.createdAt, "2026-12-31T00:00:00.000Z");
  assert.equal((await state.list()).length, 1);
});

test("remove deletes the record", async () => {
  const state = new FleetState(await tempFile());
  await state.upsert({ id: "sbx_1", name: "a", kitRefs: ["docker.io/acme/k:1"], status: "running" });
  await state.upsert({ id: "sbx_2", name: "b", kitRefs: ["docker.io/acme/k:1"], status: "running" });
  await state.remove("sbx_1");
  const records = await state.list();
  assert.equal(records.length, 1);
  assert.equal(records[0]?.id, "sbx_2");
});

test("writes JSON with owner-only permissions and no leftover temp files", async () => {
  const file = await tempFile();
  const state = new FleetState(file);
  await state.upsert({ id: "sbx_1", name: "a", kitRefs: ["docker.io/acme/k:1"], status: "running" });

  const mode = (await stat(file)).mode & 0o777;
  assert.equal(mode, 0o600);

  const parsed = JSON.parse(await readFile(file, "utf8")) as unknown[];
  assert.equal(parsed.length, 1);

  const leftovers = (await readdir(join(file, ".."))).filter((entry) => entry.endsWith(".tmp"));
  assert.deepEqual(leftovers, []);
});
