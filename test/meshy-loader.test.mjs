import test from "node:test";
import assert from "node:assert/strict";

test("Meshy WASM loader initializes and rejects a truncated input", async () => {
  globalThis.location = { href: new URL("../chrome-extension/sandbox.html", import.meta.url).href };
  const { decodeMeshy } = await import("../chrome-extension/meshy-decoder.js");
  await assert.rejects(decodeMeshy(new Uint8Array([1, 2, 3]).buffer), /File too small/i);
});
