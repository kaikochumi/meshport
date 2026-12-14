import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  decodeTripo,
  describeModel,
  extractTextures,
  readGlb,
} from "../chrome-extension/sandbox.js";
import "../chrome-extension/shared.js";

const sourcePath = process.env.MESHPORT_TEST_MESHY_FILE;
const glbPath = process.env.MESHPORT_TEST_MESHY_GLB;
const asArrayBuffer = (bytes) =>
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);

test("a real Meshy viewer file decodes to a valid GLB", { skip: !sourcePath }, async () => {
  globalThis.location = { href: new URL("../chrome-extension/sandbox.html", import.meta.url).href };
  const { decodeMeshy } = await import("../chrome-extension/meshy-decoder.js");
  const source = await readFile(sourcePath);
  const output = await decodeMeshy(asArrayBuffer(source));
  const json = globalThis.meshportValidateGlb(new Uint8Array(output));
  assert.ok(json.meshes?.length, "decoded GLB must contain a mesh");
});

test(
  "a real downloaded Meshy GLB retains geometry and embedded textures",
  { skip: !glbPath },
  async () => {
    const source = await readFile(glbPath);
    const json = globalThis.meshportValidateGlb(source);
    assert.ok(json.meshes?.length, "GLB must contain a mesh");
    const glb = await decodeTripo(asArrayBuffer(source), "meshy-fixture", { cache: false });
    const parsed = readGlb(glb);
    const stats = describeModel(parsed.json);
    assert.ok(stats.triangles > 0, "GLB must contain triangles");
    const images = parsed.json.images || [];
    if (images.length) {
      const textures = extractTextures(parsed.json, parsed.bin, "fixture");
      assert.ok(textures.length > 0, "embedded textures must be extractable");
    }
  },
);
