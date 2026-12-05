// Drives a real browser through both platforms: the Tripo library, the
// Meshy library scan, the platform round trip, a Meshy batch of models that
// were never opened, and a queued batch of Tripo models with search,
// selection, sorting and persisted queue state.
import puppeteer from "puppeteer-core";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const EXT = fileURLToPath(new URL("../chrome-extension/", import.meta.url));
const FIXTURE_GLB = readFileSync(new URL("../test/fixtures/cube-meshopt.glb", import.meta.url));
const FIXTURE_FBX = Buffer.from("Kaydara FBX Binary  \0\x1a\0audit fixture", "binary");
let nativeFbx = false;
const EDGE =
  process.env.MESHPORT_EDGE_PATH ||
  [
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/microsoft-edge",
    "/usr/bin/microsoft-edge-stable",
  ].find((candidate) => existsSync(candidate));
if (!EDGE || !existsSync(EDGE)) {
  throw new Error("Microsoft Edge was not found. Set MESHPORT_EDGE_PATH to its executable path.");
}
// Optional visual audit: MESHPORT_SHOTS=<folder> saves one full-page capture
// per UI state the test reaches.
const SHOT_DIR = process.env.MESHPORT_SHOTS || "";
const IMAGE_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

const MODELS = [
  {
    id: "ad7cfcb4-92d8-4be0-a90f-2f8d64afa111",
    name: "Street Van",
    created: "2026-11-15T10:00:00Z",
  },
  { id: "5c1e9a72-8f43-4d61-b2a0-7e9c3f18d644", name: "Avocado", created: "2026-11-14T09:00:00Z" },
];

const server = createServer((request, response) => {
  if (request.url?.match(/^\/(cover\/[\w-]+|meshy-preview[\w-]*)\.png$/)) {
    response.writeHead(200, {
      "content-type": "image/png",
      "cache-control": "no-store",
      // The popup fetches the Meshy preview from its own origin, so the
      // image answers CORS instead of relying on an <img> tag.
      "access-control-allow-origin": "*",
    });
    response.end(IMAGE_PNG);
    return;
  }
  response.writeHead(404).end("missing");
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const coverBase = `http://127.0.0.1:${server.address().port}`;

function projectFor(model) {
  return {
    id: model.id,
    project_name: model.name,
    create_time: model.created,
    cover_image_object: [
      { sizes: [{ width: 512, height: 512, url: `${coverBase}/cover/${model.id}.png` }] },
    ],
    type: "model",
  };
}

function apiBody(url) {
  const parsed = new URL(url);
  if (parsed.pathname === "/v2/studio/assets/v2") {
    return { code: 0, data: { projects: MODELS.map(projectFor), total: MODELS.length } };
  }
  const detail = parsed.pathname.match(/^\/v2\/studio\/project\/detail\/v3\/(.+)$/);
  if (detail) {
    const id = decodeURIComponent(detail[1]);
    return {
      code: 0,
      data: {
        id,
        project_name: MODELS.find((model) => model.id === id)?.name,
        model_url: `https://tripo-data.rg1.data.tripo3d.com/2026/11/15/tripo-studio/tripo_pbr_model_${id}_meshopt.${nativeFbx ? "fbx" : "glb"}?X-Amz-Signature=test`,
      },
    };
  }
  return { code: 404, message: "Unknown endpoint" };
}

// A fake Meshy workspace with two finished models. The list carries each
// signed link under the phase that produced it, exactly like the real answer:
// one under result.autoUv and one under result.texture. The status endpoint
// answers 401 because it needs the workspace bearer token, which the extension
// must not need for models whose link is already in the library answer.
const MESHY_TASK_ID = "01a1e2b0-1463-7714-9a83-ffb4421ba372";
const MESHY_TASK_2_ID = "02b2e2b0-1463-7714-9a83-ffb4421ba998";
const MESHY_TASK_3_ID = "03c3e2b0-1463-7714-9a83-ffb4421ba771";
const MESHY_GLB_URL = `https://assets.meshy.ai/3783bcf3/tasks/${MESHY_TASK_ID}/output/model.glb?Expires=1893456789&Signature=e2e`;
const MESHY_GLB_2_URL = `https://assets.meshy.ai/3783bcf3/tasks/${MESHY_TASK_2_ID}/output/model.glb?Expires=1893456789&Signature=e2e2`;
const MESHY_PREVIEW_URL = `${coverBase}/meshy-preview.png`;
const MESHY_PREVIEW_2_URL = `${coverBase}/meshy-preview-2.png`;
const MESHY_LIST_BODY = {
  code: "OK",
  requestId: "list",
  result: [
    {
      id: MESHY_TASK_ID,
      name: "Desolate Urban Road",
      status: "SUCCEEDED",
      phase: "auto-uv",
      faceCount: 123238,
      vertexCount: 61619,
      createdAt: 1794804552997,
      result: {
        previewUrl: MESHY_PREVIEW_URL,
        autoUv: { modelUrl: MESHY_GLB_URL },
      },
    },
    {
      id: MESHY_TASK_2_ID,
      name: "Rustbound Vent",
      status: "SUCCEEDED",
      phase: "texture",
      faceCount: 15267,
      vertexCount: 13840,
      createdAt: 1794804551997,
      result: {
        previewUrl: MESHY_PREVIEW_2_URL,
        texture: { modelUrl: MESHY_GLB_2_URL },
      },
    },
    {
      id: MESHY_TASK_3_ID,
      name: "Unloaded Shard",
      status: "SUCCEEDED",
      phase: "generate",
      faceCount: 8000,
      vertexCount: 4000,
      createdAt: 1794804550997,
      // This task never appeared in an authenticated answer, so neither the
      // page nor the direct list has a signed link for it.
      result: {},
    },
  ],
};
// The extension's own /v2/tasks call carries no bearer token, so the real API
// answers without the signed asset links. Only the workspace's authenticated
// list does. The scan must keep the links from the captured page answer.
const MESHY_LIST_BODY_NO_LINKS = {
  ...MESHY_LIST_BODY,
  result: MESHY_LIST_BODY.result.map(({ result, ...task }) => ({
    ...task,
    result: result?.previewUrl ? { previewUrl: result.previewUrl } : {},
  })),
};
const MESHY_HTML = `<!doctype html><html><head><title>Meshy</title></head><body><h1>Workspace</h1><script>
(async () => {
  const id = "${MESHY_TASK_ID}";
  const device = "e2e0f6c8-5d5d-4a11-9c1d-000000000001";
  localStorage.setItem("meshy_device_id", device);
  const headers = { "X-Device-Id": device, Authorization: "Bearer e2e-page" };
  try { await fetch("/meshyd-api/web/v2/tasks/" + id + "/open", { headers }); } catch {}
  try { await fetch("/meshyd-api/web/v2/tasks?excludeWorkspace=true&pageNum=1&pageSize=50", { headers }); } catch {}
  window.__meshportMockReady = true;
})();
</script></body></html>`;

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: true,
  protocolTimeout: 300000,
  args: [
    `--disable-extensions-except=${EXT}`,
    `--load-extension=${EXT}`,
    "--disable-features=DisableLoadExtensionCommandLineSwitch",
    "--no-first-run",
    "--no-default-browser-check",
    `--user-data-dir=${mkdtempSync(path.join(tmpdir(), "edge-meshport-platform-"))}`,
  ],
});
const downloadDir = mkdtempSync(path.join(tmpdir(), "meshport-audit-downloads-"));
await browser
  .defaultBrowserContext()
  .setDownloadBehavior({ policy: "allow", downloadPath: downloadDir });

