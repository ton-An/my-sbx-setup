import assert from "node:assert/strict";
import test from "node:test";
import { parseKitRef, parseKitRefs } from "../src/kits.js";

test("parses a Docker Hub reference with tag", () => {
  assert.deepEqual(parseKitRef("docker.io/acme/fleet-set:latest"), {
    ref: "docker.io/acme/fleet-set:latest",
    args: {},
  });
});

test("parses a registry with port", () => {
  assert.equal(parseKitRef("localhost:5000/ns/img:1.0.0").ref, "localhost:5000/ns/img:1.0.0");
});

test("accepts an oci:// prefix", () => {
  assert.equal(parseKitRef("oci://ghcr.io/acme/kit:1.2.3").ref, "oci://ghcr.io/acme/kit:1.2.3");
});

test("keeps create-time args", () => {
  assert.deepEqual(parseKitRef("docker.io/acme/kit:1", { version: "1.4.327" }).args, { version: "1.4.327" });
});

test("rejects invalid references", () => {
  assert.throws(() => parseKitRef(""));
  assert.throws(() => parseKitRef("not a ref"));
  assert.throws(() => parseKitRef("docker.io/OnlyUpper"));
  assert.throws(() => parseKitRef("docker.io"));
});

test("requires at least one kit", () => {
  assert.throws(() => parseKitRefs([]));
});

test("parses an ordered list, base workload first", () => {
  const refs = parseKitRefs(["docker.io/acme/shell:1", "docker.io/acme/orca-server:1"]);
  assert.equal(refs.length, 2);
  assert.equal(refs[0]?.ref, "docker.io/acme/shell:1");
});
