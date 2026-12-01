import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import "../chrome-extension/local-source.js";
import "../chrome-extension/export-queue.js";

const { validateGlbFile, readGlbFile, resultFiles, fetchRodinResults } = globalThis.MeshportLocalSource;
const uuid = "12345678-1234-1234-1234-123456789abc";

test("local import validates the binary header and accepts a real compressed GLB", async () => {
  const bytes = await readFile(new URL("./fixtures/cube-meshopt.glb", import.meta.url));
  const file = new File([bytes], "cube.glb");
  await validateGlbFile(file);
  assert.deepEqual(new Uint8Array(await readGlbFile(file)), new Uint8Array(bytes));
  await assert.rejects(validateGlbFile(new File([bytes], "cube.txt")), /GLB/);
  await assert.rejects(validateGlbFile(new File([bytes.subarray(0, 20)], "cube.glb")), /header/);
  await assert.rejects(validateGlbFile({ name: "huge.glb", size: 513 * 1024 * 1024 }), /512 MB/);
});

test("Rodin results require HTTPS and a valid filename", () => {
  assert.deepEqual(resultFiles({ list: [
    { name: "../model.glb", url: "https://example.com/result.glb?key=secret" },
    { name: "invalid.glb", url: "http://example.com/result.glb" },
    { name: "..", url: "https://example.com/unknown" },
    { name: "invalid.glb", url: "https://user:pass@example.com/file.glb" },
  ] }), [{ name: "model.glb", url: "https://example.com/result.glb?key=secret" }]);
  assert.throws(() => resultFiles({ error: "NO_SUCH_TASK" }), /authorize/);
  assert.throws(() => resultFiles({}), /unexpected/);
});

test("Rodin sends only the documented authenticated task request", async () => {
  const results = await fetchRodinResults("test-key", uuid, async (url, options) => {
    assert.equal(url, "https://api.hyper3d.com/api/v2/download");
    assert.equal(options.method, "POST");
    assert.equal(options.headers.Authorization, "Bearer test-key");
    assert.equal(options.credentials, "omit");
    assert.equal(options.redirect, "error");
    assert.deepEqual(JSON.parse(options.body), { task_uuid: uuid });
    return { ok: true, json: async () => ({ list: [{ name: "mesh.glb", url: "https://example.com/mesh.glb" }] }) };
  });
  assert.equal(results[0].name, "mesh.glb");
  await assert.rejects(fetchRodinResults("test-key", "bad-id", () => assert.fail()), /UUID/);
  await assert.rejects(fetchRodinResults("test-key", uuid, async () => ({ ok: false, status: 401 })), /401/);
});

test("queue restores the local source and the original texture preference", () => {
  const { createExportQueue } = globalThis.MeshportExportQueue;
  const first = createExportQueue();
  first.add([{ key: "one", name: "Model", platform: "local", format: "obj", png: false }]);
  const restored = createExportQueue();
  restored.restore(first.snapshot().items);
  assert.equal(restored.snapshot().items[0].platform, "local");
  assert.equal(restored.snapshot().items[0].png, false);
});