const target = await browser.waitForTarget(
  (item) => item.type() === "service_worker" && item.url().includes("background.js"),
  { timeout: 20000 },
);
const extensionId = new URL(target.url()).host;

const tripoPage = await browser.newPage();
await tripoPage.setRequestInterception(true);
tripoPage.on("request", (request) => {
  const url = request.url();
  try {
    if (request.method() === "OPTIONS" && url.startsWith("https://api.tripo3d.ai/")) {
      request.respond({
        status: 204,
        headers: {
          "access-control-allow-origin": "https://studio.tripo3d.ai",
          "access-control-allow-credentials": "true",
          "access-control-allow-methods": "GET,OPTIONS",
          "access-control-allow-headers": "*",
        },
      });
      return;
    }
    if (url.startsWith("https://api.tripo3d.ai/")) {
      request.respond({
        status: 200,
        contentType: "application/json",
        headers: {
          "access-control-allow-origin": "https://studio.tripo3d.ai",
          "access-control-allow-credentials": "true",
        },
        body: JSON.stringify(apiBody(url)),
      });
      return;
    }
    if (url === MESHY_GLB_URL) {
      request.respond({
        status: 200,
        contentType: "model/gltf-binary",
        body: FIXTURE_GLB,
      });
      return;
    }
    if (request.resourceType() === "document") {
      request.respond({
        status: 200,
        contentType: "text/html",
        body: "<!doctype html><html><head><title>Tripo Studio</title></head><body><h1>Studio</h1></body></html>",
      });
      return;
    }
    request.continue();
  } catch (error) {
    console.log("intercept error:", error.message);
  }
});
await tripoPage.goto("https://studio.tripo3d.ai/workspace", { waitUntil: "load" });
await new Promise((resolve) => setTimeout(resolve, 800));

const meshyPage = await browser.newPage();
let meshyDirectListCalls = 0;
await meshyPage.setRequestInterception(true);
meshyPage.on("request", (request) => {
  const url = request.url();
  try {
    const parsed = new URL(url);
    if (request.resourceType() === "document") {
      request.respond({ status: 200, contentType: "text/html", body: MESHY_HTML });
      return;
    }
    if (parsed.host === "www.meshy.ai" && parsed.pathname.startsWith("/meshyd-api/")) {
      // The real API answers 401 without the device id the app stamps on
      // every call, so the mock does too. This is what keeps the extension
      // honest about sending it.
      if (!(request.headers()["x-device-id"] || "").trim()) {
        request.respond({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ code: "FAIL", message: "missing device id" }),
        });
        return;
      }
      const statusMatch = parsed.pathname.match(/\/v1\/tasks\/([0-9a-f-]+)\/status$/);
      let body;
      if (statusMatch) {
        // The real status endpoint needs the workspace bearer token. Meshport
        // should never call it for a model whose link was in the list.
        request.respond({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ code: "FAIL", message: "missing bearer token" }),
        });
        return;
      }
      if (/\/v2\/tasks\/[0-9a-f-]+\/open$/.test(parsed.pathname))
        body = { code: "OK", requestId: "open", result: {} };
      else if (parsed.pathname === "/meshyd-api/web/v2/tasks") {
        const authorized = (request.headers()["authorization"] || "").trim();
        if (authorized) {
          body = MESHY_LIST_BODY;
        } else {
          meshyDirectListCalls += 1;
          body = MESHY_LIST_BODY_NO_LINKS;
        }
      } else body = { code: "FAIL", message: "Unknown endpoint" };
      request.respond({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
      return;
    }
    if (/^https:\/\/assets\.meshy\.ai\/.*\.glb(?:[?#]|$)/i.test(url)) {
      request.respond({ status: 200, contentType: "model/gltf-binary", body: FIXTURE_GLB });
      return;
    }
    request.continue();
  } catch (error) {
    console.log("meshy intercept error:", error.message);
  }
});
await meshyPage.goto("https://www.meshy.ai/pt-BR/workspace", { waitUntil: "load" });
await meshyPage.waitForFunction(() => window.__meshportMockReady === true, { timeout: 15000 });

