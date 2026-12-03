import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("./[id]/export/route.ts", import.meta.url), "utf8");

test("session export forwards the encoded session id and download options to Rust", () => {
  assert.match(source, /sessions\/\$\{encodeURIComponent\(id\)\}\/export/);
  assert.match(source, /target.search = new URL\(req.url\).search/);
  assert.match(source, /status: response.status, headers: response.headers/);
});
