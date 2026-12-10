import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function collectPages(node, out = []) {
  if (Array.isArray(node)) {
    for (const item of node) {
      if (typeof item === "string") out.push(item);
      else collectPages(item, out);
    }
  } else if (node && typeof node === "object") {
    for (const val of Object.values(node)) collectPages(val, out);
  }
  return out;
}

test("docs.json is valid, prioritizes OpenMic-v2.json, and every navigation page exists", () => {
  const docsJson = JSON.parse(fs.readFileSync(path.join(ROOT, "docs.json"), "utf8"));
  assert.equal(docsJson.openapi?.[0], "OpenMic-v2.json", "OpenMic-v2.json must be listed before legacy OpenMic.json");

  for (const spec of docsJson.openapi ?? []) {
    const parsed = JSON.parse(fs.readFileSync(path.join(ROOT, spec), "utf8"));
    assert.ok(parsed.openapi && parsed.paths, `${spec} must be a valid OpenAPI document`);
  }

  const pages = collectPages(docsJson.navigation?.tabs ?? []);
  assert.ok(pages.includes("quickstart"), "Get Started navigation must include quickstart");
  for (const page of pages) {
    assert.ok(fs.existsSync(path.join(ROOT, `${page}.mdx`)), `Missing navigation target: ${page}.mdx`);
  }
});

test("quickstart.mdx documents OpenMic API v2 and contains zero Mintlify starter boilerplate", () => {
  const quickstart = fs.readFileSync(path.join(ROOT, "quickstart.mdx"), "utf8");
  assert.doesNotMatch(
    quickstart,
    /Start building awesome documentation|npm i -g mintlify|dashboard\.mintlify\.com/i,
    "quickstart.mdx must not contain unedited Mintlify starter boilerplate",
  );
  assert.match(quickstart, /https:\/\/api\.openmic\.ai\/v2\/whoami/);
  assert.match(quickstart, /https:\/\/api\.openmic\.ai\/v2\/agents/);
  assert.match(quickstart, /@openmic\/web-sdk/);
  assert.equal(fs.existsSync(path.join(ROOT, "development.mdx")), false, "Mintlify starter development.mdx must stay removed");
});
