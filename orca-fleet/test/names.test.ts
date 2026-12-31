import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeHostname } from "../src/names.js";

test("lowercases and replaces invalid characters with dashes", () => {
  assert.equal(sanitizeHostname("My Project!"), "my-project");
});

test("strips leading dashes", () => {
  assert.equal(sanitizeHostname("--foo"), "foo");
});

test("truncates to 20 characters", () => {
  assert.equal(sanitizeHostname("abcdefghijklmnopqrstuvwxyz"), "abcdefghijklmnopqrst");
});

test("strips trailing dashes after truncation", () => {
  assert.equal(sanitizeHostname("abcdefghijklmnopqrst---"), "abcdefghijklmnopqrst");
  assert.equal(sanitizeHostname("abcdefghijklmnopqrs-"), "abcdefghijklmnopqrs");
});

test("falls back for undefined and empty names", () => {
  assert.equal(sanitizeHostname(undefined), "sandbox");
  assert.equal(sanitizeHostname(""), "sandbox");
});

test("falls back when nothing valid remains", () => {
  assert.equal(sanitizeHostname("!!!"), "sandbox");
});

test("accepts a custom fallback", () => {
  assert.equal(sanitizeHostname(undefined, "node"), "node");
});
