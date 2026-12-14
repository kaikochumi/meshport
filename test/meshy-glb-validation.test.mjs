import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../chrome-extension/shared.js";
const cube = readFileSync(new URL("./fixtures/cube.glb", import.meta.url));
test("validates an actual GLB and reads its asset metadata", () => {
  const json = globalThis.meshportValidateGlb(cube);
  assert.equal(json.asset.version, "2.0");
  assert.ok(json.meshes.length);
});
test("rejects truncated, malformed and invalid JSON chunks", () => {
  assert.throws(() => globalThis.meshportValidateGlb(cube.subarray(0, cube.length - 1)), /length/i);
  const invalid = Uint8Array.from(cube);
  new DataView(invalid.buffer).setUint32(12, invalid.length, true);
  assert.throws(() => globalThis.meshportValidateGlb(invalid), /chunk length/i);
  const badJson = Uint8Array.from(cube);
  badJson[20] = 0x3f;
  assert.throws(() => globalThis.meshportValidateGlb(badJson), /JSON/i);
});
