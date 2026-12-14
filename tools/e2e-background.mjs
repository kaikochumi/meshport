/* global queue, backgroundQueue */
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const extension = fileURLToPath(new URL("../chrome-extension/", import.meta.url));
const fixture = readFileSync(new URL("../test/fixtures/cube-meshopt.glb", import.meta.url));
const edge =
  process.env.MESHPORT_EDGE_PATH ||
  [
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/microsoft-edge",
  ].find(existsSync);
if (!edge) throw new Error("Set MESHPORT_EDGE_PATH to the Edge executable.");
const downloads = mkdtempSync(path.join(tmpdir(), "meshport-background-downloads-"));
const browser = await puppeteer.launch({
  executablePath: edge,
  headless: true,
  args: [
    `--disable-extensions-except=${extension}`,
    `--load-extension=${extension}`,
    "--disable-features=DisableLoadExtensionCommandLineSwitch",
    `--user-data-dir=${mkdtempSync(path.join(tmpdir(), "meshport-background-profile-"))}`,
  ],
});
try {
  await browser
    .defaultBrowserContext()
    .setDownloadBehavior({ policy: "allow", downloadPath: downloads });
  const workerTarget = await browser.waitForTarget(
    (target) => target.type() === "service_worker" && target.url().includes("background.js"),
    { timeout: 20000 },
  );
  const worker = await workerTarget.worker();
  const extensionId = new URL(workerTarget.url()).host;
  await worker.evaluate(() =>
    chrome.offscreen.createDocument({
      url: "queue-host.html",
      reasons: ["BLOBS"],
      justification: "Exercise background downloads.",
    }),
  );
  const hostTarget = await browser.waitForTarget(
    (target) => target.url().endsWith("/queue-host.html"),
    { timeout: 10000 },
  );
  const cdp = await hostTarget.createCDPSession();
  await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "https://assets.meshy.ai/*" }] });
  let releaseFirst;
  const firstRequest = new Promise((resolve) => {
    releaseFirst = resolve;
  });
  let intercepted = 0;
  cdp.on("Fetch.requestPaused", ({ requestId, request }) => {
    intercepted += 1;
    if (intercepted === 1) releaseFirst(requestId);
    else
      void fulfill(
        requestId,
        request.url.includes("broken.meshy") ? Buffer.from([1, 2, 3]) : fixture,
      );
  });
  async function fulfill(requestId, data = fixture) {
    await cdp.send("Fetch.fulfillRequest", {
      requestId,
      responseCode: 200,
      responseHeaders: [
        { name: "Content-Type", value: "model/gltf-binary" },
        { name: "Content-Length", value: String(data.length) },
      ],
      body: data.toString("base64"),
    });
  }
  const page = await browser.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html`, { waitUntil: "load" });
  const granted = await page.evaluate(() =>
    chrome.permissions.contains({ origins: ["https://unrelated.example/*"] }),
  );
  assert.equal(granted, false, "unrelated origins must not be preauthorized");
  const entries = ["one", "two"].map((name, index) => ({
    key: name,
    name,
    platform: "meshy",
    entry: {
      kind: "meshy",
      projectId: `11111111-2222-3333-4444-55555555555${index}`,
      url: `https://assets.meshy.ai/${name}.glb`,
    },
  }));
  await page.evaluate((items) => {
    chrome.runtime
      .sendMessage({ type: "queue-command", action: "add-and-start", items })
      .catch(() => {});
  }, entries);
  await page.close();
  let timer;
  const blocked = await Promise.race([
    firstRequest,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("Model fetch did not start.")), 15000);
    }),
  ]);
  clearTimeout(timer);
  const reopened = await browser.newPage();
  await reopened.goto(`chrome-extension://${extensionId}/popup.html`, { waitUntil: "load" });
  await reopened.waitForFunction(() => queue?.snapshot().summary.processing === 1, {
    timeout: 10000,
  });
  await reopened.close();
  await fulfill(blocked);
  let state;
  for (let i = 0; i < 150; i++) {
    state = await worker.evaluate(() => backgroundQueue.snapshot());
    if (!state.running) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(state.running, false, "background queue should finish");
  assert.deepEqual(
    state.items.map((item) => item.status),
    ["completed", "completed"],
  );
  const downloaded = readdirSync(downloads);
  assert.equal(downloaded.length, 2);
  for (const file of downloaded)
    assert.deepEqual(readFileSync(path.join(downloads, file)), fixture);
  assert.deepEqual(
    state.items.map((item) => item.savedAs),
    ["one.glb", "two.glb"],
  );
  const finalPage = await browser.newPage();
  await finalPage.goto(`chrome-extension://${extensionId}/popup.html`, { waitUntil: "load" });
  await finalPage.waitForFunction(() => queue?.snapshot().summary.completed === 2, {
    timeout: 10000,
  });
  await finalPage.evaluate(async () => {
    await chrome.runtime.sendMessage({
      type: "queue-command",
      action: "add",
      items: [
        {
          key: "external",
          name: "external",
          platform: "meshy",
          entry: {
            projectId: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
            url: "https://unrelated.example/model.meshy",
          },
        },
      ],
    });
    await chrome.runtime.sendMessage({ type: "queue-command", action: "start" });
  });
  await finalPage.waitForFunction(
    () =>
      queue?.snapshot().items.some((item) => item.key === "external" && item.status === "failed"),
    { timeout: 10000 },
  );
  const failure = await finalPage.evaluate(() =>
    queue.snapshot().items.find((item) => item.key === "external"),
  );
  assert.equal(failure.entry.requiredOrigin, "https://unrelated.example/*");
  assert.match(failure.detail, /Allow access/);
  await finalPage.evaluate(() =>
    chrome.runtime.sendMessage({
      type: "queue-command",
      action: "add-and-start",
      items: [
        {
          key: "broken",
          name: "broken",
          platform: "meshy",
          entry: {
            projectId: "bbbbbbbb-cccc-dddd-eeee-ffffffffffff",
            url: "https://assets.meshy.ai/broken.meshy",
          },
        },
      ],
    }),
  );
  await finalPage.waitForFunction(
    () => queue?.snapshot().items.some((item) => item.key === "broken" && item.status === "failed"),
    { timeout: 20000 },
  );
  const broken = await finalPage.evaluate(() =>
    queue.snapshot().items.find((item) => item.key === "broken"),
  );
  assert.match(broken.detail, /file too small/i);
  assert.equal(readdirSync(downloads).length, 2, "invalid encrypted files must not be saved");
  console.log(
    "PASS: popup closed during download; queue finished; optional host permission requested only when needed.",
  );
} finally {
  await browser.close();
}
