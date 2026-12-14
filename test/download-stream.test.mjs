import test from "node:test";
import assert from "node:assert/strict";
import "../chrome-extension/shared.js";
function response(chunks, length) {
  return {
    headers: { get: () => (length == null ? null : String(length)) },
    body: new ReadableStream({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(Uint8Array.from(chunk));
        controller.close();
      },
    }),
  };
}
test("reads a known-size response and reports progress", async () => {
  const progress = [];
  const data = await globalThis.meshportReadResponse(response([[1, 2], [3]], 3), 8, (a, b) =>
    progress.push([a, b]),
  );
  assert.deepEqual([...new Uint8Array(data)], [1, 2, 3]);
  assert.deepEqual(progress, [
    [2, 3],
    [3, 3],
  ]);
});
test("handles missing and inaccurate content lengths", async () => {
  for (const size of [null, 1, 7]) {
    const data = await globalThis.meshportReadResponse(response([[1, 2], [3]], size), 8);
    assert.deepEqual([...new Uint8Array(data)], [1, 2, 3]);
  }
});
test("rejects oversized declared and streamed responses", async () => {
  await assert.rejects(globalThis.meshportReadResponse(response([[1]], 9), 8), /exceeds/);
  await assert.rejects(
    globalThis.meshportReadResponse(response([[1, 2], [3]], null), 2),
    /exceeds/,
  );
});