const page = await browser.newPage();
// The popup downloads the models itself, so the fake Meshy and Tripo GLB
// links have to answer on this page too.
const TRIPO_GLB = /^https:\/\/tripo-data\.rg1\.data\.tripo3d\.com\/.*\.glb(?:[?#]|$)/i;
await page.setRequestInterception(true);
page.on("request", (request) => {
  if (/^https:\/\/tripo-data\.rg1\.data\.tripo3d\.com\/.*\.fbx(?:[?#]|$)/i.test(request.url())) {
    request.respond({ status: 200, contentType: "application/octet-stream", body: FIXTURE_FBX });
    return;
  }
  if (/^https:\/\/assets\.meshy\.ai\/.*\.glb(?:[?#]|$)/i.test(request.url())) {
    request.respond({ status: 200, contentType: "model/gltf-binary", body: FIXTURE_GLB });
    return;
  }
  if (TRIPO_GLB.test(request.url())) {
    request.respond({ status: 200, contentType: "model/gltf-binary", body: FIXTURE_GLB });
    return;
  }
  request.continue();
});
page.on("pageerror", (error) => console.log("popup error:", error.message));
await page.setViewport({ width: 380, height: 600, deviceScaleFactor: 2 });
await page.goto(`chrome-extension://${extensionId}/popup.html`, { waitUntil: "load" });

const problems = [];
const shot = async (name) => {
  if (!SHOT_DIR) return;
  mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`), fullPage: true });
};
const waitCards = () =>
  page.waitForFunction(() => document.querySelectorAll(".model").length >= 2, { timeout: 30000 });
const waitMeshyCard = () =>
  page.waitForFunction(
    () => document.querySelector(".model")?.textContent.includes("Desolate Urban Road"),
    { timeout: 30000 },
  );
const state = () =>
  page.evaluate(() => ({
    cards: document.querySelectorAll(".model").length,
    placeholder: document.querySelector("#links .empty")?.textContent || "",
    count: document.getElementById("model-count").textContent,
    status: document.getElementById("status").textContent,
    platform: localStorage.getItem("meshport/platform"),
  }));

// Tripo renders as before the platform switch existed.
await waitCards();
let now = await state();
console.log("tripo scan:", now);
if (now.cards < 2) problems.push("tripo cards missing");
if (
  (await page.$$eval(".platform", (buttons) =>
    buttons.map((button) => button.textContent.trim()).join(","),
  )) !== "Tripo,Meshy"
)
  problems.push("Unexpected provider selector");
if (now.platform !== "tripo" && now.platform !== null) problems.push(`platform ${now.platform}`);
await shot("01-tripo-list");
await page.evaluate(() => {
  const main = document.querySelector("main");
  const previous = main.style.scrollBehavior;
  main.style.scrollBehavior = "auto";
  main.scrollTop = main.scrollHeight;
  main.style.scrollBehavior = previous;
});
await shot("01b-tripo-bottom");
await page.evaluate(() => {
  const main = document.querySelector("main");
  const previous = main.style.scrollBehavior;
  main.style.scrollBehavior = "auto";
  main.scrollTop = 0;
  main.style.scrollBehavior = previous;
});

// Picking a model must survive a platform round trip.
await page.evaluate(() => document.querySelector(".model").click());
const pickedName = await page.evaluate(() => document.getElementById("base-name").value);
if (!pickedName) problems.push("picked model did not set the file name");
await shot("02-tripo-selected");

// Export presets persist the chosen format and texture conversion settings.
await page.click("#advanced-options > summary");
await page.select("#preset-select", "blender");
const blenderSettings = await page.evaluate(() => ({
  format: document.querySelector('input[name="format"]:checked')?.value,
  png: document.getElementById("png").checked,
}));
if (blenderSettings.format !== "obj" || !blenderSettings.png) {
  problems.push(`blender preset ${JSON.stringify(blenderSettings)}`);
}
await page.select("#preset-select", "web");
await page.type("#preset-name", "Browser review");
await page.click("#preset-save");
const savedPreset = await page.evaluate(() => ({
  selected: document.getElementById("preset-select").value,
  stored: JSON.parse(localStorage.getItem("meshport/export-presets/v1") || "[]"),
}));
if (
  !savedPreset.selected.startsWith("user-") ||
  savedPreset.stored.length !== 1 ||
  savedPreset.stored[0].format !== "glb"
) {
  problems.push(`custom preset ${JSON.stringify(savedPreset)}`);
}

// Preview rendering is done in the sandbox, and the first model must be
// available for rotation, zoom and reset without a conversion.
await page.click("#preview-open");
await page.waitForFunction(
  () => {
    const image = document.getElementById("preview-image");
    return (
      !document.getElementById("preview-panel").hidden &&
      image.src.startsWith("data:image/png;") &&
      image.naturalWidth > 0
    );
  },
  { timeout: 45000 },
);
await page.$eval("#preview-image", (image) => image.scrollIntoView({ block: "center" }));
const originalPreview = await page.$eval("#preview-image", (image) => image.src);
const bounds = await page.$eval("#preview-image", (image) => {
  const rect = image.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
});
await page.mouse.move(bounds.x, bounds.y);
await page.mouse.down();
await page.mouse.move(bounds.x + 85, bounds.y + 12, { steps: 6 });
await page.mouse.up();
await page.waitForFunction(
  (original) => document.getElementById("preview-image").src !== original,
  { timeout: 45000 },
  originalPreview,
);
await page.$eval("#preview-image", (image) =>
  image.dispatchEvent(new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true })),
);
await page.waitForFunction(
  (old) => document.getElementById("preview-image").src !== old,
  { timeout: 45000 },
  originalPreview,
);
await page.click("#preview-reset");
await page.waitForFunction(
  (original) => document.getElementById("preview-image").src === original,
  { timeout: 45000 },
  originalPreview,
);
await page.click("#preview-open");
if (!(await page.evaluate(() => document.getElementById("preview-panel").hidden))) {
  problems.push("preview did not close");
}
await shot("02b-preview");

// Save a Tripo-only preset and verify the fallback when switching platforms.
await page.select("#preset-select", "native");
const fbxPreset = await page.evaluate(() => {
  document.getElementById("preset-name").value = "Tripo original";
  document.getElementById("preset-save").click();
  return document.getElementById("preset-select").value;
});

// Switching to Meshy lists the whole library, not just the open model: two
// cards with real names, triangle counts, and the theme melts to violet.
await page.click("#platform-meshy");
if ((await page.$eval("#guide-title", (el) => el.textContent)) !== "How to use Meshy")
  problems.push("Meshy guide did not update");
await new Promise((resolve) => setTimeout(resolve, 600)); // the theme melt takes 350ms
await waitMeshyCard();
now = await state();
console.log("meshy scan:", now);
if (now.cards !== 3) problems.push(`meshy cards ${now.cards}`);
if (now.count !== "3") problems.push(`meshy count ${now.count}`);
if (!now.status.includes("3 models in your Meshy library"))
  problems.push(`meshy status: ${now.status}`);
if (now.platform !== "meshy") problems.push("platform not persisted");
// This scan must have exercised the linkless direct list; the export below
// only works if the captured page list kept its signed links.
if (!meshyDirectListCalls) problems.push("meshy direct list was not exercised");
const meshyCards = await page.evaluate(() =>
  [...document.querySelectorAll(".model")].map((item) => item.textContent),
);
const openCard = meshyCards.find((text) => text.includes("Desolate Urban Road")) || "";
const libraryCard = meshyCards.find((text) => text.includes("Rustbound Vent")) || "";
if (!openCard) problems.push("meshy open model card missing");
if (!openCard.includes("Meshy · 123.2k tris")) problems.push(`meshy open meta: ${openCard}`);
if (!libraryCard) problems.push("meshy library model card missing");
if (!libraryCard.includes("Meshy · 15.3k tris"))
  problems.push(`meshy library meta: ${libraryCard}`);
const meshyThumb = await page.waitForFunction(
  () => document.querySelector(".model .model-thumb img")?.src.startsWith("data:image/"),
  { timeout: 15000 },
);
if (!meshyThumb) problems.push("meshy preview thumbnail missing");
await shot("03-meshy-list");
if ((await page.evaluate(() => document.body.dataset.platform)) !== "meshy") {
  problems.push("body dataset not meshy");
}
const meshyPill = await page.evaluate(
  () => getComputedStyle(document.getElementById("platform-meshy")).color,
);
const tripoPillIdle = await page.evaluate(
  () => getComputedStyle(document.getElementById("platform-tripo")).color,
);
if (meshyPill !== "rgb(177, 140, 255)") problems.push(`meshy pill color ${meshyPill}`);
if (tripoPillIdle !== "rgb(160, 174, 195)") problems.push(`idle tripo pill color ${tripoPillIdle}`);
const convertOnMeshy = await page.evaluate(
  () => getComputedStyle(document.getElementById("convert")).backgroundColor,
);
if (convertOnMeshy !== "rgb(177, 140, 255)")
  problems.push(`convert button on meshy ${convertOnMeshy}`);

const meshyFormats = await page.evaluate(() => ({
  hidden: [...document.querySelectorAll('input[value="fbx"]')].every(
    (input) => input.disabled && input.closest("label").hidden && !input.checked,
  ),
  format: document.querySelector('input[name="format"]:checked').value,
  defaultFormat: document.querySelector('input[name="default-format"]:checked').value,
  presets: [...document.getElementById("preset-select").options].map((option) => option.value),
  description: document.getElementById("format-description").textContent,
  button: document.getElementById("convert").textContent,
}));
if (
  !meshyFormats.hidden ||
  meshyFormats.format !== "stl" ||
  meshyFormats.defaultFormat !== "stl" ||
  meshyFormats.presets.includes("native") ||
  meshyFormats.presets.includes(fbxPreset) ||
  !meshyFormats.description.includes("3D printing") ||
  meshyFormats.button !== "Download STL"
) {
  problems.push(`Meshy formats: ${JSON.stringify(meshyFormats)}`);
}
await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
const reducedMotion = await page.evaluate(() => {
  const card = document.querySelector(".model");
  const selected = document.querySelector(".format input:checked + .format-body");
  return (
    parseFloat(getComputedStyle(card).animationDuration) <= 0.001 &&
    parseFloat(getComputedStyle(selected, "::after").transitionDuration) <= 0.001
  );
});
if (!reducedMotion) problems.push("Reduced motion did not disable popup animations");
await page.emulateMediaFeatures([]);

// Back to Tripo: same cards, same selection, and the theme melts back to lime.
await page.click("#platform-tripo");
await waitCards();
await new Promise((resolve) => setTimeout(resolve, 600)); // the theme melt takes 350ms
now = await state();
console.log("back to tripo:", now);
const stillPicked = await page.evaluate(
  () => document.querySelector('.model[aria-selected="true"]') !== null,
);
if (now.cards < 2) problems.push("cards did not return");
if (!stillPicked) problems.push("selection not restored");
const tripoPillActive = await page.evaluate(
  () => getComputedStyle(document.getElementById("platform-tripo")).color,
);
if (tripoPillActive !== "rgb(201, 247, 90)")
  problems.push(`active tripo pill color ${tripoPillActive}`);
const convertOnTripo = await page.evaluate(
  () => getComputedStyle(document.getElementById("convert")).backgroundColor,
);
if (convertOnTripo !== "rgb(201, 247, 90)")
  problems.push(`convert button on tripo ${convertOnTripo}`);
if ((await page.evaluate(() => document.body.dataset.platform)) !== "tripo") {
  problems.push("body dataset not tripo");
}
if (
  !pickedName ||
  (await page.evaluate(() => document.getElementById("base-name").value)) !== pickedName
) {
  problems.push("file name did not survive the round trip");
}

const tripoFormats = await page.evaluate(
  (customId) => ({
    visible: [...document.querySelectorAll('input[value="fbx"]')].every(
      (input) => !input.disabled && !input.closest("label").hidden,
    ),
    presets: [...document.getElementById("preset-select").options].map((option) => option.value),
    custom: MeshportExportTools.presets(localStorage).some((preset) => preset.id === customId),
  }),
  fbxPreset,
);
if (
  !tripoFormats.visible ||
  !tripoFormats.presets.includes("native") ||
  !tripoFormats.presets.includes(fbxPreset) ||
  !tripoFormats.custom
) {
  problems.push(`Tripo formats: ${JSON.stringify(tripoFormats)}`);
}
await page.select("#preset-select", fbxPreset);
await page.evaluate(() => document.getElementById("preset-delete").click());
await page.select("#preset-select", "print");

// Reload while on Meshy: the popup rescans the whole library on its own, no
// manual step needed.
await page.click("#platform-meshy");
await waitMeshyCard();
await page.evaluate(() => {
  localStorage.setItem("meshport/preferences", JSON.stringify({ format: "fbx", png: false }));
});
await page.reload({ waitUntil: "load" });
await waitMeshyCard();
const restoredFormat = await page.evaluate(() => ({
  selected: document.querySelector('input[name="format"]:checked').value,
  stored: JSON.parse(localStorage.getItem("meshport/preferences")).format,
}));
if (restoredFormat.selected !== "stl" || restoredFormat.stored !== "stl")
  problems.push(`Meshy restored unsupported format: ${JSON.stringify(restoredFormat)}`);
now = await state();
console.log("reload on meshy:", now);
if (now.cards !== 3) problems.push("meshy cards after reload");
if (now.platform !== "meshy") problems.push("platform lost after reload");
if ((await page.evaluate(() => document.body.dataset.platform)) !== "meshy") {
  problems.push("body dataset lost after reload");
}

// Queue both Meshy models the workspace never opened. Their signed links are
// only in the captured page answer; the extension's direct list comes back
// without them, and the status endpoint answers 401. Multi-select must still
// deliver both files without opening them one by one. The third model, which
// no authenticated answer ever listed, has no link and must stay out of the
// selection with a visible explanation. The GLB bytes ride to the converter
// sandbox as a postMessage transfer, so only a real ArrayBuffer survives.
const linklessCard = await page.evaluate(() => {
  const row = [...document.querySelectorAll(".model-row")].find((item) =>
    item.textContent.includes("Unloaded Shard"),
  );
  if (!row) return null;
  return {
    disabled: row.querySelector('input[type="checkbox"]')?.disabled,
    meta: row.querySelector(".model-meta")?.textContent || "",
    title: row.querySelector(".pick")?.title || "",
    dashed: getComputedStyle(row.querySelector(".pick")).borderStyle,
  };
});
console.log("meshy linkless card:", linklessCard);
if (!linklessCard) problems.push("meshy linkless card missing");
if (linklessCard?.disabled !== true) problems.push("meshy linkless checkbox is enabled");
if (!linklessCard?.meta.includes("Open once in Meshy")) {
  problems.push(`meshy linkless meta: ${linklessCard?.meta}`);
}
if (!linklessCard?.title.includes("Open this model once in Meshy")) {
  problems.push(`meshy linkless title: ${linklessCard?.title}`);
}
if (linklessCard?.dashed !== "dashed")
  problems.push(`meshy linkless style: ${linklessCard?.dashed}`);

// Ticking every box selects only the two with links; the disabled box ignores
// the click. Then clear and use Select all, which must skip the linkless card
// too and leave the same two models selected.
const readSelection = () =>
  page.evaluate(() => ({
    label: document.getElementById("select-count").textContent,
    button: document.getElementById("export-selected").textContent,
    disabled: document.getElementById("export-selected").disabled,
  }));
const checkSelection = (selection, source) => {
  console.log(`meshy selection (${source}):`, selection);
  if (!selection.label.includes("2 selected")) {
    problems.push(`meshy selection label (${source}): ${selection.label}`);
  }
  if (selection.button !== "Export 2") {
    problems.push(`meshy selection button (${source}): ${selection.button}`);
  }
  if (selection.disabled) problems.push(`meshy export button disabled (${source})`);
};
await page.evaluate(() => {
  document.querySelectorAll('.model-row input[type="checkbox"]').forEach((box) => {
    if (!box.disabled && !box.checked) box.click();
  });
});
checkSelection(await readSelection(), "tick boxes");
await page.click("#select-clear");
await page.click("#select-all");
checkSelection(await readSelection(), "select all");
await page.evaluate(() => {
  document.querySelector('input[name="format"][value="stl"]').closest("label").click();
});
await page.click("#export-selected");
const queuedMessage = await page.evaluate(() => document.getElementById("status").textContent);
if (!queuedMessage.includes("Queued 2 models as STL")) {
  problems.push(`meshy queued message: ${queuedMessage}`);
}
await page.waitForFunction(
  () => {
    const items = [...document.querySelectorAll("#queue-list .queue-item")];
    return items.length === 2 && items.every((item) => item.dataset.status === "completed");
  },
  { timeout: 60000 },
);
const meshyBatch = await page.evaluate(() => ({
  summary: document.getElementById("queue-summary-line").textContent,
  names: [...document.querySelectorAll(".queue-name")].map((element) => element.textContent),
  details: [...document.querySelectorAll(".queue-detail")].map((element) => element.textContent),
}));
console.log("meshy batch:", meshyBatch);
if (!meshyBatch.summary.includes("2 done"))
  problems.push(`meshy batch summary: ${meshyBatch.summary}`);
if (meshyBatch.names.length !== 2) problems.push(`meshy batch size: ${meshyBatch.names}`);
if (meshyBatch.names.includes("Unloaded Shard"))
  problems.push(`meshy linkless model entered queue: ${meshyBatch.names}`);
if (!meshyBatch.names.includes("Rustbound Vent"))
  problems.push(`meshy batch names: ${meshyBatch.names}`);
if (!meshyBatch.names.includes("Desolate Urban Road"))
  problems.push(`meshy batch names: ${meshyBatch.names}`);
if (!meshyBatch.details.some((detail) => /Rustbound[_ ]Vent\.stl saved\./.test(detail))) {
  problems.push(`meshy batch detail: ${meshyBatch.details}`);
}
if (!meshyBatch.details.some((detail) => /Desolate[_ ]Urban[_ ]Road\.stl saved\./.test(detail))) {
  problems.push(`meshy batch detail: ${meshyBatch.details}`);
}
await shot("03b-meshy-batch");
await page.click("#queue-clear");
await page.waitForFunction(
  () => document.querySelectorAll("#queue-list .queue-item").length === 0,
  { timeout: 5000 },
);
await page.click("#view-queue-toggle");

// And Tripo needs one manual rescan to come back.
await page.click("#platform-tripo");
await page.click("#scan");
await waitCards();
now = await state();
if (now.cards < 2) problems.push("manual rescan on tripo did not restore cards");

// Search and selection share one list. A hidden but selected model must not
// inflate the Export button or sneak into the batch.
const setSearch = (value) =>
  page.evaluate((query) => {
    const input = document.getElementById("search");
    input.value = query;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, value);

const toolsVisible = await page.evaluate(() => ({
  tools: !document.getElementById("library-tools").hidden,
  bar: !document.getElementById("select-bar").hidden,
}));
if (!toolsVisible.tools) problems.push("search tools hidden with a library loaded");
if (!toolsVisible.bar) problems.push("selection bar hidden with a library loaded");
const tripoWidth = await page.evaluate(() => ({
  scroll: document.documentElement.scrollWidth,
  body: document.body.clientWidth,
}));
if (tripoWidth.scroll > tripoWidth.body) {
  problems.push(`popup overflows horizontally on Tripo: ${tripoWidth.scroll}/${tripoWidth.body}`);
}

await setSearch("avocado");
await page.waitForFunction(
  () =>
    document.querySelectorAll(".model").length === 1 &&
    document.querySelector(".model-name")?.textContent === "Avocado",
  { timeout: 5000 },
);
let selectionState = await page.evaluate(() => ({
  count: document.getElementById("model-count").textContent,
  label: document.getElementById("select-count").textContent,
}));
if (selectionState.count !== "1/2") problems.push(`filtered count ${selectionState.count}`);

await page.evaluate(() => document.querySelector('.model-row input[type="checkbox"]').click());
selectionState = await page.evaluate(() => ({
  label: document.getElementById("select-count").textContent,
  button: document.getElementById("export-selected").textContent,
}));
if (selectionState.label !== "1 selected") problems.push(`selection label ${selectionState.label}`);
if (selectionState.button !== "Export 1")
  problems.push(`selection button ${selectionState.button}`);
await shot("04-search-selected");

await setSearch("street");
await page.waitForFunction(
  () =>
    document.querySelectorAll(".model").length === 1 &&
    document.querySelector(".model-name")?.textContent === "Street Van",
  { timeout: 5000 },
);
selectionState = await page.evaluate(() => ({
  label: document.getElementById("select-count").textContent,
  disabled: document.getElementById("export-selected").disabled,
  button: document.getElementById("export-selected").textContent,
}));
if (selectionState.label !== "1 selected, 0 shown")
  problems.push(`hidden selection label ${selectionState.label}`);
if (!selectionState.disabled) problems.push("export enabled with only hidden models selected");
if (selectionState.button !== "Export")
  problems.push(`hidden selection button ${selectionState.button}`);
await shot("05-hidden-selection");

await page.click("#search-clear");
await page.waitForFunction(() => document.querySelectorAll(".model").length === 2, {
  timeout: 5000,
});
await page.evaluate(() => {
  const row = [...document.querySelectorAll(".model-row")].find(
    (item) => item.querySelector(".model-name")?.textContent === "Street Van",
  );
  row.querySelector('input[type="checkbox"]').click();
});
selectionState = await page.evaluate(() => ({
  label: document.getElementById("select-count").textContent,
  button: document.getElementById("export-selected").textContent,
}));
if (selectionState.label !== "2 selected") problems.push(`two-model label ${selectionState.label}`);
if (selectionState.button !== "Export 2")
  problems.push(`two-model button ${selectionState.button}`);

// Sorting must not disturb the selection.
await page.click("#sort-name");
await page.waitForFunction(() => document.querySelector(".model-name")?.textContent === "Avocado", {
  timeout: 5000,
});
selectionState = await page.evaluate(() => ({
  label: document.getElementById("select-count").textContent,
  pressed: document.getElementById("sort-name").getAttribute("aria-pressed"),
}));
if (selectionState.label !== "2 selected") problems.push("selection lost after name sort");
if (selectionState.pressed !== "true") problems.push("name sort not pressed");
await page.click("#sort-date");
await page.waitForFunction(
  () => document.querySelector(".model-name")?.textContent === "Street Van",
  { timeout: 5000 },
);

// Queue both models as STL and watch the queue finish each item.
await page.click("#export-selected");
await page.waitForFunction(() => !document.getElementById("view-queue").hidden, { timeout: 5000 });
await page.waitForFunction(
  () => {
    const items = [...document.querySelectorAll("#queue-list .queue-item")];
    return items.length === 2 && items.every((item) => item.dataset.status === "completed");
  },
  { timeout: 120000 },
);
const queueState = await page.evaluate(() => ({
  count: document.getElementById("queue-count").textContent,
  summary: document.getElementById("queue-summary-line").textContent,
  names: [...document.querySelectorAll(".queue-name")].map((element) => element.textContent),
  statuses: [...document.querySelectorAll(".queue-status")].map((element) => element.textContent),
  details: [...document.querySelectorAll(".queue-detail")].map((element) => element.textContent),
  badgeHidden: document.getElementById("queue-badge").hidden,
  exportHidden: document.getElementById("view-export").hidden,
}));
console.log("batch queue:", queueState);
if (queueState.count !== "2") problems.push(`queue count ${queueState.count}`);
if (!queueState.summary.includes("2 done")) problems.push(`queue summary ${queueState.summary}`);
if (queueState.names.join("|") !== "Street Van|Avocado")
  problems.push(`queue order ${queueState.names}`);
if (!queueState.statuses.every((status) => status === "Done"))
  problems.push(`queue statuses ${queueState.statuses}`);
if (!queueState.details.some((detail) => /Street[_ ]Van\.stl saved\./.test(detail))) {
  problems.push(`street detail ${queueState.details}`);
}
if (!queueState.details.some((detail) => detail.includes("Avocado.stl saved."))) {
  problems.push(`avocado detail ${queueState.details}`);
}
if (!queueState.badgeHidden) problems.push("queue badge still shows finished work");
if (!queueState.exportHidden) problems.push("export view still visible behind the queue");
const queueWidth = await page.evaluate(() => ({
  scroll: document.documentElement.scrollWidth,
  body: document.body.clientWidth,
}));
if (queueWidth.scroll > queueWidth.body) {
  problems.push(
    `popup overflows horizontally in the queue: ${queueWidth.scroll}/${queueWidth.body}`,
  );
}
await shot("06-queue-done");

await page.click("#view-history-toggle");
await page.waitForFunction(() => !document.getElementById("view-history").hidden);
const completedHistory = await page.evaluate(() => ({
  count: document.querySelectorAll("#history-list li").length,
  names: document.getElementById("history-list").textContent,
  stored: JSON.parse(localStorage.getItem("meshport/export-history/v1") || "[]"),
}));
if (completedHistory.count !== 4) {
  problems.push(`history count ${completedHistory.count}`);
}
if (
  completedHistory.stored.length !== 4 ||
  !completedHistory.names.includes("Avocado") ||
  !completedHistory.names.includes("Street Van")
) {
  problems.push(`history items ${JSON.stringify(completedHistory)}`);
}
await shot("06b-history");
await page.click("#view-history-toggle");

await page.waitForFunction(() => !document.getElementById("view-export").hidden, { timeout: 5000 });
selectionState = await page.evaluate(() => ({
  picked: document.querySelectorAll(".model-row.picked").length,
  label: document.getElementById("select-count").textContent,
  button: document.getElementById("export-selected").textContent,
}));
if (selectionState.picked !== 2) problems.push(`picked rows after queue ${selectionState.picked}`);
if (selectionState.label !== "2 selected")
  problems.push(`selection after queue ${selectionState.label}`);
if (selectionState.button !== "Export 2")
  problems.push(`export button after queue ${selectionState.button}`);

// The queue lives in chrome.storage.session, so a popup reload keeps the
// finished batch instead of pretending it never happened.
await page.reload({ waitUntil: "load" });
await waitCards();
const afterReload = await page.evaluate(() => ({
  custom: [...document.getElementById("preset-select").options]
    .filter((item) => item.value.startsWith("user-"))
    .map((item) => item.textContent),
  history: JSON.parse(localStorage.getItem("meshport/export-history/v1") || "[]").length,
}));
if (afterReload.custom.join("|") !== "Browser review") {
  problems.push(`custom preset lost after reload: ${afterReload.custom}`);
}
if (afterReload.history !== 4)
  problems.push(`export history lost after reload: ${afterReload.history}`);
await page.click("#advanced-options > summary");
await page.select("#preset-select", savedPreset.selected);
await page.$eval("#preset-delete", (button) => button.scrollIntoView({ block: "center" }));
const deleteHit = await page.$eval("#preset-delete", (button) => {
  const rect = button.getBoundingClientRect();
  return button.contains(
    document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2),
  );
});
if (!deleteHit) problems.push("custom preset delete button is obstructed");
await page.click("#preset-delete");
if (
  await page.evaluate(
    () => JSON.parse(localStorage.getItem("meshport/export-presets/v1") || "[]").length,
  )
) {
  problems.push("custom preset deletion did not persist");
}
await page.click("#view-history-toggle");
await page.click("#history-clear");
if (await page.evaluate(() => document.querySelectorAll("#history-list li").length)) {
  problems.push("export history did not clear");
}
await page.click("#view-history-toggle");
await page.waitForFunction(
  () => document.querySelectorAll("#queue-list .queue-item[data-status='completed']").length === 2,
  { timeout: 15000 },
);
await page.click("#view-queue-toggle");
const restoredSummary = await page.evaluate(
  () => document.getElementById("queue-summary-line").textContent,
);
if (!restoredSummary.includes("2 done"))
  problems.push(`queue lost after reload: ${restoredSummary}`);

await page.click("#queue-clear");
await page.waitForFunction(
  () => document.querySelectorAll("#queue-list .queue-item").length === 0,
  { timeout: 5000 },
);
const clearedState = await page.evaluate(() => ({
  summary: document.getElementById("queue-summary-line").textContent,
  summaryHidden: document.getElementById("queue-summary-line").hidden,
  emptyHidden: document.getElementById("queue-empty").hidden,
  clearHidden: document.getElementById("queue-clear").hidden,
  badgeHidden: document.getElementById("queue-badge").hidden,
}));
if (clearedState.summary) problems.push(`cleared summary ${clearedState.summary}`);
if (!clearedState.summaryHidden) problems.push("empty summary line stayed visible");
if (clearedState.emptyHidden) problems.push("empty queue message stayed hidden");
if (!clearedState.clearHidden) problems.push("clear finished stayed visible");
if (!clearedState.badgeHidden) problems.push("badge stayed visible after clear");
await shot("07-queue-empty");
await page.click("#view-queue-toggle");

// The header gear opens settings and brings you back.
await page.click("#view-toggle");
const settingsShown = await page.evaluate(() => !document.getElementById("view-settings").hidden);
const gearLabel = await page.evaluate(() => document.getElementById("view-toggle").title);
await shot("08-settings");
await page.$eval("#reset-settings", (button) => button.scrollIntoView({ block: "center" }));
await shot("08b-settings-bottom");
await page.click("#view-toggle");
const exportShown = await page.evaluate(() => !document.getElementById("view-export").hidden);
if (!settingsShown) problems.push("gear did not open settings");
if (!exportShown) problems.push("gear did return to export");
if (settingsShown && gearLabel !== "Back to export")
  problems.push(`gear label in settings: ${gearLabel}`);

// An export that was mid-flight when the popup closed must come back as
// failed, never completed. Seed that exact session state, reload, and read it.
await page.evaluate(async () => {
  await chrome.storage.session.set({
    "meshport/queue/v1": [
      {
        id: "interrupted",
        key: "interrupted",
        name: "Interrupted Export",
        platform: "tripo",
        format: "stl",
        status: "processing",
        detail: "Starting...",
        savedAs: "",
        createdAt: 1,
        updatedAt: 1,
        entry: null,
      },
      {
        id: "finished",
        key: "finished",
        name: "Finished Export",
        platform: "tripo",
        format: "stl",
        status: "completed",
        detail: "Finished Export.stl saved.",
        savedAs: "Finished Export.stl",
        createdAt: 2,
        updatedAt: 2,
        entry: null,
      },
    ],
  });
});
await page.reload({ waitUntil: "load" });
await waitCards();
await page.click("#view-queue-toggle");
await page.waitForFunction(
  () => document.querySelectorAll("#queue-list .queue-item").length === 2,
  { timeout: 10000 },
);
const restoredQueue = await page.evaluate(() => ({
  items: [...document.querySelectorAll("#queue-list .queue-item")].map((item) => ({
    name: item.querySelector(".queue-name")?.textContent || "",
    status: item.dataset.status,
    detail: item.querySelector(".queue-detail")?.textContent || "",
  })),
  badge: document.getElementById("queue-badge").textContent,
  badgeHidden: document.getElementById("queue-badge").hidden,
}));
console.log("restored queue:", restoredQueue);
const interrupted = restoredQueue.items.find((item) => item.name === "Interrupted Export");
const finished = restoredQueue.items.find((item) => item.name === "Finished Export");
if (interrupted?.status !== "failed") problems.push(`interrupted status ${interrupted?.status}`);
if (!interrupted?.detail.includes("popup closed"))
  problems.push(`interrupted detail ${interrupted?.detail}`);
if (finished?.status !== "completed") problems.push(`finished status ${finished?.status}`);
if (restoredQueue.badgeHidden) problems.push("failed item did not keep the badge visible");
if (restoredQueue.badge !== "1") problems.push(`restored badge ${restoredQueue.badge}`);
await shot("09-queue-restored");

// Exercise each export button in the real browser, then check the bytes that
// reached the isolated downloads directory.
await page.click("#view-queue-toggle");
const formats = {
  stl: ".stl",
  obj: "-obj.zip",
  gltf: "-gltf.zip",
  glb: ".glb",
  textures: "-textures.zip",
};
async function auditDownload(provider, format, suffix, expectedBytes = null) {
  const name = `audit-${provider}-${format}`;
  const before = new Set(readdirSync(downloadDir));
  await page.evaluate(
    ({ format, name }) => {
      document.querySelector(`input[name="format"][value="${format}"]`).click();
      const input = document.getElementById("base-name");
      input.value = name;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      document.getElementById("convert").click();
    },
    { format, name },
  );
  await page.waitForFunction(() => document.getElementById("progress").hidden, { timeout: 60000 });
  const status = await page.$eval("#status", (el) => el.textContent);
  const filename = `${name}${suffix}`;
  // Headless Edge uses the blob UUID as the physical filename with the CDP
  // download override. The extension reports its requested filename in status.
  const files = readdirSync(downloadDir).filter((file) => !before.has(file));
  if (files.length !== 1 || !status.includes(`${filename} saved`)) {
    problems.push(`${provider} ${format}: ${status}; downloads ${JSON.stringify(files)}`);
    return;
  }
  const bytes = readFileSync(path.join(downloadDir, files[0]));
  const valid = expectedBytes
    ? bytes.equals(expectedBytes)
    : suffix.endsWith(".zip")
      ? bytes.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 3, 4]))
      : suffix === ".glb"
        ? bytes.subarray(0, 4).toString() === "glTF"
        : bytes.length >= 84 && bytes.length === 84 + 50 * bytes.readUInt32LE(80);
  if (!valid) problems.push(`${provider} ${format}: invalid downloaded bytes`);
  console.log(`audit ${provider} ${format}: ${bytes.length} bytes, ${valid ? "OK" : "INVALID"}`);
}

for (const provider of ["tripo", "meshy"]) {
  await page.evaluate(
    (provider) => document.getElementById(`platform-${provider}`).click(),
    provider,
  );
  if (provider === "meshy") await waitMeshyCard();
  else await waitCards();
  const guide = await page.evaluate(() => ({
    title: document.getElementById("guide-title").textContent,
    url: document.getElementById("guide-link").href,
    copy: document.getElementById("guide-copy").textContent,
  }));
  const expectedUrl = provider === "tripo" ? "https://studio.tripo3d.ai/" : "https://www.meshy.ai/";
  if (guide.url !== expectedUrl || !guide.copy || !guide.title.toLowerCase().includes(provider)) {
    problems.push(`${provider} guide ${JSON.stringify(guide)}`);
  }
  await page.waitForFunction(() =>
    !document.getElementById("progress").hidden ? false : document.querySelector(".model") !== null,
  );
  await page.evaluate(() => document.querySelector(".model").click());
  await page.waitForFunction(() => !document.getElementById("inspect").disabled);
  await page.evaluate(() => document.getElementById("inspect").click());
  await page.waitForFunction(() => document.getElementById("progress").hidden, { timeout: 60000 });
  const inspected = await page.evaluate(() => ({
    tone: document.body.dataset.tone,
    textures: document.getElementById("texture-list").children.length,
  }));
  if (inspected.tone !== "ok" || !inspected.textures)
    problems.push(`${provider} inspect: ${JSON.stringify(inspected)}`);
  console.log(`audit ${provider} inspect:`, inspected);
  if (provider === "meshy") {
    await page.evaluate(() => document.getElementById("preview-open").click());
    await page.waitForFunction(() => document.getElementById("preview-image").naturalWidth > 0, {
      timeout: 45000,
    });
    await page.evaluate(() => document.getElementById("preview-open").click());
  }
  for (const [format, suffix] of Object.entries(formats))
    await auditDownload(provider, format, suffix);
  if (provider === "tripo") {
    await auditDownload(provider, "fbx", ".glb", FIXTURE_GLB);
    nativeFbx = true;
    await auditDownload("tripo-native", "fbx", ".fbx", FIXTURE_FBX);
    nativeFbx = false;
  }
}

// Test the settings controls and two consecutive reloads for persistence.
await page.evaluate(() => document.getElementById("view-toggle").click());
await page.evaluate(() => {
  const input = document.getElementById("subfolder");
  input.value = "Audit/../Models?";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("blur"));
  document.querySelector('input[name="default-format"][value="obj"]').click();
  document.getElementById("ask-save").click();
});
const settingsAudit = await page.evaluate(() => ({
  ask: document.getElementById("ask-save").checked,
  hidden: document.getElementById("folder-field").hidden,
  path: document.getElementById("path-preview").textContent,
  format: document.querySelector('input[name="format"]:checked').value,
  description: document.getElementById("settings-format-description").textContent,
  feedback: document.getElementById("settings-feedback-text").textContent,
  downloadsVisible: document.getElementById("open-downloads").getBoundingClientRect().width > 0,
}));
if (
  !settingsAudit.ask ||
  !settingsAudit.hidden ||
  settingsAudit.path !== "Downloads/Audit/Models/model.glb" ||
  settingsAudit.format !== "obj" ||
  !settingsAudit.description.includes("OBJ mesh") ||
  settingsAudit.feedback !== "Preference saved" ||
  !settingsAudit.downloadsVisible
) {
  problems.push(`settings controls ${JSON.stringify(settingsAudit)}`);
}
await page.evaluate(() => {
  document.getElementById("view-toggle").click();
  const png = document.getElementById("png");
  if (png.checked) png.click();
});
for (let i = 0; i < 2; i++) {
  await page.reload({ waitUntil: "load" });
  await waitMeshyCard();
  const saved = await page.evaluate(() => ({
    format: document.querySelector('input[name="format"]:checked').value,
    png: document.getElementById("png").checked,
    ask: document.getElementById("ask-save").checked,
  }));
  if (saved.format !== "obj" || saved.png || !saved.ask)
    problems.push(`settings reload ${i + 1}: ${JSON.stringify(saved)}`);
}
await page.evaluate(() => {
  document.getElementById("view-toggle").click();
  document.getElementById("reset-settings").click();
});
await shot("08c-settings-meshy");
const reset = await page.evaluate(() => ({
  ask: document.getElementById("ask-save").checked,
  folder: document.getElementById("subfolder").value,
  format: document.querySelector('input[name="format"]:checked').value,
  png: document.getElementById("png").checked,
  feedback: document.getElementById("maintenance-feedback").textContent,
}));
if (
  reset.ask ||
  reset.folder !== "Meshport" ||
  reset.format !== "stl" ||
  !reset.png ||
  reset.feedback !== "Default preferences restored."
)
  problems.push(`reset settings ${JSON.stringify(reset)}`);

const settingsActions = await page.evaluate(() => {
  thumbnailCache["audit-obsolete"] = "old";
  localStorage.setItem(THUMB_KEY, JSON.stringify(thumbnailCache));
  document.getElementById("clear-previews").click();
  const cacheCleared =
    !Object.hasOwn(thumbnailCache, "audit-obsolete") &&
    !Object.hasOwn(JSON.parse(localStorage.getItem(THUMB_KEY) || "{}"), "audit-obsolete");
  const original = chrome.downloads.showDefaultFolder;
  let opened = 0;
  const spy = () => {
    opened++;
  };
  try {
    chrome.downloads.showDefaultFolder = spy;
    // Do not launch a native file manager from a headless test.
    if (chrome.downloads.showDefaultFolder === spy)
      document.getElementById("open-downloads").click();
  } finally {
    chrome.downloads.showDefaultFolder = original;
  }
  return {
    cacheCleared,
    opened,
    feedback: document.getElementById("maintenance-feedback").textContent,
  };
});
if (
  !settingsActions.cacheCleared ||
  settingsActions.opened !== 1 ||
  !settingsActions.feedback.includes("Cache cleared")
)
  problems.push(`settings actions ${JSON.stringify(settingsActions)}`);

await page.evaluate(() => document.getElementById("view-toggle").click());
const presetChecks = await page.evaluate(() => {
  const select = document.getElementById("preset-select");
  const choose = (id) => {
    select.value = id;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const results = [];
  for (const preset of MeshportExportTools.BUILTIN_PRESETS) {
    if (preset.format === "fbx" && document.body.dataset.platform === "meshy") continue;
    choose(preset.id);
    results.push({
      id: preset.id,
      ok:
        document.querySelector('input[name="format"]:checked').value === preset.format &&
        document.getElementById("png").checked === preset.png,
    });
  }
  choose("blender");
  document.getElementById("preset-name").value = "Audit temporary";
  document.getElementById("preset-save").click();
  const custom = select.value;
  document.getElementById("png").click();
  const manualChange = select.value === "" && document.getElementById("preset-delete").hidden;
  choose(custom);
  document.getElementById("preset-delete").click();
  const deleted = ![...select.options].some((option) => option.value === custom);
  return { results, manualChange, deleted };
});
if (
  presetChecks.results.some((result) => !result.ok) ||
  !presetChecks.manualChange ||
  !presetChecks.deleted
) {
  problems.push(`preset audit ${JSON.stringify(presetChecks)}`);
}

// Exercise queue actions against actual model entries restored from a session.
await page.waitForFunction(() => currentModelEntries.some((entry) => entry.url));
await page.evaluate(async () => {
  const entry = currentModelEntries.find((item) => item.kind === "meshy" && item.url);
  const makeItem = (id, status) => ({
    id,
    key: id,
    name: id,
    platform: "meshy",
    format: "stl",
    status,
    entry,
    baseName: id,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    png: false,
  });
  await chrome.storage.session.set({
    [QUEUE_STORAGE_KEY]: [
      makeItem("audit-cancel", "waiting"),
      makeItem("audit-resume", "waiting"),
      makeItem("audit-retry", "failed"),
    ],
  });
});
await page.reload({ waitUntil: "load" });
await waitMeshyCard();
await page.evaluate(() => document.getElementById("view-queue-toggle").click());
await page.waitForSelector('[data-id="audit-cancel"] [data-action="cancel"]');
await page.evaluate(() =>
  document.querySelector('[data-id="audit-cancel"] [data-action="cancel"]').click(),
);
await page.waitForSelector('[data-id="audit-cancel"][data-status="cancelled"]');
await page.evaluate(() => document.getElementById("queue-resume").click());
await page.waitForSelector('[data-id="audit-resume"][data-status="completed"]', { timeout: 60000 });
await page.evaluate(() =>
  document.querySelector('[data-id="audit-retry"] [data-action="retry"]').click(),
);
await page.waitForSelector('[data-id="audit-retry"][data-status="completed"]', { timeout: 60000 });
await page.evaluate(() => document.getElementById("queue-clear").click());
if (await page.$$("#queue-list .queue-item").then((items) => items.length))
  problems.push("queue audit did not clear finished items");
console.log("audit queue: cancel, resume, retry, clear OK");

// Generate a real WebP in Edge and use the converter module to test both
// switch states, plus extraction of the original texture irrespective of it.
const sandboxFrame = page.frames().find((frame) => frame.url().endsWith("/sandbox.html"));
const sourceCube = readFileSync(new URL("../test/fixtures/cube.glb", import.meta.url));
const pngAudit = await sandboxFrame.evaluate(
  async (source) => {
    const { readGlb, makeOutputs } = await import(new URL("sandbox.js", location.href).href);
    const { json, bin } = readGlb(new Uint8Array(source).buffer);
    const canvas = new OffscreenCanvas(2, 2);
    const context = canvas.getContext("2d");
    context.fillStyle = "#c86531";
    context.fillRect(0, 0, 2, 2);
    const webp = new Uint8Array(
      await (await canvas.convertToBlob({ type: "image/webp" })).arrayBuffer(),
    );
    json.images[0] = { uri: `data:image/webp;base64,${btoa(String.fromCharCode(...webp))}` };
    json.textures[0].extensions = { EXT_texture_webp: { source: 0 } };
    delete json.textures[0].source;
    json.extensionsUsed = [...(json.extensionsUsed || []), "EXT_texture_webp"];
    json.extensionsRequired = [...(json.extensionsRequired || []), "EXT_texture_webp"];
    const text = new TextEncoder().encode(JSON.stringify(json));
    const jsonLength = Math.ceil(text.length / 4) * 4;
    const bytes = new Uint8Array(28 + jsonLength + bin.length);
    const view = new DataView(bytes.buffer);
    view.setUint32(0, 0x46546c67, true);
    view.setUint32(4, 2, true);
    view.setUint32(8, bytes.length, true);
    view.setUint32(12, jsonLength, true);
    view.setUint32(16, 0x4e4f534a, true);
    bytes.fill(32, 20, 20 + jsonLength);
    bytes.set(text, 20);
    view.setUint32(20 + jsonLength, bin.length, true);
    view.setUint32(24 + jsonLength, 0x004e4942, true);
    bytes.set(bin, 28 + jsonLength);
    const converted = await makeOutputs(bytes.buffer, "gltf", { baseName: "audit", png: true });
    const unchanged = await makeOutputs(bytes.buffer, "gltf", { baseName: "audit", png: false });
    const extracted = await makeOutputs(bytes.buffer, "textures", { baseName: "audit", png: true });
    return [converted, unchanged, extracted].map((result) => result.stats.textures[0].mimeType);
  },
  [...sourceCube],
);
if (pngAudit.join(",") !== "image/png,image/webp,image/webp")
  problems.push(`PNG conversion ${JSON.stringify(pngAudit)}`);
console.log("audit PNG conversion and original extraction:", pngAudit);

// Empty-state capture for the visual audit; assertions are already done.
await page.evaluate(() => {
  showView("export");
  document.body.dataset.platform = "meshy";
  renderMeshyEmpty("No models in your Meshy workspace yet. Create one, then rescan.");
  setStatus("No models in your Meshy workspace yet. Create one, then rescan.", "idle");
});
await shot("10-empty-library");

if (problems.length) {
  console.log("FAIL:", problems);
  process.exitCode = 1;
} else {
  console.log("PASS: platform switching, Tripo and Meshy batches");
}

await browser.close();
server.close();
