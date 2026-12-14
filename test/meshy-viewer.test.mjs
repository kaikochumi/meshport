import test from "node:test";
import assert from "node:assert/strict";
import "../chrome-extension/meshy-viewer.js";

const A = "11111111-2222-3333-4444-555555555555";
const B = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
const request = (name, startTime) => ({ name, startTime });
const task = (id, at) => request(`https://www.meshy.ai/meshyd-api/web/v1/tasks/${id}/status`, at);
const viewer = (name, at) => request(`https://assets.meshy.ai/${name}.meshy`, at);

test("uses a resource containing the complete task id", () => {
  const source = viewer(`models/${A}`, 5);
  assert.equal(globalThis.meshportViewerForTask([task(B, 1), source], A), source.name);
  assert.equal(globalThis.meshportViewerForTask([viewer(`f${A}`, 5)], A), "");
});
test("matches known viewer identity and updates the signed URL", () => {
  const old = `https://assets.meshy.ai/opaque.meshy?sig=old`;
  const latest = request(`https://assets.meshy.ai/opaque.meshy?sig=new`, 4);
  assert.equal(globalThis.meshportViewerForTask([viewer("other", 3), latest], A, old), latest.name);
  assert.equal(globalThis.meshportViewerForTask([task(A, 1), viewer("other", 3)], A, old), "");
  assert.equal(
    globalThis.meshportViewerForTask(
      [task(A, 1), viewer("other", 3)],
      A,
      "https://assets.meshy.ai/known.glb",
    ),
    "",
  );
});
test("uses a single recent resource after the current task opened", () => {
  const source = viewer("asset", 5);
  assert.equal(globalThis.meshportViewerForTask([task(A, 2), source], A), source.name);
  assert.equal(globalThis.meshportViewerForTask([task(A, 2), source], B), "");
  assert.equal(globalThis.meshportViewerForTask([task(A, 2), viewer("late", 30003)], A), "");
});
test("rejects earlier resources, ambiguous assets, and competing tasks", () => {
  assert.equal(globalThis.meshportViewerForTask([viewer("old", 1), task(A, 2)], A), "");
  assert.equal(
    globalThis.meshportViewerForTask([task(A, 2), viewer("one", 3), viewer("two", 4)], A),
    "",
  );
  assert.equal(
    globalThis.meshportViewerForTask([task(A, 1), task(B, 2), viewer("asset", 3)], A),
    "",
  );
  assert.equal(
    globalThis.meshportViewerForTask([task(A, 2), task(B, 2), viewer("asset", 3)], A),
    "",
  );
});
test("ignores forged task URLs and missing resource timing", () => {
  const forged = request(`https://other.example/meshyd-api/web/v1/tasks/${A}/status`, 1);
  assert.equal(globalThis.meshportViewerForTask([forged, viewer("asset", 2)], A), "");
  assert.equal(
    globalThis.meshportViewerForTask([task(A, 1), { name: viewer("asset", 2).name }], A),
    "",
  );
});
test("uses the latest signed URL for the same resource path", () => {
  const old = request(`https://assets.meshy.ai/${A}.meshy?sig=old`, 3);
  const latest = request(`https://assets.meshy.ai/${A}.meshy?sig=new`, 4);
  assert.equal(globalThis.meshportViewerForTask([old, latest], A), latest.name);
});
test("only accepts HTTPS viewer assets", () => {
  assert.equal(globalThis.meshportViewerUrl("http://assets.meshy.ai/model.meshy"), "");
  assert.equal(globalThis.meshportViewerUrl("https://assets.meshy.ai/model.glb"), "");
  assert.equal(
    globalThis.meshportViewerUrl("https://assets.meshy.ai/misc/cdn-models/xyz"),
    "https://assets.meshy.ai/misc/cdn-models/xyz",
  );
});
