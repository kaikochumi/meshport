const workspaceMode = new URLSearchParams(location.search).get("workspace") === "1";
const localFiles = new Map();
const localTools = document.getElementById("local-tools");
const localInput = document.getElementById("local-files");
const localClear = document.getElementById("local-clear");
const localDrop = document.getElementById("local-drop");
const linksList = document.getElementById("links");
const modelCount = document.getElementById("model-count");
const baseNameInput = document.getElementById("base-name");
const formatInputs = [...document.querySelectorAll('input[name="format"]')];
const pngCheckbox = document.getElementById("png");
const pngRow = document.getElementById("png-row");
const scanButton = document.getElementById("scan");
const inspectButton = document.getElementById("inspect");
const convertButton = document.getElementById("convert");
const statusEl = document.getElementById("status");
const progress = document.getElementById("progress");
const sandboxFrame = document.getElementById("sandbox");
const textureBox = document.getElementById("texture-box");
const starBox = document.getElementById("star-box");
const starOpen = document.getElementById("star-open");
const starDismiss = document.getElementById("star-dismiss");
const platformButtons = {
  tripo: document.getElementById("platform-tripo"),
  meshy: document.getElementById("platform-meshy"),
};
const textureSummary = document.getElementById("texture-summary");
const textureList = document.getElementById("texture-list");
const viewToggle = document.getElementById("view-toggle");
const viewExport = document.getElementById("view-export");
const viewSettings = document.getElementById("view-settings");
const askSaveCheckbox = document.getElementById("ask-save");
const folderField = document.getElementById("folder-field");
const subfolderInput = document.getElementById("subfolder");
const pathPreview = document.getElementById("path-preview");
const saveNote = document.getElementById("save-note");
const openDownloadsButton = document.getElementById("open-downloads");
const clearPreviewsButton = document.getElementById("clear-previews");
const resetSettingsButton = document.getElementById("reset-settings");
const previewCount = document.getElementById("preview-count");
const defaultFormatInputs = [...document.querySelectorAll('input[name="default-format"]')];
const versionEl = document.getElementById("version");
const searchInput = document.getElementById("search");
const searchClear = document.getElementById("search-clear");
const libraryTools = document.getElementById("library-tools");
const sortDateButton = document.getElementById("sort-date");
const sortNameButton = document.getElementById("sort-name");
const selectBar = document.getElementById("select-bar");
const selectCount = document.getElementById("select-count");
const selectAllButton = document.getElementById("select-all");
const selectClearButton = document.getElementById("select-clear");
const exportSelectedButton = document.getElementById("export-selected");
const queueToggle = document.getElementById("view-queue-toggle");
const queueBadge = document.getElementById("queue-badge");
const viewQueue = document.getElementById("view-queue");
const queueList = document.getElementById("queue-list");
const queueEmpty = document.getElementById("queue-empty");
const queueSummaryLine = document.getElementById("queue-summary-line");
const queueCount = document.getElementById("queue-count");
const queueResumeButton = document.getElementById("queue-resume");
const queueClearButton = document.getElementById("queue-clear");
const queueToolbar = document.querySelector(".queue-toolbar");
const historyToggle = document.getElementById("view-history-toggle");
const viewHistory = document.getElementById("view-history");
const historyList = document.getElementById("history-list");
const historyEmpty = document.getElementById("history-empty");
const historyClear = document.getElementById("history-clear");
const presetSelect = document.getElementById("preset-select");
const presetName = document.getElementById("preset-name");
const presetSave = document.getElementById("preset-save");
const presetDelete = document.getElementById("preset-delete");
const diagnosticsBox = document.getElementById("diagnostics-box");
const diagnosticsList = document.getElementById("diagnostics-list");
const previewOpen = document.getElementById("preview-open");
const previewPanel = document.getElementById("preview-panel");
const previewImage = document.getElementById("preview-image");
const previewReset = document.getElementById("preview-reset");

const FORMAT_LABELS = {
  stl: "Download STL",
  obj: "Download OBJ + textures",
  gltf: "Download glTF + textures",
  glb: "Download GLB",
  fbx: "Download FBX",
  textures: "Download textures",
};

const FORMAT_PROGRESS = {
  stl: "Converting to STL...",
  obj: "Building OBJ + textures...",
  gltf: "Building glTF + textures...",
  glb: "Cleaning GLB...",
  fbx: "Fetching the Tripo file...",
  textures: "Extracting textures...",
};

const FORMAT_SAVE = {
  stl: "Saving STL...",
  obj: "Saving OBJ + textures...",
  gltf: "Saving glTF + textures...",
  glb: "Saving GLB...",
  fbx: "Saving FBX...",
  textures: "Saving textures...",
};

const MODEL_GLYPH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 7.5 12 12 4 7.5Z" fill="currentColor"/><path d="M4 9 11 13v8L4 17Z" fill="currentColor" opacity=".55"/><path d="M20 9 13 13v8l7-4Z" fill="currentColor" opacity=".8"/></svg>';

const PREFS_KEY = workspaceMode ? "meshport/workspace-preferences" : "meshport/preferences";
const SETTINGS_KEY = "meshport/settings/v1";
const THUMB_KEY = "meshport/thumbnails/v1";
const THUMB_LIMIT = 24;
const LIBRARY_KEY = "meshport/library/v1";
const MODEL_LINK_KEY = "meshport/model-links/v3";
const MODEL_LINK_TTL = 4 * 60 * 1000;
const CAPTURE_OPEN_TIMEOUT = 45000;
const CAPTURE_POLL_MS = 700;

let jobId = 0;
let busy = false;
let scanning = false;
let scanRunId = 0;
let queueRunning = false;
let selectedEntry = null;
let selectionKey = "";
let inspectedKey = "";
let previewUrls = [];
let lastPreviews = [];
let sandboxReadyPromise = null;
let thumbnailCache = loadThumbnailCache();
let settings = loadSettings();
let thumbnailQueue = Promise.resolve();
let thumbnailObserver = null;
let currentModelEntries = [];
let capturedModels = [];
let learnedOperators = {};
let idleWaiters = [];
let scanToken = 0;
let selectedKeys = new Set();
let libraryQuery = "";
let librarySort = "date";
let batchNames = new Set();
let queue = null;
let lastStats = null;
let previewEpoch = 0;
let previewState = { angle: -0.62, elevation: 0.34, zoom: 1 };
let previewRenderPending = false;
let previewRenderScheduled = false;
let previewNeedsBuffer = false;

// Keeps the last download decisions so a wrong-model report can be traced.
// Everything also goes to the popup console with a [Meshport] prefix.
function logDownload(event, data = {}) {
  try {
    // Signed CDN URLs may contain temporary access credentials.
    const redact = (value) => {
      if (typeof value === "string") {
        return value.replace(/https?:\/\/[^\s"'<>]+/gi, "[download link redacted]")
          .replace(/(token|signature|authorization|api[_-]?key)=([^\s&,]+)/gi, "$1=[redacted]");
      }
      if (Array.isArray(value)) return value.slice(0, 30).map(redact);
      if (value && typeof value === "object") {
        return Object.fromEntries(Object.entries(value).slice(0, 40)
          .map(([key, item]) => [key, /url|token|secret|signature|authorization|cookie|key/i.test(key)
            ? "[redacted]" : redact(item)]));
      }
      return value;
    };
    const sanitized = redact(data);
    const line = { at: Date.now(), event, ...sanitized };
    (window.__meshportLog ||= []).push(line);
    console.log("[Meshport]", event, sanitized);
    localStorage.setItem("meshport/last-download", JSON.stringify(window.__meshportLog.slice(-80)));
  } catch {
    // Logging is best effort.
  }
}

// A quiet ask for a GitHub star. It waits until exports clearly work (the
// second saved file) and stays hidden once starred or refused.
const REPO_URL = "https://github.com/kaikochumi/meshport";
const STAR_KEY = "meshport/star-prompt";

function starState() {
  try {
    return JSON.parse(localStorage.getItem(STAR_KEY) || "null") || {};
  } catch {
    return {};
  }
}

function saveStarState(state) {
  try {
    localStorage.setItem(STAR_KEY, JSON.stringify(state));
  } catch {
    // The prompt is optional.
  }
}

function showStarPrompt() {
  starBox.hidden = false;
}

function noteDownloadSuccess() {
  const state = starState();
  state.downloads = (state.downloads || 0) + 1;
  if (state.choice !== "starred" && state.choice !== "never" && state.downloads >= 2) {
    showStarPrompt();
  }
  saveStarState(state);
}

function recordCompletedExport(entry, format, fileName, bytes) {
  try {
    MeshportExportTools.recordExport(localStorage, {
      name: entryTitle(entry),
      platform: entry.kind === "local" ? "local" : entry.kind === "meshy" ? "meshy" : "tripo",
      format,
      fileName,
      bytes,
    });
  } catch (error) {
    console.warn("[Meshport] Could not save export history:", error.message);
  }
}

function renderHistory() {
  const items = MeshportExportTools.history(localStorage);
  historyList.replaceChildren();
  historyEmpty.hidden = items.length > 0;
  historyClear.disabled = items.length === 0;
  for (const item of items) {
    const row = document.createElement("li");
    row.className = "queue-item";
    const name = document.createElement("strong");
    name.className = "queue-name";
    name.textContent = item.name || "Model";
    const detail = document.createElement("span");
    detail.className = "queue-detail";
    const at = new Date(item.at);
    detail.textContent = `${item.fileName} · ${(item.format || "").toUpperCase()} · ${formatBytes(item.bytes)} · ${
      Number.isNaN(at.getTime()) ? "Unknown date" : at.toLocaleString()}`;
    row.append(name, detail);
    historyList.append(row);
  }
}

function sandboxReady() {
  if (sandboxReadyPromise) return sandboxReadyPromise;

  sandboxReadyPromise = new Promise((resolve, reject) => {
    const id = `ping-${++jobId}`;
    let attempts = 0;

    function stop(error) {
      clearInterval(timer);
      window.removeEventListener("message", onMessage);
      if (error) {
        sandboxReadyPromise = null;
        reject(error);
      } else {
        resolve();
      }
    }

    function ping() {
      attempts += 1;
      if (attempts > 100) {
        stop(new Error("The converter sandbox did not load. Reload the extension on the extensions page and try again."));
        return;
      }
      sandboxFrame.contentWindow?.postMessage({ type: "ping", id }, "*");
    }

    function onMessage(event) {
      if (event.source !== sandboxFrame.contentWindow) return;
      if (event.data?.type !== "pong" || event.data.id !== id) return;
      stop();
    }

    window.addEventListener("message", onMessage);
    const timer = setInterval(ping, 150);
    ping();
  });

  return sandboxReadyPromise;
}

function loadThumbnailCache() {
  try {
    const parsed = JSON.parse(localStorage.getItem(THUMB_KEY) || "null");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

// Every card landing adds a thumbnail, and stringifying the whole cache per
// arrival means redoing the same growing write dozens of times per scan.
// Let the arrivals settle, then write once; a popup that closes sooner
// flushes on the way out.
let thumbnailSaveTimer = 0;

function flushThumbnailCache() {
  clearTimeout(thumbnailSaveTimer);
  const keys = Object.keys(thumbnailCache);
  while (keys.length > THUMB_LIMIT) delete thumbnailCache[keys.shift()];
  try {
    localStorage.setItem(THUMB_KEY, JSON.stringify(thumbnailCache));
  } catch {
    // The cache is optional.
  }
}

function saveThumbnailCache() {
  clearTimeout(thumbnailSaveTimer);
  thumbnailSaveTimer = setTimeout(flushThumbnailCache, 800);
}

window.addEventListener("pagehide", flushThumbnailCache);

// Card thumbs render at about 56px. A full-size Meshy render can weigh
// hundreds of kilobytes, which burns the storage quota for a picture this
// small, so draw it down before it enters the cache.
async function downscaleImage(blob, max = 256) {
  try {
    const bitmap = await createImageBitmap(blob);
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d").drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const url = canvas.toDataURL("image/webp", 0.85);
    if (url.startsWith("data:image/webp;")) return url;
  } catch {
    // Drawing can fail on an unusual format; the original still works.
  }
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => resolve("");
    reader.readAsDataURL(blob);
  });
}

function thumbnailKey(entry) {
  if (entry.projectId) return entry.projectId;
  return tripoFileStem(entry.url) || entry.url;
}

function entryKey(entry) {
  return entry.projectId || entry.url;
}

// The popup remembers which model you had picked, so reopening it (or a
// rescan) lands on the same selection instead of the first card.
function selectionId(entry) {
  return entry?.projectId ? `project:${entry.projectId}` : `url:${entry?.url || ""}`;
}

// Each platform keeps its own last pick, so switching the source never
// carries a Tripo selection into Meshy or the other way around.
function selectionStorageKey() {
  return `meshport/${platform}/last-selection`;
}

function rememberSelection(entry) {
  try {
    localStorage.setItem(selectionStorageKey(), entry ? selectionId(entry) : "");
  } catch {
    // The preference is optional.
  }
}

function restoreSelection(entries) {
  let saved = "";
  try {
    saved = localStorage.getItem(selectionStorageKey()) || "";
  } catch {
    return null;
  }
  if (!saved && platform === "tripo") {
    // One-time read of the key used before Meshy existed.
    try {
      saved = localStorage.getItem("meshport/last-selection") || "";
    } catch {
      return null;
    }
  }
  if (!saved) return null;
  return entries.find((entry) => selectionId(entry) === saved) || null;
}

const PLATFORM_KEY = "meshport/platform";
let platform = workspaceMode ? "local" : loadPlatform();

function loadPlatform() {
  try {
    return localStorage.getItem(PLATFORM_KEY) === "meshy" ? "meshy" : "tripo";
  } catch {
    return "tripo";
  }
}

function rememberPlatform() {
  try {
    localStorage.setItem(PLATFORM_KEY, platform);
  } catch {
    // The choice is optional.
  }
}

function modelLabel(stem) {
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(stem)) {
    return `Model ${stem.slice(0, 8)}`;
  }
  return stem;
}

function entryTitle(entry) {
  if (entry.name) return entry.name;
  if (entry.projectId) return `Model ${entry.projectId.slice(0, 8)}`;
  return modelLabel(tripoFileStem(entry.url) || "tripo-model");
}

function baseNameFromEntry(entry) {
  if (entry.name) return sanitizeBaseName(entry.name, "meshport-model");
  if (entry.projectId) return sanitizeBaseName(`model-${entry.projectId.slice(0, 8)}`);
  return baseNameFromUrl(entry.url);
}

function entryMeta(entry) {
  if (entry.kind === "local") return "Local GLB · " + formatBytes(entry.size);
  if (entry.kind === "meshy") {
    const tris = Number(entry.counts?.triangles) || 0;
    if (!tris) return "Meshy";
    const label = tris >= 10000
      ? `${(tris / 1000).toFixed(1)}k tris`
      : `${tris.toLocaleString("en-US")} tris`;
    return `Meshy · ${label}`;
  }
  if (entry.kind === "library") {
    const scope = entry.scope === "collected" ? "Collected" : "My Assets";
    if (!entry.capturedAt) return scope;
    return `${scope} · ${formatAge(Date.now() - entry.capturedAt)}`;
  }
  return entry.capturedAt
    ? `Seen ${formatAge(Date.now() - entry.capturedAt)}`
    : "Detected in this tab";
}

// The card already says Meshy in the platform switch, so the hint must not
// repeat it: "Open once in Meshy · 8,000 tris", never "Meshy · Meshy".
function meshyNeedsLinkMeta(entry) {
  const detail = entryMeta(entry);
  return detail === "Meshy"
    ? "Open once in Meshy · no link yet"
    : `Open once in Meshy · ${detail.replace(/^Meshy\s*·\s*/, "")}`;
}

function waitForIdle() {
  if (!busy && !scanning) return Promise.resolve();
  return new Promise((resolve) => idleWaiters.push(resolve));
}

function setThumbnail(card, dataUrl) {
  if (!dataUrl?.startsWith("data:image/")) return;
  const image = card.querySelector(".model-thumb img");
  if (!image) return;
  image.src = dataUrl;
  requestAnimationFrame(() => {
    card.classList.add("has-thumb");
    card.classList.remove("loading");
  });
}

async function generateThumbnail(entry, card, token, key) {
  thumbnailObserver?.unobserve(card);
  await waitForIdle();
  if (token !== scanToken || !card.isConnected) return;

  try {
    if (entry.kind === "local") {
      const buffer = await fetchEntryBuffer(entry);
      if (token !== scanToken || !card.isConnected) return;
      const response = await askSandbox({ type: "thumbnail", key: entryKey(entry), buffer }, 30000);
      if (token === scanToken && card.isConnected) setThumbnail(card, response.thumbnail);
      return;
    }
    if (entry.kind === "meshy") {
      // Meshy serves a finished render for each library model. Grab it
      // instead of decoding the whole GLB for a picture.
      if (!entry.previewUrl) return;
      const image = await fetch(entry.previewUrl, { credentials: "omit" });
      if (!image.ok) return;
      const blob = await image.blob();
      if (token !== scanToken || !card.isConnected) return;
      const dataUrl = await downscaleImage(blob);
      if (!dataUrl.startsWith("data:image/")) return;
      thumbnailCache[key] = dataUrl;
      saveThumbnailCache();
      updatePreviewCount();
      setThumbnail(card, dataUrl);
      return;
    }
    let thumbUrl = isTripoGlbUrl(entry.url) ? entry.url : "";
    if (!thumbUrl && entry.projectId) {
      try {
        await resolveLibraryEntry(entry);
      } catch {
        // A captured viewer link can still be used.
      }
      if (isTripoGlbUrl(entry.url)) thumbUrl = entry.url;
      if (!thumbUrl) thumbUrl = capturedLinkFor(entry.projectId, acceptedStems(entry));
    }
    if (!thumbUrl) thumbUrl = entry.url;
    if (!thumbUrl) return;
    const buffer = await fetchArrayBuffer(thumbUrl);
    if (token !== scanToken || !card.isConnected) return;
    const response = await askSandbox({ type: "thumbnail", key: thumbUrl, buffer }, 30000);
    if (token !== scanToken || !card.isConnected) return;
    thumbnailCache[key] = response.thumbnail;
    saveThumbnailCache();
    updatePreviewCount();
    setThumbnail(card, response.thumbnail);
  } catch {
    // Keep the cube placeholder.
  } finally {
    card.classList.remove("loading");
  }
}

function setStatus(text, tone = "idle") {
  statusEl.textContent = text;
  document.body.dataset.tone = tone;
}

function updateActionState() {
  const hasModel = Boolean(selectedEntry);
  inspectButton.disabled = busy || scanning || queueRunning || !hasModel;
  convertButton.disabled = busy || scanning || queueRunning || !hasModel;
}

// Conversions and library scans own different state. A scan finishing while a
// conversion is still running must not re-enable the controls, and a platform
// switch must stay possible while a scan is in flight.
function syncBusyUi() {
  const active = busy || scanning;
  scanButton.disabled = active;
  localInput.disabled = active || queueRunning;
  localClear.disabled = active || queueRunning;
  baseNameInput.disabled = active;
  formatInputs.forEach((input) => {
    input.disabled = active || (workspaceMode && input.value === "fbx");
  });
  progress.hidden = !active;
  updateActionState();
  if (!active) {
    const waiters = idleWaiters.splice(0);
    waiters.forEach((resolve) => resolve());
  }
}

function setBusy(isBusy, text) {
  busy = isBusy;
  platformButtons.tripo.disabled = isBusy;
  platformButtons.meshy.disabled = isBusy;
  syncBusyUi();
  if (text !== undefined) setStatus(text, isBusy ? "busy" : "ok");
}

function setScanning(isScanning, text) {
  scanning = isScanning;
  syncBusyUi();
  if (text !== undefined) setStatus(text, isScanning ? "busy" : "ok");
}

function sanitizeBaseName(value, fallback = "meshport-model") {
  const clean = String(value ?? "")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/[. ]+$/g, "")
    .trim();
  return clean || fallback;
}

function baseNameFromUrl(value) {
  return sanitizeBaseName(tripoFileStem(value), "meshport-model");
}

function currentBaseName(entry) {
  return sanitizeBaseName(baseNameInput.value, baseNameFromEntry(entry));
}

function currentFormat() {
  return document.querySelector('input[name="format"]:checked')?.value || "stl";
}

function loadPreferences() {
  try {
    const parsed = JSON.parse(localStorage.getItem(PREFS_KEY) || "null");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function savePreferences() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({
      format: currentFormat(),
      png: pngCheckbox.checked,
    }));
  } catch {
    // Preferences are optional.
  }
}

function loadSettings() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
    const value = parsed && typeof parsed === "object" ? parsed : {};
    return {
      askSave: Boolean(value.askSave),
      subfolder: typeof value.subfolder === "string" ? value.subfolder : "Meshport",
    };
  } catch {
    return { askSave: false, subfolder: "Meshport" };
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Settings are optional.
  }
}

function cleanSubfolder(value) {
  return String(value || "")
    .split(/[\\/]+/)
    .map((part) => part.trim().replace(/[<>:"|?*\u0000-\u001f]/g, "").replace(/[. ]+$/, ""))
    .filter((part) => part && part !== "." && part !== "..")
    .join("/")
    .slice(0, 120);
}

function downloadPath(filename) {
  const folder = settings.askSave ? "" : cleanSubfolder(settings.subfolder);
  return folder ? `${folder}/${filename}` : filename;
}

function syncSettingsUi() {
  const askSave = Boolean(settings.askSave);
  askSaveCheckbox.checked = askSave;
  subfolderInput.value = settings.subfolder || "";
  subfolderInput.disabled = askSave;
  folderField.hidden = askSave;
  saveNote.textContent = askSave
    ? "You pick a folder in the save dialog."
    : "Files stay inside Downloads.";
  updatePathPreview();
  updatePreviewCount();
}

function updatePathPreview() {
  const folder = cleanSubfolder(settings.subfolder);
  pathPreview.textContent = folder
    ? `Downloads/${folder}/model.glb`
    : "Downloads/model.glb";
}

function updatePreviewCount() {
  const count = Object.keys(thumbnailCache).length;
  previewCount.textContent = count
    ? `${count} preview${count === 1 ? "" : "s"} cached`
    : "No previews cached";
}

function clearPreviewCache() {
  thumbnailCache = {};
  try {
    localStorage.removeItem(THUMB_KEY);
  } catch {
    // The cache is optional.
  }
  const cards = [...linksList.querySelectorAll(".model")];
  for (const card of cards) {
    card.classList.remove("has-thumb", "loading");
    card.querySelector(".model-thumb img")?.removeAttribute("src");
  }
  updatePreviewCount();
  if (cards.length && currentModelEntries.length) {
    primeThumbnails(visibleEntries(), cards);
  } else {
    thumbnailObserver?.disconnect();
  }
}

function showView(name) {
  const isSettings = name === "settings";
  const isQueue = name === "queue";
  const isHistory = name === "history";
  viewExport.hidden = isSettings || isQueue || isHistory;
  viewSettings.hidden = !isSettings;
  viewQueue.hidden = !isQueue;
  viewHistory.hidden = !isHistory;
  viewToggle.title = isSettings ? "Back to export" : "Open settings";
  viewToggle.setAttribute("aria-label", viewToggle.title);
  document.body.classList.toggle("settings-open", isSettings);
  document.body.classList.toggle("queue-open", isQueue);
  document.body.classList.toggle("history-open", isHistory);
  if (isSettings) {
    updatePathPreview();
    updatePreviewCount();
  }
  if (isQueue) renderQueue();
  if (isHistory) renderHistory();
  document.querySelector("main").scrollTop = 0;
}

function scanPageForTripoLinks() {
  const urls = new Set();
  const isGlb = (value) => {
    try {
      const url = new URL(value, location.href);
      const host = url.hostname.toLowerCase();
      if (
        host !== "tripo3d.ai" && !host.endsWith(".tripo3d.ai")
        && host !== "tripo3d.com" && !host.endsWith(".tripo3d.com")
      ) return false;
      if (!/\.glb$/i.test(url.pathname)) return false;
      const name = decodeURIComponent(url.pathname.split("/").pop() || "");
      return /^tripo_(?:[a-z0-9]+_)*model_/i.test(name);
    } catch {
      return false;
    }
  };
  const add = (value) => {
    if (!value || typeof value !== "string") return;
    try {
      const url = new URL(value, location.href);
      const clean = url.href.split("#")[0];
      if (isGlb(clean)) urls.add(clean);
    } catch {
      // Ignore invalid URLs.
    }
  };

  performance.getEntriesByType("resource").forEach((entry) => add(entry.name));
  document.querySelectorAll("a[href]").forEach((el) => add(el.getAttribute("href")));
  document.querySelectorAll("[src]").forEach((el) => add(el.getAttribute("src")));
  document.querySelectorAll("[data-src],[data-url],[data-model-url]").forEach((el) => {
    add(el.getAttribute("data-src"));
    add(el.getAttribute("data-url"));
    add(el.getAttribute("data-model-url"));
  });
  const html = document.documentElement.innerHTML
    .replaceAll("\\/", "/")
    .replace(/\\u002f/gi, "/");
  for (const match of html.matchAll(/https?:\/\/[^"'<>\s]+\.glb[^"'<>\s]*/gi)) {
    add(match[0]);
  }

  return [...urls].slice(0, 50);
}

async function scanPageInTab(tabId, add) {
  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId },
      func: scanPageForTripoLinks,
    });
    for (const link of result?.result || []) add(link);
  } catch {
    // The tab may not allow injection.
  }
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) throw new Error("Could not access the current tab.");
  return tab;
}

function isTripoTab(tab) {
  return /^https?:\/\/([a-z0-9-]+\.)*tripo3d\.(ai|com)\//i.test(tab?.url || "");
}

async function getTripoTab() {
  const active = await getActiveTab();
  const tabs = await chrome.tabs.query({
    url: ["*://tripo3d.ai/*", "*://*.tripo3d.ai/*", "*://*.tripo3d.com/*"],
  });
  const open = tabs.filter((entry) => entry.id);
  const studio = open.find((entry) => /^https?:\/\/studio\.tripo3d\.ai\//i.test(entry.url || ""));
  if (studio) return studio;
  if (isTripoTab(active)) return active;
  if (open[0]) return open[0];
  throw new Error("Open studio.tripo3d.ai in a tab so Meshport can read your library.");
}

function readStoredJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}

function writeStoredJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Cache writes are optional.
  }
}

function loadModelLinks() {
  const value = readStoredJson(MODEL_LINK_KEY);
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function saveModelLinks(links) {
  const now = Date.now();
  const trimmed = {};
  for (const [id, entry] of Object.entries(links)) {
    if (entry?.url && now - (entry.at || 0) < MODEL_LINK_TTL) trimmed[id] = entry;
  }
  writeStoredJson(MODEL_LINK_KEY, trimmed);
}

async function refreshCapturedModels(tabId) {
  const response = await chrome.runtime.sendMessage({
    type: "get-tripo-requests",
    tabId: Number.isInteger(tabId) ? tabId : -1,
  }).catch(() => null);
  const cutoff = Date.now() - MODEL_LINK_TTL;
  capturedModels = [...(response?.entries || []), ...(response?.recent || [])]
    .filter((entry) => entry?.url && (entry.capturedAt || 0) >= cutoff);
  learnedOperators = response?.operators && typeof response.operators === "object"
    ? response.operators
    : {};
  return capturedModels;
}

// File ids the project detail vouches for. A capture can only be used when its
// file stem is in this list, so previews of other assets on the page never win.
function acceptedStems(entry) {
  const stems = new Set();
  const add = (value) => {
    if (typeof value === "string" && value.trim()) stems.add(value.trim().toLowerCase());
  };
  add(entry?.stem);
  add(entry?.operatorId);
  for (const item of Array.isArray(entry?.artifacts) ? entry.artifacts : []) {
    add(item?.stem);
    add(item?.operatorId);
  }
  for (const id of learnedOperators[entry?.projectId] || []) add(id);
  return [...stems];
}

function capturedLinkFor(projectId, stems = []) {
  if (!projectId || !stems.length) return "";
  const cutoff = Date.now() - MODEL_LINK_TTL;
  const matches = capturedModels
    .filter((entry) => entry?.url
      && (entry.capturedAt || 0) >= cutoff
      && tripoModelMatchesStem(entry.url, stems)
      && (entry.projectId === projectId
        || tripoProjectIdFromUrl(entry.doc || "") === projectId));
  const confirmed = matches
    .filter((entry) => tripoProjectIdFromUrl(entry.doc || "") === projectId);
  const newest = (list) => [...list].sort((a, b) => (b.capturedAt || 0) - (a.capturedAt || 0))[0];
  return (newest(confirmed) || newest(matches))?.url || "";
}

// Tripo GLBs name their nodes tripo_node_<operator id>, the same id Blender
// shows after an import. Reading it from the file proves which model the
// bytes belong to, even when the download URL was bound to another asset.
function glbContentIds(buffer) {
  try {
    const bytes = new Uint8Array(buffer);
    if (meshportModelKind(bytes) !== "glb" || bytes.length < 20) return [];
    if (bytes[16] !== 0x4a || bytes[17] !== 0x53 || bytes[18] !== 0x4f || bytes[19] !== 0x4e) {
      return [];
    }
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const length = view.getUint32(12, true);
    if (!length || 20 + length > bytes.length) return [];
    const text = new TextDecoder().decode(bytes.subarray(20, 20 + length));
    const ids = [];
    for (const match of text.matchAll(/tripo_node_([a-z0-9][a-z0-9-]{7,127})/gi)) {
      const id = match[1].toLowerCase();
      if (!ids.includes(id)) ids.push(id);
    }
    return ids;
  } catch {
    return [];
  }
}

// Unverifiable files (no operator node name) pass; a file that carries ids
// must have one of the stems the project detail vouches for.
function glbContentVerified(buffer, stems) {
  const ids = glbContentIds(buffer);
  if (!ids.length || !stems.length) return true;
  return ids.some((id) => stems.includes(id));
}

async function openProjectAndCapture(projectId, stems = []) {
  if (!projectId) throw new Error("Meshport could not identify this model in Tripo.");
  const link = `https://studio.tripo3d.ai/workspace/generate/${encodeURIComponent(projectId)}`;
  const startedAt = Date.now();
  setStatus("Opening the model in Tripo to read its GLB...", "busy");

  let tab;
  try {
    tab = await chrome.tabs.create({ url: link, active: false });
  } catch {
    throw new Error("Could not open the model in Tripo. Check that the Tripo tab is still open.");
  }

  const deadline = startedAt + CAPTURE_OPEN_TIMEOUT;
  let shownSecond = 0;
  const probed = new Set();
  try {
    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, CAPTURE_POLL_MS));
      const response = await chrome.runtime.sendMessage({
        type: "get-tripo-requests",
        tabId: tab.id,
      }).catch(() => null);
      const fresh = (value) => value?.url && (value.capturedAt || 0) >= startedAt - 1000;
      const own = (response?.entries || []).filter(fresh);
      const others = stems.length ? (response?.recent || []).filter(fresh) : [];
      const byStem = [...own, ...others]
        .filter((capture) => stems.length && tripoModelMatchesStem(capture.url, stems))
        .sort((a, b) => (b.capturedAt || 0) - (a.capturedAt || 0))[0];
      if (byStem?.url) {
        logDownload("helper-stem-match", { url: byStem.url, stems });
        return { url: byStem.url };
      }

      if (!stems.length) {
        // Without an operator id, only trust files explicitly bound to this
        // project by the browser request observer or its document URL.
        const firstOwn = own.filter((capture) => capture.projectId === projectId
          || tripoProjectIdFromUrl(capture.doc || "") === projectId)
          .sort((a, b) => (a.capturedAt || 0) - (b.capturedAt || 0))[0];
        if (firstOwn?.url) {
          logDownload("helper-first-glb", { url: firstOwn.url });
          return { url: firstOwn.url };
        }
      } else {
        // A preload of another asset can arrive before the model. Verify the
        // files by content instead of trusting the load order.
        for (const capture of [...own].sort((a, b) => (a.capturedAt || 0) - (b.capturedAt || 0))) {
          if (probed.has(capture.url) || probed.size >= 6) continue;
          probed.add(capture.url);
          setStatus("Checking the model Tripo loaded...", "busy");
          try {
            const glb = await fetchGlbFromUrl(capture.url);
            const content = glb ? glbContentIds(glb) : [];
            // This fallback inspects otherwise unbound viewer captures. An
            // unlabelled GLB could be another asset preloaded by the page.
            if (glb && content.some((id) => stems.includes(id))) {
              logDownload("helper-content-match", { url: capture.url, content, stems });
              return { url: capture.url, glb };
            }
            logDownload("helper-content-rejected", { url: capture.url, content, stems });
          } catch {
            // Broken link; keep polling.
          }
        }
      }

      const elapsed = Math.round((Date.now() - startedAt) / 1000);
      if (elapsed >= shownSecond + 5) {
        shownSecond = elapsed;
        setStatus(`Opening the model in Tripo to read its GLB... ${elapsed}s`, "busy");
      }
    }
  } finally {
    if (tab?.id) chrome.tabs.remove(tab.id).catch(() => {});
  }

  throw new Error(
    stems.length
      ? "Tripo loaded previews but not this model's GLB. Open the model and press Download again."
      : "Tripo opened this model without its GLB. Open the model and try again.",
  );
}

async function getLibraryFromTab(onProgress = () => {}) {
  const cachedProjects = () => {
    const cached = readStoredJson(LIBRARY_KEY);
    return Array.isArray(cached?.projects) ? cached.projects : [];
  };

  const tab = await getTripoTab();
  let response;
  const requestId = crypto.randomUUID();
  const projectsById = new Map();
  const receiveProgress = (message, sender) => {
    if (message?.type !== "meshport-library-progress" || message.requestId !== requestId
      || sender?.tab?.id !== tab.id || !Array.isArray(message.projects)) return;
    for (const project of message.projects) {
      if (typeof project?.id === "string") projectsById.set(project.id, project);
    }
    onProgress([...projectsById.values()], message.info || {});
  };
  chrome.runtime.onMessage.addListener(receiveProgress);
  try {
    response = await chrome.tabs.sendMessage(tab.id, { type: "get-tripo-library", requestId });
  } catch {
    const projects = cachedProjects();
    if (projects.length) return { projects, cached: true };
    throw new Error("Reload the Tripo tab so Meshport can read the library.");
  } finally {
    chrome.runtime.onMessage.removeListener(receiveProgress);
  }
  if (!response?.ok) {
    const projects = cachedProjects();
    if (projects.length) return { projects, cached: true };
    throw new Error(response?.error || "Could not read the Tripo library.");
  }

  const projects = Array.isArray(response.projects) ? response.projects : [];
  writeStoredJson(LIBRARY_KEY, { at: Date.now(), projects });
  return { projects, cached: false };
}

async function resolveLibraryEntry(entry, force = false) {
  if (!entry?.projectId) throw new Error("Meshport could not identify this model in Tripo.");

  const matchesEntry = (url) => tripoModelMatchesStem(url, entry.stem);
  if (entry.url && !matchesEntry(entry.url)) {
    entry.url = "";
    entry.resolvedAt = 0;
  }
  if (
    !force
    && entry.url
    && Date.now() - (entry.resolvedAt || 0) < MODEL_LINK_TTL
  ) {
    return entry.url;
  }

  const links = loadModelLinks();
  const cached = links[entry.projectId];
  const cachedStem = cached?.stem || tripoFileStem(cached?.url);
  const cachedMatches = !entry.stem
    || (cachedStem ? entry.stem === cachedStem : tripoModelMatchesStem(cached?.url, entry.stem));
  if (
    !force
    && cached?.url
    && Date.now() - (cached.at || 0) < MODEL_LINK_TTL
    && cachedMatches
  ) {
    entry.url = cached.url;
    entry.stem = entry.stem || cachedStem;
    entry.operatorId = entry.operatorId || cached.operatorId || "";
    entry.artifacts = entry.artifacts?.length ? entry.artifacts : cached.artifacts || [];
    entry.resolvedAt = cached.at;
    if (!entry.name && cached.name) entry.name = cached.name;
    return entry.url;
  }

  const tab = await getTripoTab();
  let response;
  try {
    response = await chrome.tabs.sendMessage(tab.id, {
      type: "resolve-tripo-project",
      projectId: entry.projectId,
    });
  } catch {
    throw new Error("Reload the Tripo tab so Meshport can read the library.");
  }
  if (!response?.ok) {
    throw new Error(response?.error || "Tripo did not return a model link.");
  }

  entry.url = response.url;
  entry.stem = response.stem || tripoFileStem(response.url);
  entry.operatorId = response.operatorId || "";
  entry.artifacts = Array.isArray(response.artifacts) ? response.artifacts : [];
  entry.resolvedAt = Date.now();
  if (!entry.name && response.name) entry.name = response.name;
  links[entry.projectId] = {
    url: entry.url,
    at: entry.resolvedAt,
    name: entry.name || "",
    stem: entry.stem,
    operatorId: entry.operatorId,
    artifacts: entry.artifacts,
  };
  saveModelLinks(links);
  return entry.url;
}

function buildEntries(links, projects) {
  if (!projects.length) {
    return links.map((link) => ({
      kind: "captured",
      url: link.url,
      capturedAt: link.capturedAt || 0,
      name: "",
      cover: "",
      projectId: "",
      scope: "tab",
    }));
  }

  return projects.map((project) => ({
    kind: "library",
    projectId: project.id,
    url: "",
    stem: "",
    operatorId: "",
    artifacts: [],
    resolvedAt: 0,
    capturedAt: Date.parse(project.createdAt) || 0,
    name: project.name || "",
    cover: project.cover || "",
    scope: project.scope || "mine",
  }));
}

function formatAge(age) {
  if (age < 60_000) return "just now";
  const minutes = Math.floor(age / 60_000);
  if (minutes < 60) return `${minutes} min ago`;
  return `${Math.floor(minutes / 60)} h ago`;
}

function isModelUrl(url) {
  return /tripo-studio/i.test(url) && /tripo_pbr_model_/i.test(url);
}

async function getLinksFromActiveTab() {
  const tab = await getActiveTab();
  const all = new Map();

  const add = (url, capturedAt = 0) => {
    if (!isTripoGlbUrl(url)) return;
    const clean = url.split("#")[0];
    const parsed = new URL(clean);
    const key = `${parsed.origin}${parsed.pathname}`;
    const previous = all.get(key);
    if (!previous || capturedAt > previous.capturedAt) {
      all.set(key, { url: clean, capturedAt });
    }
  };

  const remembered = await chrome.runtime.sendMessage({ type: "get-tripo-requests", tabId: tab.id }).catch(() => null);
  for (const entry of remembered?.entries || []) add(entry.url, entry.capturedAt || 0);
  for (const entry of remembered?.recent || []) add(entry.url, entry.capturedAt || 0);

  try {
    const response = await chrome.tabs.sendMessage(tab.id, { type: "scan-tripo-links" });
    for (const link of response?.links || []) add(link);
    if (!response?.links?.length) await scanPageInTab(tab.id, add);
  } catch {
    await scanPageInTab(tab.id, add);
  }

  return [...all.values()]
    .sort((a, b) => {
      const aModel = isModelUrl(a.url) ? 1 : 0;
      const bModel = isModelUrl(b.url) ? 1 : 0;
      if (aModel !== bModel) return bModel - aModel;
      return (b.capturedAt || 0) - (a.capturedAt || 0);
    })
    .slice(0, 50);
}

function selectEntry(entry, focus = false) {
  if (!entry) return;
  const key = entryKey(entry);
  const changed = key !== selectionKey;
  selectedEntry = entry;
  selectionKey = key;
  rememberSelection(entry);

  for (const button of linksList.querySelectorAll(".model")) {
    const isSelected = button.dataset.key === key;
    button.setAttribute("aria-selected", String(isSelected));
    button.tabIndex = isSelected ? 0 : -1;
    if (isSelected && focus) button.focus();
  }

  baseNameInput.value = baseNameFromEntry(entry);
  if (changed) {
    inspectedKey = "";
    lastStats = null;
    lastPreviews = [];
    clearTextures();
    previewEpoch += 1;
    previewPanel.hidden = true;
    previewOpen.textContent = "Open preview";
    previewImage.removeAttribute("src");
    previewState = { angle: -0.62, elevation: 0.34, zoom: 1 };
    previewRenderScheduled = false;
    previewNeedsBuffer = false;
  }
  renderDiagnostics();
  updateActionState();
}

function entryByKey(key) {
  return currentModelEntries.find((entry) => entryKey(entry) === key) || null;
}

function visibleEntries() {
  return MeshportLibraryFilter.filterLibraryEntries(currentModelEntries, {
    query: libraryQuery,
    sort: librarySort,
    titleOf: entryTitle,
  });
}

// Search, sort, and selection all work on the list the last scan produced.
// Nothing here asks a platform for data again.
function setLibraryEntries(entries) {
  currentModelEntries = entries.filter((entry) => entry.url || entry.projectId);
  const keys = new Set(currentModelEntries.map((entry) => entryKey(entry)));
  for (const key of [...selectedKeys]) {
    const entry = currentModelEntries.find((item) => entryKey(item) === key);
    if (!keys.has(key) || (entry && meshyNeedsLink(entry))) selectedKeys.delete(key);
  }
  renderModels();
}

function fillLinks(entries) {
  setLibraryEntries(entries);
}

function applyQuery(value) {
  libraryQuery = String(value || "");
  searchInput.value = libraryQuery;
  searchClear.hidden = !libraryQuery;
  renderModels();
}

let searchTimer = 0;

function setSort(next) {
  librarySort = next === "name" ? "name" : "date";
  sortDateButton.setAttribute("aria-pressed", String(librarySort === "date"));
  sortNameButton.setAttribute("aria-pressed", String(librarySort === "name"));
  renderModels();
}

function applyActiveSelection(entry) {
  if (!entry) return;
  selectedEntry = entry;
  selectionKey = entryKey(entry);
  for (const button of linksList.querySelectorAll(".model")) {
    const isSelected = button.dataset.key === selectionKey;
    button.setAttribute("aria-selected", String(isSelected));
    button.tabIndex = isSelected ? 0 : -1;
  }
  updateActionState();
}

function renderModels() {
  scanToken += 1; // older thumbnail jobs must not paint into this list
  const entries = visibleEntries();
  const filtering = Boolean(libraryQuery);
  linksList.replaceChildren();
  modelCount.textContent = filtering
    ? `${entries.length}/${currentModelEntries.length}`
    : String(entries.length);
  libraryTools.hidden = currentModelEntries.length === 0;
  selectBar.hidden = currentModelEntries.length === 0;

  if (!currentModelEntries.length) {
    selectedEntry = null;
    selectionKey = "";
    baseNameInput.value = "";
    clearTextures();
    const empty = document.createElement("div");
    empty.className = "empty";
    const icon = document.createElement("span");
    icon.className = "empty-icon";
    icon.innerHTML = MODEL_GLYPH;
    const text = document.createElement("p");
    text.textContent = workspaceMode ? "Import a GLB file to inspect, preview and export it." : "No model found. Reload the Tripo tab so Meshport can read your library.";
    const reload = document.createElement("button");
    reload.type = "button";
    reload.className = "empty-reload";
    reload.dataset.action = "reload-tab";
    reload.textContent = "Reload tab";
    empty.append(icon, text);
    if (!workspaceMode) empty.append(reload);
    linksList.append(empty);
    updateActionState();
    updateSelectionUi();
    return;
  }

  if (!entries.length) {
    selectedEntry = null;
    selectionKey = "";
    const empty = document.createElement("div");
    empty.className = "empty";
    const icon = document.createElement("span");
    icon.className = "empty-icon";
    icon.innerHTML = MODEL_GLYPH;
    const text = document.createElement("p");
    text.textContent = `No models match "${libraryQuery}".`;
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "empty-reload";
    clear.textContent = "Clear search";
    clear.addEventListener("click", () => applyQuery(""));
    empty.append(icon, text, clear);
    linksList.append(empty);
    updateActionState();
    updateSelectionUi();
    return;
  }

  const cards = [];
  entries.forEach((entry, index) => {
    const key = entryKey(entry);
    const needsLink = meshyNeedsLink(entry);
    const row = document.createElement("div");
    row.className = "model-row";
    row.dataset.key = key;
    row.classList.toggle("needs-link", needsLink);
    if (selectedKeys.has(key)) row.classList.add("picked");

    const button = document.createElement("button");
    button.type = "button";
    button.className = "model";
    button.dataset.key = key;
    button.dataset.index = String(index);
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", "false");
    button.tabIndex = -1;
    button.style.setProperty("--i", String(Math.min(index, 8)));
    button.title = `${entryTitle(entry)}. Double-click to download in the current format.`;

    const thumb = document.createElement("span");
    thumb.className = "model-thumb";
    thumb.innerHTML = `<span class="thumb-fallback">${MODEL_GLYPH}</span><img alt="" decoding="async">`;

    const text = document.createElement("span");
    text.className = "model-text";
    const name = document.createElement("span");
    name.className = "model-name";
    name.textContent = entryTitle(entry);
    const meta = document.createElement("span");
    meta.className = "model-meta";
    meta.textContent = needsLink
      ? meshyNeedsLinkMeta(entry)
      : entryMeta(entry);
    text.append(name, meta);

    const pick = document.createElement("label");
    pick.className = "pick";
    pick.title = needsLink
      ? "Open this model once in Meshy, then rescan, to enable batch export"
      : `Select ${entryTitle(entry)} for the export queue`;
    const box = document.createElement("input");
    box.type = "checkbox";
    box.dataset.key = key;
    box.checked = selectedKeys.has(key);
    box.disabled = needsLink;
    box.setAttribute("aria-label", pick.title);
    const tick = document.createElement("span");
    tick.className = "pick-box";
    pick.append(box, tick);

    button.append(thumb, text);
    row.append(button, pick);
    linksList.append(row);
    cards.push(button);
  });

  const active = selectedEntry
    ? entries.find((entry) => entryKey(entry) === entryKey(selectedEntry))
    : null;
  if (active) applyActiveSelection(active);
  else selectEntry(restoreSelection(entries) || entries[0]);

  primeThumbnails(entries, cards);
  updateSelectionUi();
}

function toggleSelectedKey(key, checked) {
  if (!key) return;
  const entry = currentModelEntries.find((item) => entryKey(item) === key);
  if (checked && entry && meshyNeedsLink(entry)) return;
  if (checked) selectedKeys.add(key);
  else selectedKeys.delete(key);
  for (const row of linksList.querySelectorAll(".model-row")) {
    if (row.dataset.key !== key) continue;
    row.classList.toggle("picked", checked);
    const box = row.querySelector('input[type="checkbox"]');
    if (box) box.checked = checked;
  }
  updateSelectionUi();
}

function updateSelectionUi() {
  const count = selectedKeys.size;
  const visible = visibleEntries();
  const exportable = visible.filter((entry) => !meshyNeedsLink(entry));
  const visibleSelected = visible.filter((entry) => selectedKeys.has(entryKey(entry))).length;
  const exportableSelected = exportable.filter((entry) => selectedKeys.has(entryKey(entry))).length;
  const hiddenSelected = Math.max(0, count - visibleSelected);
  selectCount.textContent = count
    ? `${count} selected${hiddenSelected ? `, ${visibleSelected} shown` : ""}`
    : "None selected";
  // A Meshy model with no captured link cannot be selected, so it must not
  // keep Select all enabled after every exportable model is picked.
  selectAllButton.disabled = exportable.length === 0 || exportableSelected >= exportable.length;
  selectClearButton.disabled = count === 0;
  // Hidden models are deliberately never exported, so the button counts what
  // the queue will actually receive.
  exportSelectedButton.disabled = exportableSelected === 0;
  exportSelectedButton.textContent = exportableSelected ? `Export ${exportableSelected}` : "Export";
}

function primeThumbnails(entries, cards) {
  thumbnailObserver?.disconnect();
  thumbnailObserver = new IntersectionObserver((records) => {
    for (const record of records) {
      if (!record.isIntersecting) continue;
      const card = record.target;
      const entry = entries[Number(card.dataset.index)];
      if (!entry) continue;
      const key = thumbnailKey(entry);
      const cached = thumbnailCache[key];
      if (cached) {
        setThumbnail(card, cached);
        thumbnailObserver.unobserve(card);
        continue;
      }
      if (card.dataset.queued === "1") continue;
      card.dataset.queued = "1";
      card.classList.add("loading");
      thumbnailQueue = thumbnailQueue
        .then(() => generateThumbnail(entry, card, scanToken, key))
        .catch(() => {});
    }
  }, { root: linksList, rootMargin: "48px 0px", threshold: 0.01 });

  cards.forEach((card) => {
    const entry = entries[Number(card.dataset.index)];
    if (!entry) return;
    if (entry.cover) {
      const image = card.querySelector(".model-thumb img");
      if (image) {
        image.referrerPolicy = "no-referrer";
        image.src = entry.cover;
        card.classList.add("has-thumb");
      }
      return;
    }
    const cached = thumbnailCache[thumbnailKey(entry)];
    if (cached) {
      setThumbnail(card, cached);
    } else {
      card.dataset.queued = "0";
      thumbnailObserver.observe(card);
    }
  });
}

function downloadBlob(blob, filename) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    let downloadId = null;
    let settled = false;
    const finish = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      chrome.downloads.onChanged.removeListener(onChanged);
      URL.revokeObjectURL(objectUrl);
      if (error) reject(error);
      else resolve(downloadId);
    };
    const onChanged = (delta) => {
      if (delta.id !== downloadId) return;
      if (delta.state?.current === "complete") finish();
      if (delta.state?.current === "interrupted") {
        finish(new Error(`Download interrupted: ${delta.error?.current || "browser error"}.`));
      }
    };
    const timer = setTimeout(() => {
      finish(new Error("The browser did not finish the download within 10 minutes."));
    }, 10 * 60 * 1000);
    chrome.downloads.onChanged.addListener(onChanged);
    chrome.downloads.download({
      url: objectUrl,
      filename: downloadPath(filename),
      conflictAction: "uniquify",
      saveAs: Boolean(settings.askSave),
    }, (startedId) => {
      const error = chrome.runtime.lastError;
      if (error || !Number.isInteger(startedId)) {
        finish(new Error(error?.message || "The browser did not accept the download."));
        return;
      }
      downloadId = startedId;
      // onChanged can fire before this callback for very small downloads.
      // This lookup also handles downloads that completed before the listener was ready.
      chrome.downloads.search({ id: downloadId }, (matches) => {
        const queryError = chrome.runtime.lastError;
        if (queryError) {
          finish(new Error(queryError.message));
          return;
        }
        const state = matches?.[0]?.state;
        if (state === "complete") finish();
        if (state === "interrupted") {
          finish(new Error(`Download interrupted: ${matches[0].error || "browser error"}.`));
        }
      });
    });
  });
}

async function askSandbox({ type, key, buffer, format, options, baseName }, timeout = 120000) {
  await sandboxReady();
  return new Promise((resolve, reject) => {
    const id = ++jobId;
    const onMessage = (event) => {
      if (event.source !== sandboxFrame.contentWindow || event.data?.id !== id) return;
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      if (event.data.ok) resolve(event.data);
      else reject(new Error(event.data.error || "Conversion failed"));
    };
    const timer = setTimeout(() => {
      window.removeEventListener("message", onMessage);
      reject(new Error("The converter did not respond. Reload the extension and try again."));
    }, timeout);
    window.addEventListener("message", onMessage);

    const payload = { type, id, key, format, options, baseName };
    const transfer = [];
    if (buffer) {
      payload.buffer = buffer;
      transfer.push(buffer);
    }
    sandboxFrame.contentWindow.postMessage(payload, "*", transfer);
  });
}

async function fetchArrayBuffer(url, owner = "Tripo") {
  if (typeof url !== "string" || !/^https:\/\//i.test(url)) {
    throw new Error("Invalid download link. Expected an HTTPS URL.");
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120000);
  let response;
  try {
    response = await fetch(url, { credentials: "omit", redirect: "follow", signal: controller.signal });
    if (response.status === 403) throw new Error(`The ${owner} download link expired.`);
    if (!response.ok) throw new Error(`Download failed: ${response.status} ${response.statusText}`);
    const declared = Number(response.headers.get("content-length"));
    if (declared > MESHPORT_MAX_FILE_BYTES) throw new Error("Model exceeds the 512 MB safety limit.");
    if (!response.body) {
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength > MESHPORT_MAX_FILE_BYTES) throw new Error("Model exceeds the 512 MB safety limit.");
      return buffer;
    }
    const reader = response.body.getReader();
    const chunks = [];
    let size = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MESHPORT_MAX_FILE_BYTES) throw new Error("Model exceeds the 512 MB safety limit.");
        chunks.push(value);
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
    const output = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      output.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return output.buffer;
  } catch (error) {
    if (error.name === "AbortError") throw new Error("Download timed out after 2 minutes.");
    throw new Error(`Download failed: ${error.message}. Reload the model page and try again.`);
  } finally {
    clearTimeout(timeout);
  }
}

function isExpiredLinkError(error) {
  return /expired|\b403\b/i.test(error?.message || "");
}

function rememberModelLink(entry, url, at = Date.now()) {
  if (!entry?.projectId) return;
  const links = loadModelLinks();
  links[entry.projectId] = {
    url,
    at,
    name: entry.name || "",
    stem: entry.stem || tripoFileStem(url),
    operatorId: entry.operatorId || "",
    artifacts: Array.isArray(entry.artifacts) ? entry.artifacts : [],
  };
  saveModelLinks(links);
}

async function glbFromBytes(bytes) {
  const kind = meshportModelKind(bytes);
  if (kind === "glb") return bytes.buffer;
  if (kind === "zip") {
    const glb = await meshportGlbFromZip(bytes.buffer);
    if (glb) return glb.buffer;
  }
  return null;
}

async function fetchGlbFromUrl(url) {
  return glbFromBytes(new Uint8Array(await fetchArrayBuffer(url)));
}

// Tripo names FBX and OBJ sources directly; a GLB can only come from a .glb
// or .zip link, so skip the rest instead of downloading the whole file first.
const NON_GLB_URL = /\.(?:fbx|obj|gltf|usdz|dae|stl|ply)(?:$|[?#])/i;

// The library answer usually carries each finished model's signed link. Keep
// the entry updated when a link is refreshed, so the queue and the list point
// at the same URL.
function adoptMeshyEntry(entry, url) {
  entry.url = url;
  const index = currentModelEntries.findIndex((item) => entryKey(item) === entryKey(entry));
  if (index >= 0) currentModelEntries[index] = entry;
  const meshyList = entriesByPlatform.meshy;
  const meshyIndex = meshyList.findIndex((item) => entryKey(item) === entryKey(entry));
  if (meshyIndex >= 0) meshyList[meshyIndex] = entry;
  if (selectedEntry && entryKey(selectedEntry) === entryKey(entry)) selectedEntry = entry;
}

async function ensureMeshyUrl(entry) {
  if (entry.url) return entry.url;
  if (!entry.projectId) {
    throw new Error("Meshy did not send a task id for this model. Rescan and try again.");
  }
  setStatus(`Reading ${entryTitle(entry)} from Meshy...`, "busy");
  const response = await getMeshyUrlResponse(entry.projectId);
  const url = typeof response?.url === "string" ? response.url : "";
  if (!url) throw new Error("Meshy has no GLB ready for this model yet.");
  adoptMeshyEntry(entry, url);
  if (response.previewUrl && !entry.previewUrl) entry.previewUrl = response.previewUrl;
  return url;
}

// Meshy signs its GLB links and the signature expires. When a download comes
// back expired, ask the Meshy tab to re-read the library for that task first;
// the status endpoint is a token-only fallback.
async function fetchMeshyGlb(entry, allowRefresh = true) {
  await ensureMeshyUrl(entry);
  let bytes;
  try {
    bytes = new Uint8Array(await fetchArrayBuffer(entry.url, "Meshy"));
  } catch (error) {
    if (!allowRefresh || !isExpiredLinkError(error)) throw error;
    setStatus("Refreshing the Meshy link...", "busy");
    const response = await getMeshyUrlResponse(entry.projectId, { fresh: true }).catch(() => null);
    const url = typeof response?.url === "string" ? response.url : "";
    if (!url) throw new Error("The Meshy link expired. Rescan the Meshy library, then retry.");
    adoptMeshyEntry(entry, url);
    try {
      return await fetchMeshyGlb(entry, false);
    } catch {
      throw new Error("The Meshy link expired. Rescan the Meshy library, then retry.");
    }
  }
  if (meshportModelKind(bytes) !== "glb") {
    throw new Error("Meshy sent a file Meshport could not read as GLB.");
  }
  // Callers hand the result to the converter sandbox as a transfer, and only
  // an ArrayBuffer is transferable.
  return bytes.buffer;
}

// Resolves one model's GLB bytes. The single download and the export queue
// both go through here, so a batch never quietly reimplements the rules about
// which Tripo file is trusted.
async function fetchEntryBuffer(entry, options = {}) {
  if (!entry) throw new Error("No model selected.");
  if (entry.kind === "local") {
    const file = localFiles.get(entry.projectId);
    if (!file) throw new Error("This file is no longer loaded. Import it again.");
    return MeshportLocalSource.readGlbFile(file);
  }
  if (entry.kind === "meshy") {
    logDownload("download-start", {
      projectId: entry.projectId,
      name: entry.name,
    });
    return fetchMeshyGlb(entry);
  }

  await refreshCapturedModels();
  logDownload("download-start", {
    projectId: entry.projectId,
    name: entry.name,
    stem: entry.stem,
    operatorId: entry.operatorId,
  });
  const candidates = [];
  let lastError = null;
  const add = (url) => {
    if (!url || candidates.includes(url)) return;
    const stems = acceptedStems(entry);
    if (stems.length && !tripoModelMatchesStem(url, stems)) return;
    candidates.push(url);
  };

  if (entry.projectId) {
    // The project detail link is the one Tripo names for this project. Prefer
    // it over viewer captures, which can belong to another library card.
    try {
      const detailUrl = await resolveLibraryEntry(entry);
      logDownload("detail", {
        url: detailUrl,
        stem: entry.stem,
        operatorId: entry.operatorId,
        artifacts: entry.artifacts,
        name: entry.name,
      });
      add(detailUrl);
    } catch (error) {
      logDownload("detail-failed", { error: error.message });
      lastError = error;
    }
    add(entry.url);
    // A capture only counts when its file id is one the project detail
    // reports, so previews of other assets loaded by the page never win.
    add(capturedLinkFor(entry.projectId, acceptedStems(entry)));
  } else {
    add(entry.url);
  }
  logDownload("candidates", { candidates, stems: acceptedStems(entry) });

  for (const url of [...candidates]) {
    if (NON_GLB_URL.test(url)) continue;
    setStatus("Downloading Tripo GLB...", "busy");
    try {
      const glb = await fetchGlbFromUrl(url);
      if (glb && glbContentVerified(glb, acceptedStems(entry))) {
        logDownload("chosen", { url, content: glbContentIds(glb) });
        entry.url = url;
        entry.stem = entry.stem || tripoFileStem(url);
        entry.resolvedAt = Date.now();
        rememberModelLink(entry, url, entry.resolvedAt);
        return glb;
      }
      logDownload("rejected-content", {
        url,
        content: glb ? glbContentIds(glb) : [],
        stems: acceptedStems(entry),
      });
    } catch (error) {
      lastError = error;
      if (!entry.projectId || !isExpiredLinkError(error)) continue;
      try {
        setStatus("Refreshing the Tripo link...", "busy");
        const refreshed = await resolveLibraryEntry(entry, true);
        const glb = await fetchGlbFromUrl(refreshed);
        if (glb && glbContentVerified(glb, acceptedStems(entry))) {
          logDownload("chosen", { url: refreshed, content: glbContentIds(glb) });
          entry.resolvedAt = Date.now();
          rememberModelLink(entry, refreshed, entry.resolvedAt);
          return glb;
        }
      } catch {
        // Fall through to the next candidate.
      }
    }
  }

  if (!entry.projectId) {
    throw new Error(
      isExpiredLinkError(lastError)
        ? "The Tripo link expired. Open the model in Tripo, then scan again."
        : "This model is not a GLB file.",
    );
  }

  // A batch should not walk the user's Tripo tab through models one by one.
  if (options.allowTabNavigation === false) {
    throw new Error("Open this model in Tripo once, then rescan before queuing it.");
  }

  setStatus("Tripo stores this model in another format. Opening it to read the GLB...", "busy");
  const captured = await openProjectAndCapture(entry.projectId, acceptedStems(entry));
  const glb = captured.glb || await fetchGlbFromUrl(captured.url);
  if (!glb) throw new Error("Tripo loaded this model without a GLB.");
  logDownload("chosen-helper", { url: captured.url, content: glbContentIds(glb) });
  entry.url = captured.url;
  entry.stem = entry.stem || tripoFileStem(captured.url);
  entry.resolvedAt = Date.now();
  rememberModelLink(entry, captured.url, entry.resolvedAt);
  return glb;
}

function fetchSelectedBuffer() {
  return fetchEntryBuffer(selectedEntry);
}

// Some models only exist on Tripo as an FBX (quad topology, for example). The
// FBX card downloads that native file straight from the project detail link,
// exactly as Tripo stores it, instead of converting a GLB.
async function fetchNativeModel(entry) {
  if (!entry?.projectId) {
    throw new Error("Open the model in Tripo so Meshport can find its native file.");
  }
  const url = await resolveLibraryEntry(entry, true);
  const bytes = new Uint8Array(await fetchArrayBuffer(url));
  const kind = meshportModelKind(bytes);
  const urlExt = /\.(fbx|zip|glb)(?:$|[?#])/i.exec(url)?.[1].toLowerCase() || "";
  const ext = kind === "fbx" || kind === "zip" || kind === "glb" ? kind : urlExt;
  if (!ext) {
    throw new Error("Tripo has no FBX or GLB stored for this model.");
  }
  return {
    bytes,
    ext,
    note: ext === "fbx" ? "" : `Tripo keeps this model as ${ext.toUpperCase()}, saved that instead.`,
  };
}

async function runSandboxJob(request, fallbackUrl, entry = null) {
  try {
    return await askSandbox(request);
  } catch (error) {
    if (!request.buffer && /Decode the file first/i.test(error.message) && (entry || fallbackUrl)) {
      request.buffer = entry ? await fetchEntryBuffer(entry) : await fetchArrayBuffer(fallbackUrl);
      return askSandbox(request);
    }
    throw error;
  }
}

function convertEntry(entry, key, format, buffer, baseName, convertPng = pngCheckbox.checked) {
  const png = (format === "obj" || format === "gltf") && convertPng;
  return runSandboxJob({
    type: "convert",
    key,
    buffer,
    format,
    options: { png, baseName },
    baseName,
  }, entry?.url || "", entry);
}

function convertSelected(key, format, buffer, baseName) {
  return convertEntry(selectedEntry, key, format, buffer, baseName);
}

function formatBytes(size) {
  if (!size) return "0 B";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function describeStats(stats) {
  if (!stats) return "";
  const parts = [];
  if (stats.triangles) parts.push(`${stats.triangles.toLocaleString()} triangles`);
  if (stats.textures?.length) parts.push(`${stats.textures.length} texture(s)`);
  return parts.join(" · ");
}

function renderDiagnostics() {
  diagnosticsList.replaceChildren();
  diagnosticsBox.hidden = !selectedEntry;
  if (!selectedEntry) return;
  const { warnings, errors } = MeshportExportTools.diagnostics(
    currentFormat(), selectedEntry.kind === "local" ? "local" : selectedEntry.kind === "meshy" ? "meshy" : "tripo", lastStats,
  );
  const items = [
    ...errors.map((text) => ({ text, level: "error" })),
    ...warnings.map((text) => ({ text, level: "warning" })),
  ];
  if (!lastStats && currentFormat() !== "fbx") {
    items.push({ text: "Inspect the model to check its geometry and textures.", level: "info" });
  }
  if (!items.length) items.push({ text: "No compatibility problems detected.", level: "ok" });
  for (const item of items) {
    const li = document.createElement("li");
    li.dataset.level = item.level;
    li.textContent = item.text;
    diagnosticsList.append(li);
  }
}

/** Validate decoded geometry before any conversion or file download. */
function assertCompatible(format, entry, stats) {
  const { errors } = MeshportExportTools.diagnostics(
    format, entry.kind === "local" ? "local" : entry.kind === "meshy" ? "meshy" : "tripo", stats,
  );
  if (errors.length) throw new Error(errors.join(" "));
}

async function inspectModel(entry, key, buffer) {
  return runSandboxJob({
    type: "inspect", key, buffer, baseName: baseNameFromEntry(entry),
  }, entry.url || "", entry);
}

async function renderInteractivePreview(first = false) {
  if (!selectedEntry || previewPanel.hidden) return;
  if (previewRenderPending) {
    previewRenderScheduled = true;
    previewNeedsBuffer ||= first;
    return;
  }
  previewRenderPending = true;
  const epoch = previewEpoch;
  const key = selectionKey;
  const entry = selectedEntry;
  try {
    const buffer = first ? await fetchEntryBuffer(entry) : null;
    if (epoch !== previewEpoch || previewPanel.hidden) return;
    const response = await runSandboxJob({
      type: "preview", key, buffer, options: { ...previewState },
    }, entry.url || "", entry);
    if (epoch === previewEpoch && selectionKey === key && !previewPanel.hidden) {
      previewImage.src = response.thumbnail;
    }
  } catch (error) {
    if (epoch === previewEpoch && !previewPanel.hidden) setStatus(`Preview: ${error.message}`, "error");
  } finally {
    previewRenderPending = false;
    if (previewRenderScheduled && !previewPanel.hidden) {
      const reload = previewNeedsBuffer;
      previewRenderScheduled = false;
      previewNeedsBuffer = false;
      void renderInteractivePreview(reload);
    }
  }
}

function scheduleInteractivePreview() {
  if (previewPanel.hidden) return;
  if (previewRenderPending) {
    previewRenderScheduled = true;
    return;
  }
  renderInteractivePreview();
}

function clearTextures() {
  previewUrls.forEach((url) => URL.revokeObjectURL(url));
  previewUrls = [];
  textureList.replaceChildren();
  textureBox.hidden = true;
}

function renderTextures(stats, previews) {
  clearTextures();
  const textures = stats?.textures || [];
  if (!textures.length) return;

  textureBox.hidden = false;
  textureSummary.textContent = `${textures.length} texture(s) · ${formatBytes(textures.reduce((total, item) => total + item.size, 0))}`;

  for (const texture of textures) {
    const item = document.createElement("li");
    const preview = previews.find((entry) => entry.name === texture.name)
      || previews.find((entry) => entry.role === texture.role);

    if (preview) {
      const url = URL.createObjectURL(new Blob([preview.thumb], { type: "image/webp" }));
      previewUrls.push(url);
      const image = document.createElement("img");
      image.src = url;
      image.alt = texture.role;
      item.append(image);
    } else {
      const placeholder = document.createElement("span");
      placeholder.className = "thumb-empty";
      placeholder.textContent = "?";
      item.append(placeholder);
    }

    const text = document.createElement("div");
    const role = document.createElement("strong");
    role.textContent = texture.role;
    const meta = document.createElement("span");
    const size = preview ? `${preview.width}×${preview.height} · ` : "";
    meta.textContent = `${size}${formatBytes(texture.size)} · ${texture.mimeType.replace("image/", "")}`;
    text.append(role, meta);
    item.append(text);

    textureList.append(item);
  }
}

function updateFormatUi() {
  const format = currentFormat();
  convertButton.textContent = FORMAT_LABELS[format] || "Download";
  const pngApplies = format === "obj" || format === "gltf";
  pngCheckbox.disabled = !pngApplies;
  pngRow.classList.toggle("disabled", !pngApplies);
}

// Platform state. Each platform keeps its own last list, so switching the
// source never carries a Meshy card into Tripo or the other way around.
const entriesByPlatform = { tripo: [], meshy: [], local: [] };

function renderMeshyEmpty(message) {
  scanToken += 1; // an in-flight Tripo scan must not overwrite this view
  currentModelEntries = [];
  entriesByPlatform.meshy = [];
  selectedEntry = null;
  selectionKey = "";
  baseNameInput.value = "";
  clearTextures();
  selectedKeys.clear();
  libraryQuery = "";
  searchInput.value = "";
  searchClear.hidden = true;
  linksList.replaceChildren();
  modelCount.textContent = "0";
  libraryTools.hidden = true;
  selectBar.hidden = true;
  updateSelectionUi();
  const empty = document.createElement("div");
  empty.className = "empty";
  const icon = document.createElement("span");
  icon.className = "empty-icon";
  icon.innerHTML = MODEL_GLYPH;
  const text = document.createElement("p");
  text.textContent = message;
  const rescan = document.createElement("button");
  rescan.type = "button";
  rescan.className = "empty-reload";
  rescan.textContent = "Rescan";
  rescan.addEventListener("click", () => scan());
  empty.append(icon, text, rescan);
  linksList.append(empty);
  updateActionState();
}

function renderPlatformView() {
  document.body.dataset.platform = platform;
  for (const [name, button] of Object.entries(platformButtons)) {
    button.setAttribute("aria-pressed", String(name === platform));
  }
  const list = entriesByPlatform[platform];
  if (workspaceMode) {
    fillLinks(list);
    return;
  }
  if (platform === "meshy") {
    if (list.length) {
      fillLinks(list);
      setStatus("Meshy selected. Showing your last scan.", "idle");
    } else {
      renderMeshyEmpty("Open a model in your Meshy workspace, then rescan.");
      setStatus("Meshy selected. Open a model at meshy.ai, then rescan.", "idle");
    }
    return;
  }
  if (list.length) {
    fillLinks(list);
    setStatus("Tripo selected. Showing your last scan.", "idle");
  } else {
    linksList.replaceChildren();
    const prompt = document.createElement("p");
    prompt.className = "empty";
    prompt.textContent = "Reading your Tripo library...";
    linksList.append(prompt);
    modelCount.textContent = "0";
    selectedEntry = null;
    selectionKey = "";
    selectedKeys.clear();
    libraryTools.hidden = true;
    selectBar.hidden = true;
    setStatus("Tripo selected. Rescan to read your library.", "idle");
    updateActionState();
    updateSelectionUi();
  }
}

function setPlatform(next) {
  if (next === platform) return;
  // A library scan or a conversion owns the shared busy state; switching
  // mid-flight would let its finally block re-enable controls too early.
  if (busy) return;
  entriesByPlatform[platform] = currentModelEntries.slice();
  platform = next;
  rememberPlatform();
  // A search for a Tripo model should not hide the Meshy list the moment you
  // switch sources, so the query resets with the library.
  libraryQuery = "";
  searchInput.value = "";
  searchClear.hidden = true;
  renderPlatformView();
  scan();
}

platformButtons.tripo.addEventListener("click", () => setPlatform("tripo"));
platformButtons.meshy.addEventListener("click", () => setPlatform("meshy"));

// Meshy. The workspace keeps its API on www.meshy.ai with session cookies,
// so the tab's content script answers for the library and for each model's
// signed GLB link.
async function sendMeshyMessage(type, payload = {}) {
  const MESHY_TAB_URLS = ["*://*.meshy.ai/*"];
  let tabs = [];
  try {
    tabs = await chrome.tabs.query({ url: MESHY_TAB_URLS });
  } catch {
    tabs = [];
  }
  if (!tabs.length) {
    throw new Error("Open your Meshy workspace in a browser tab, then rescan.");
  }
  let active = null;
  try {
    [active] = await chrome.tabs.query({ active: true, currentWindow: true, url: MESHY_TAB_URLS });
  } catch {
    active = null;
  }
  const ordered = active?.id ? [active, ...tabs.filter((tab) => tab.id !== active.id)] : tabs;
  let responseError = "";
  let unreachable = false;
  for (const tab of ordered) {
    try {
      const response = await chrome.tabs.sendMessage(tab.id, { type, ...payload });
      if (response?.ok) return response;
      if (response?.error) responseError = response.error;
    } catch {
      unreachable = true;
    }
  }
  throw new Error(
    responseError
      || (unreachable ? "Reload the Meshy tab so Meshport can read your session." : "Meshy did not answer."),
  );
}

function getMeshyLibraryResponse() {
  return sendMeshyMessage("get-meshy-library");
}

function getMeshyUrlResponse(taskId, { fresh = false } = {}) {
  return sendMeshyMessage("get-meshy-url", { taskId, fresh });
}

function meshyEntryFrom(model) {
  return {
    ...model,
    capturedAt: Date.now(),
    resolvedAt: Date.now(),
  };
}

async function scanMeshy() {
  const runId = ++scanRunId;
  scanButton.classList.add("spinning");
  const myPlatform = platform;
  try {
    setScanning(true, "Reading your Meshy library...");
    const response = await getMeshyLibraryResponse();
    if (runId !== scanRunId || platform !== myPlatform) return;
    const models = Array.isArray(response.models) ? response.models : [];
    if (!models.length) {
      renderMeshyEmpty("No models in your Meshy workspace yet. Create one, then rescan.");
      setStatus("No models in your Meshy workspace yet. Create one, then rescan.", "idle");
      return;
    }
    const entries = models.map(meshyEntryFrom);
    fillLinks(entries);
    entriesByPlatform.meshy = currentModelEntries.slice();
    const hint = response.captured ? " Showing the last scan." : "";
    setStatus(
      `${entries.length} model${entries.length === 1 ? "" : "s"} in your Meshy library.${hint}`,
      response.captured ? "idle" : "ok",
    );
  } catch (error) {
    if (runId !== scanRunId || platform !== myPlatform) return;
    renderMeshyEmpty(error.message);
    setStatus(error.message, "error");
  } finally {
    if (runId === scanRunId) {
      scanButton.classList.remove("spinning");
      setScanning(false);
    }
  }
}

async function scan() {
  if (workspaceMode) {
    renderPlatformView();
    return;
  }
  if (platform === "meshy") return scanMeshy();
  const runId = ++scanRunId;
  scanButton.classList.add("spinning");
  let progressRenderTimer = 0;
  let latestProgress = null;
  const paintProgress = () => {
    progressRenderTimer = 0;
    if (runId !== scanRunId || platform !== "tripo" || !latestProgress) return;
    const { projects, info } = latestProgress;
    fillLinks(buildEntries([], projects));
    entriesByPlatform.tripo = currentModelEntries.slice();
    setStatus(`Reading Tripo library... ${info.loaded || projects.length} models loaded`, "busy");
  };
  try {
    setScanning(true, "Reading your Tripo library...");
    const [linksResult, libraryResult] = await Promise.allSettled([
      getLinksFromActiveTab(),
      getLibraryFromTab((projects, info) => {
        if (runId !== scanRunId || platform !== "tripo") return;
        latestProgress = { projects, info };
        if (!progressRenderTimer) progressRenderTimer = setTimeout(paintProgress, 240);
      }),
      refreshCapturedModels(),
    ]);
    clearTimeout(progressRenderTimer);
    progressRenderTimer = 0;
    // A platform switch starts a new scan; this one is stale now.
    if (runId !== scanRunId) return;
    const links = linksResult.status === "fulfilled" ? linksResult.value : [];
    const projects = libraryResult.status === "fulfilled"
      ? libraryResult.value.projects || []
      : [];
    const entries = buildEntries(links, projects);
    if (platform !== "tripo") {
      // The scan finished while the Meshy view was open. Hold the result so
      // switching back shows it without a rescan.
      entriesByPlatform.tripo = entries.filter((entry) => entry.url || entry.projectId);
      setStatus("Scan finished while Meshy was open. Switch to Tripo to see the result.", "idle");
      return;
    }
    fillLinks(entries);
    entriesByPlatform.tripo = currentModelEntries.slice();

    const count = entries.length;
    const libraryError = libraryResult.status === "rejected"
      ? libraryResult.reason?.message || "Could not read the Tripo library."
      : "";
    const cachedLibrary = libraryResult.status === "fulfilled" && libraryResult.value.cached;

    if (!count) {
      setStatus(
        libraryError
          ? `No models found. ${libraryError}`
          : "Your Tripo library is empty. Create a model in Tripo, then rescan.",
        libraryError ? "error" : "idle",
      );
      return;
    }

    const fromLibrary = projects.length > 0;
    const hint = libraryError
      ? ` ${libraryError}`
      : cachedLibrary
        ? " Showing the last saved list."
        : "";
    setStatus(
      `${count} model${count === 1 ? "" : "s"} ${fromLibrary ? "in your Tripo library" : "found in this tab"}.${hint}`,
      fromLibrary && !libraryError && !cachedLibrary ? "ok" : "idle",
    );
  } catch (error) {
    if (runId !== scanRunId) return;
    setStatus(`Scan error: ${error.message}`, "error");
  } finally {
    clearTimeout(progressRenderTimer);
    if (runId === scanRunId) {
      scanButton.classList.remove("spinning");
      setScanning(false);
    }
  }
}

async function reloadActiveTab() {
  try {
    const tab = await getTripoTab();
    setStatus("Reloading the Tripo tab. The library loads when the page is ready.", "busy");
    await chrome.tabs.reload(tab.id);
    const onUpdated = (tabId, info) => {
      if (tabId !== tab.id || info.status !== "complete") return;
      chrome.tabs.onUpdated.removeListener(onUpdated);
      setTimeout(() => scanButton.click(), 1200);
    };
    chrome.tabs.onUpdated.addListener(onUpdated);
    setTimeout(() => chrome.tabs.onUpdated.removeListener(onUpdated), 30000);
  } catch (error) {
    setStatus(`Reload failed: ${error.message}`, "error");
  }
}

scanButton.addEventListener("click", scan);

function setFormat(value) {
  if (workspaceMode && value === "fbx") value = "glb";
  const input = formatInputs.find((entry) => entry.value === value);
  if (!input) return;
  input.checked = true;
  const chip = defaultFormatInputs.find((entry) => entry.value === value);
  if (chip) chip.checked = true;
  updateFormatUi();
  renderDiagnostics();
  savePreferences();
}

formatInputs.forEach((input) => {
  input.addEventListener("change", () => {
    setFormat(input.value);
    presetSelect.value = "";
    presetDelete.hidden = true;
  });
});

defaultFormatInputs.forEach((input) => {
  input.addEventListener("change", () => setFormat(input.value));
});

function populatePresets(selectedId = "") {
  presetSelect.replaceChildren(new Option("Choose a preset", ""));
  for (const preset of MeshportExportTools.presets(localStorage)) {
    presetSelect.add(new Option(preset.name, preset.id));
  }
  presetSelect.value = selectedId;
  presetDelete.hidden = !selectedId.startsWith("user-");
}

presetSelect.addEventListener("change", () => {
  const preset = MeshportExportTools.presets(localStorage)
    .find((item) => item.id === presetSelect.value);
  if (preset) {
    setFormat(preset.format);
    pngCheckbox.checked = preset.png;
    savePreferences();
  }
  presetDelete.hidden = !preset?.id.startsWith("user-");
});

presetSave.addEventListener("click", () => {
  try {
    const preset = MeshportExportTools.savePreset(
      localStorage, presetName.value, currentFormat(), pngCheckbox.checked,
    );
    presetName.value = "";
    populatePresets(preset.id);
    setStatus(`Preset "${preset.name}" saved.`, "ok");
  } catch (error) {
    setStatus(error.message, "error");
  }
});

presetDelete.addEventListener("click", () => {
  if (MeshportExportTools.removePreset(localStorage, presetSelect.value)) {
    populatePresets();
    setStatus("Custom preset deleted.", "ok");
  }
});

historyToggle.addEventListener("click", () => {
  showView(viewHistory.hidden ? "history" : "export");
});
historyClear.addEventListener("click", () => {
  MeshportExportTools.clearHistory(localStorage);
  renderHistory();
});

previewOpen.addEventListener("click", () => {
  if (!selectedEntry) {
    setStatus("Select a model first.", "error");
    return;
  }
  previewPanel.hidden = !previewPanel.hidden;
  previewOpen.textContent = previewPanel.hidden ? "Open preview" : "Close preview";
  if (!previewPanel.hidden) {
    previewEpoch += 1;
    renderInteractivePreview(true);
  } else {
    previewEpoch += 1;
    previewRenderScheduled = false;
    previewNeedsBuffer = false;
  }
});

previewReset.addEventListener("click", () => {
  previewState = { angle: -0.62, elevation: 0.34, zoom: 1 };
  scheduleInteractivePreview();
});

let previewDrag = null;
previewImage.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  previewDrag = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
  previewImage.setPointerCapture(event.pointerId);
});
previewImage.addEventListener("pointermove", (event) => {
  if (!previewDrag || event.pointerId !== previewDrag.pointerId) return;
  previewState.angle += (event.clientX - previewDrag.x) * 0.012;
  previewState.elevation = Math.max(-1.45, Math.min(1.45,
    previewState.elevation + (event.clientY - previewDrag.y) * 0.01));
  previewDrag.x = event.clientX;
  previewDrag.y = event.clientY;
  scheduleInteractivePreview();
});
previewImage.addEventListener("pointerup", () => { previewDrag = null; });
previewImage.addEventListener("pointercancel", () => { previewDrag = null; });
previewImage.addEventListener("wheel", (event) => {
  event.preventDefault();
  previewState.zoom = Math.max(0.45, Math.min(3,
    previewState.zoom * (event.deltaY > 0 ? 0.9 : 1.1)));
  scheduleInteractivePreview();
}, { passive: false });

viewToggle.addEventListener("click", () => {
  showView(viewSettings.hidden ? "settings" : "export");
});

askSaveCheckbox.addEventListener("change", () => {
  settings.askSave = askSaveCheckbox.checked;
  saveSettings();
  syncSettingsUi();
});

subfolderInput.addEventListener("input", () => {
  settings.subfolder = cleanSubfolder(subfolderInput.value);
  saveSettings();
  updatePathPreview();
});

subfolderInput.addEventListener("blur", () => {
  subfolderInput.value = settings.subfolder;
});

openDownloadsButton.addEventListener("click", () => {
  try {
    chrome.downloads.showDefaultFolder();
  } catch {
    setStatus("Could not open the Downloads folder.", "error");
  }
});

clearPreviewsButton.addEventListener("click", clearPreviewCache);

starOpen.addEventListener("click", () => {
  const state = starState();
  state.choice = "starred";
  saveStarState(state);
  starBox.hidden = true;
  chrome.tabs.create({ url: REPO_URL });
});

starDismiss.addEventListener("click", () => {
  const state = starState();
  state.choice = "never";
  saveStarState(state);
  starBox.hidden = true;
});

resetSettingsButton.addEventListener("click", () => {
  settings = { askSave: false, subfolder: "Meshport" };
  saveSettings();
  setFormat("stl");
  syncSettingsUi();
});

pngCheckbox.addEventListener("change", () => {
  savePreferences();
  presetSelect.value = "";
});

textureBox.addEventListener("toggle", () => {
  if (textureBox.open) textureBox.scrollIntoView({ block: "nearest", behavior: "smooth" });
});

linksList.addEventListener("click", (event) => {
  const button = event.target.closest(".model");
  if (button) {
    selectEntry(entryByKey(button.dataset.key));
    return;
  }
  if (event.target.closest('[data-action="reload-tab"]')) reloadActiveTab();
});

linksList.addEventListener("change", (event) => {
  const box = event.target.closest('.pick input[type="checkbox"]');
  if (!box) return;
  toggleSelectedKey(box.dataset.key, box.checked);
});

// Power users: a double-click downloads the card with the current format.
linksList.addEventListener("dblclick", (event) => {
  const button = event.target.closest(".model");
  if (button && !convertButton.disabled) convertButton.click();
});

linksList.addEventListener("keydown", (event) => {
  const buttons = [...linksList.querySelectorAll(".model")];
  const index = buttons.indexOf(document.activeElement);
  if (index < 0) return;

  let next = null;
  if (event.key === "ArrowDown") next = Math.min(index + 1, buttons.length - 1);
  if (event.key === "ArrowUp") next = Math.max(index - 1, 0);
  if (event.key === "Home") next = 0;
  if (event.key === "End") next = buttons.length - 1;
  if (next === null) return;

  event.preventDefault();
  selectEntry(entryByKey(buttons[next].dataset.key), true);
});

searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => applyQuery(searchInput.value), 80);
});

searchClear.addEventListener("click", () => {
  applyQuery("");
  searchInput.focus();
});

sortDateButton.addEventListener("click", () => setSort("date"));
sortNameButton.addEventListener("click", () => setSort("name"));

selectAllButton.addEventListener("click", () => {
  for (const row of linksList.querySelectorAll(".model-row")) {
    // A Meshy model with no captured link cannot be exported yet; selecting
    // it would only make the batch count lie.
    if (row.classList.contains("needs-link")) continue;
    selectedKeys.add(row.dataset.key);
    row.classList.add("picked");
    const box = row.querySelector('input[type="checkbox"]');
    if (box) box.checked = true;
  }
  updateSelectionUi();
});

selectClearButton.addEventListener("click", () => {
  selectedKeys.clear();
  for (const row of linksList.querySelectorAll(".model-row")) {
    row.classList.remove("picked");
    const box = row.querySelector('input[type="checkbox"]');
    if (box) box.checked = false;
  }
  updateSelectionUi();
});

// Batch export. The selection goes into a queue, and the queue drains one
// model at a time; each item keeps its own status so one failure never hides
// the rest of the batch.
const QUEUE_STORAGE_KEY = "meshport/queue/v1";
const QUEUE_STATUS_LABELS = {
  waiting: "Waiting",
  processing: "Exporting",
  completed: "Done",
  failed: "Failed",
  cancelled: "Cancelled",
};

function selectedEntries() {
  return visibleEntries().filter((entry) => selectedKeys.has(entryKey(entry)));
}

// Meshy only hands out signed GLB links in answers the workspace itself
// received. A model the sidebar never loaded has a task id but no link, and
// queuing it would just fail after the batch starts. Separate those before
// they become queue items.
function meshyNeedsLink(entry) {
  return entry.kind === "meshy" && !entry.url && Boolean(entry.projectId);
}

// The name is picked once per queue item, so retrying a failed download keeps
// the same stem instead of growing a new suffix every attempt.
function queuedBaseName(item) {
  if (item.baseName) return item.baseName;
  const fallback = item.entry ? baseNameFromEntry(item.entry) : "meshport-model";
  item.baseName = MeshportExportQueue.nextUniqueName(
    batchNames,
    sanitizeBaseName(item.name, fallback),
  );
  return item.baseName;
}

async function runQueueItem(item, { setDetail }) {
  const entry = item.entry;
  const format = item.format;
  if (!entry) throw new Error("This entry lost its model. Rescan and queue it again.");

  if (format === "fbx") {
    assertCompatible(format, entry, null);
    if (entry.kind === "meshy") {
      throw new Error("FBX is Tripo-only. Meshport reads only the GLB from Meshy.");
    }
    setDetail("Reading the project file...");
    const native = await fetchNativeModel(entry);
    const mimeType = native.ext === "zip"
      ? "application/zip"
      : native.ext === "glb"
        ? "model/gltf-binary"
        : "application/octet-stream";
    const fileName = `${queuedBaseName(item)}.${native.ext}`;
    setDetail(FORMAT_SAVE.fbx || "Saving FBX...");
    await downloadBlob(new Blob([native.bytes], { type: mimeType }), fileName);
    item.savedAs = fileName;
    recordCompletedExport(entry, format, fileName, native.bytes.byteLength);
    noteDownloadSuccess();
    return;
  }

  setDetail(FORMAT_PROGRESS[format] || "Downloading the GLB...");
  // A batch never walks the user's Tripo tab through models one by one.
  const buffer = await fetchEntryBuffer(entry, { allowTabNavigation: false });
  const baseName = queuedBaseName(item);
  const inspected = await inspectModel(entry, entryKey(entry), buffer);
  assertCompatible(format, entry, inspected.stats);
  setDetail(FORMAT_PROGRESS[format] || "Converting...");
  const response = await convertEntry(entry, entryKey(entry), format, null, baseName, item.png);
  const { result } = response;
  item.savedAs = result.fileName;
  setDetail(FORMAT_SAVE[format] || "Saving file...");
  await downloadBlob(new Blob([result.bytes], { type: result.mimeType }), result.fileName);
  recordCompletedExport(entry, format, result.fileName, result.bytes.byteLength);
  noteDownloadSuccess();
}

function queueItemNode(item) {
  const li = document.createElement("li");
  li.className = "queue-item";
  li.dataset.status = item.status;
  li.dataset.id = item.id;

  const head = document.createElement("div");
  head.className = "queue-head";
  const name = document.createElement("strong");
  name.className = "queue-name";
  name.textContent = item.name;
  const source = document.createElement("span");
  source.className = "queue-source";
  source.dataset.platform = item.platform;
  source.textContent = item.platform === "local" ? "Local" : item.platform === "meshy" ? "Meshy" : "Tripo";
  head.append(name, source);

  const line = document.createElement("div");
  line.className = "queue-line";
  const status = document.createElement("span");
  status.className = "queue-status";
  status.textContent = QUEUE_STATUS_LABELS[item.status] || item.status;
  const format = document.createElement("span");
  format.className = "queue-format";
  format.textContent = String(item.format || "stl").toUpperCase();
  line.append(status, format);
  if (item.detail) {
    const detail = document.createElement("span");
    detail.className = "queue-detail";
    detail.textContent = item.detail;
    line.append(detail);
  }

  const actions = document.createElement("div");
  actions.className = "queue-item-actions";
  if (item.status === "waiting") {
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "link-button";
    cancel.dataset.action = "cancel";
    cancel.textContent = "Cancel";
    actions.append(cancel);
  } else if (item.status === "failed") {
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "link-button";
    retry.dataset.action = "retry";
    retry.textContent = "Retry";
    actions.append(retry);
  }

  li.append(head, line, actions);
  return li;
}

let queueWasRunning = false;

function renderQueue() {
  if (!queue) return;
  const snapshot = queue.snapshot();
  const summary = snapshot.summary;
  queueCount.textContent = String(snapshot.items.length);

  const parts = [];
  if (summary.completed) parts.push(`${summary.completed} done`);
  if (summary.processing) parts.push(`${summary.processing} exporting`);
  if (summary.waiting) parts.push(`${summary.waiting} waiting`);
  if (summary.failed) parts.push(`${summary.failed} failed`);
  if (summary.cancelled) parts.push(`${summary.cancelled} cancelled`);
  queueSummaryLine.textContent = parts.join(" · ");
  // The empty state already explains the next step; a summary line above it
  // would only repeat that there is nothing here.
  queueSummaryLine.hidden = parts.length === 0;

  // The queue redraws on every progress detail. Keep the list's scroll and the
  // focused Cancel/Retry button so a running batch does not yank either away.
  const scrollTop = queueList.scrollTop;
  const active = document.activeElement;
  const focusAction = active?.dataset?.action && queueList.contains(active)
    ? active.dataset.action
    : "";
  const focusId = focusAction ? active.closest(".queue-item")?.dataset.id || "" : "";

  queueEmpty.hidden = snapshot.items.length > 0;
  queueList.replaceChildren();
  for (const item of snapshot.items) queueList.append(queueItemNode(item));
  queueList.scrollTop = scrollTop;

  if (focusId) {
    const row = [...queueList.querySelectorAll(".queue-item")]
      .find((item) => item.dataset.id === focusId);
    row?.querySelector(`[data-action="${focusAction}"]`)?.focus({ preventScroll: true });
  }

  queueResumeButton.hidden = !(summary.waiting && !snapshot.running);
  queueClearButton.hidden = !(summary.completed || summary.cancelled);
  // A hidden button still counts as a child, so :empty never matched here.
  queueToolbar.hidden = queueResumeButton.hidden && queueClearButton.hidden;

  const pending = summary.waiting + summary.processing + summary.failed;
  queueBadge.hidden = pending === 0;
  queueBadge.textContent = String(pending);

  if (queueWasRunning && !snapshot.running) {
    setStatus(
      summary.failed
        ? `Queue finished. ${summary.completed} exported, ${summary.failed} failed.`
        : `Queue finished. ${summary.completed} model${summary.completed === 1 ? "" : "s"} exported.`,
      summary.failed ? "error" : "ok",
    );
  }
  queueWasRunning = snapshot.running;
  if (queueRunning !== snapshot.running) {
    queueRunning = snapshot.running;
    syncBusyUi();
  }

  if (!snapshot.items.length) batchNames = new Set();
}

function saveQueueState(items) {
  if (workspaceMode) return;
  try {
    chrome.storage.session.set({ [QUEUE_STORAGE_KEY]: items }).catch(() => {});
  } catch {
    // Persistence is best effort.
  }
}

async function loadQueueState() {
  if (workspaceMode) return [];
  try {
    const stored = await chrome.storage.session.get(QUEUE_STORAGE_KEY);
    const items = stored?.[QUEUE_STORAGE_KEY];
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function exportSelection() {
  if (!queue) return;
  const format = currentFormat();
  if (format === "fbx" && platform === "meshy") {
    setStatus("Meshport reads only the GLB from Meshy. FBX is Tripo-only.", "error");
    return;
  }
  const selected = selectedEntries();
  if (!selected.length) {
    setStatus("Select at least one model first.", "idle");
    return;
  }
  const entries = selected.filter((entry) => !meshyNeedsLink(entry));
  const skipped = selected.length - entries.length;
  if (!entries.length) {
    setStatus(
      `${skipped} selected Meshy model${skipped === 1 ? " has" : "s have"} no download link. Open ${skipped === 1 ? "it" : "them"} once in Meshy, then rescan.`,
      "error",
    );
    return;
  }

  const added = queue.add(entries.map((entry) => ({
    entry,
    key: entryKey(entry),
    name: entryTitle(entry),
    platform: entry.kind === "local" ? "local" : entry.kind === "meshy" ? "meshy" : "tripo",
    format,
    png: pngCheckbox.checked,
  })));
  if (!added) {
    setStatus("Those models are already queued.", "idle");
    showView("queue");
    return;
  }

  const skippedHint = skipped
    ? ` Skipped ${skipped} Meshy model${skipped === 1 ? "" : "s"} without a download link; open ${skipped === 1 ? "it" : "them"} once in Meshy, then rescan.`
    : "";
  setStatus(
    `Queued ${added} model${added === 1 ? "" : "s"} as ${String(format).toUpperCase()}.${skippedHint}`,
    skipped ? "idle" : "ok",
  );
  showView("queue");
  queue.start();
}

exportSelectedButton.addEventListener("click", exportSelection);

queueList.addEventListener("click", (event) => {
  if (!queue) return;
  const action = event.target.closest("[data-action]");
  const row = event.target.closest(".queue-item");
  if (!action || !row) return;
  if (action.dataset.action === "cancel") queue.cancel(row.dataset.id);
  if (action.dataset.action === "retry") {
    queue.retry(row.dataset.id);
    queue.start();
  }
});

queueResumeButton.addEventListener("click", () => queue?.start());
queueClearButton.addEventListener("click", () => queue?.clearFinished());
queueToggle.addEventListener("click", () => {
  showView(viewQueue.hidden ? "queue" : "export");
});

inspectButton.addEventListener("click", async () => {
  const entry = selectedEntry;
  if (!entry) {
    setStatus("No model selected.", "error");
    return;
  }

  const key = selectionKey;
  try {
    setBusy(true, inspectedKey === key ? "Reading textures..." : "Downloading the GLB...");
    const buffer = await fetchSelectedBuffer();
    setBusy(true, "Decoding meshopt...");
    const response = await inspectModel(entry, key, buffer);
    inspectedKey = key;
    lastStats = response.stats;
    renderDiagnostics();
    lastPreviews = response.previews || [];
    renderTextures(response.stats, lastPreviews);
    const summary = describeStats(response.stats);
    setStatus(
      summary ? `${summary}.` : "No embedded textures found in this model.",
      "ok",
    );
  } catch (error) {
    setStatus(`Error: ${error.message}`, "error");
  } finally {
    setBusy(false);
  }
});

convertButton.addEventListener("click", async () => {
  const entry = selectedEntry;
  if (!entry) {
    setStatus("No model selected.", "error");
    return;
  }

  const key = selectionKey;
  try {
    const format = currentFormat();
    if (format === "fbx" && platform === "meshy") {
      setStatus("Meshport reads only the GLB from Meshy. FBX is Tripo-only.", "error");
      return;
    }
    if (format === "fbx") {
      assertCompatible(format, entry, null);
      setBusy(true, "Reading the project file...");
      const native = await fetchNativeModel(entry);
      const mimeType = native.ext === "zip"
        ? "application/zip"
        : native.ext === "glb"
          ? "model/gltf-binary"
          : "application/octet-stream";
      const fileName = `${currentBaseName(entry)}.${native.ext}`;
      setBusy(true, FORMAT_SAVE.fbx);
      await downloadBlob(new Blob([native.bytes], { type: mimeType }), fileName);
      logDownload("chosen-native", { ext: native.ext });
      recordCompletedExport(entry, format, fileName, native.bytes.byteLength);
      noteDownloadSuccess();
      setStatus(`${fileName} saved${native.note ? ` · ${native.note}` : ""}.`, "ok");
      return;
    }

    setBusy(true, inspectedKey === key ? "Building output..." : "Downloading the GLB...");
    const buffer = await fetchSelectedBuffer();
    setBusy(true, "Checking model compatibility...");
    const inspected = await inspectModel(entry, key, buffer);
    lastStats = inspected.stats;
    lastPreviews = inspected.previews || [];
    renderDiagnostics();
    assertCompatible(format, entry, inspected.stats);
    setBusy(true, FORMAT_PROGRESS[format] || "Converting...");
    const response = await convertSelected(key, format, null, currentBaseName(entry));
    inspectedKey = key;

    const { result } = response;
    setBusy(true, FORMAT_SAVE[format] || "Saving file...");
    await downloadBlob(new Blob([result.bytes], { type: result.mimeType }), result.fileName);
    recordCompletedExport(entry, format, result.fileName, result.bytes.byteLength);
    noteDownloadSuccess();

    if (textureBox.hidden) renderTextures(response.stats, lastPreviews);
    const summary = describeStats(response.stats);
    setStatus(
      `${result.fileName} saved${summary ? ` · ${summary}` : ""}.`,
      "ok",
    );
  } catch (error) {
    logDownload("error", { message: error.message });
    setStatus(`Error: ${error.message}`, "error");
  } finally {
    setBusy(false);
  }
});

async function importLocalFiles(files) {
  if (busy || queueRunning) return;
  const accepted = [];
  let rejected = 0;
  setBusy(true, "Checking files...");
  try {
    for (const file of files) {
      try {
        await MeshportLocalSource.validateGlbFile(file);
        const id = "local:" + crypto.randomUUID();
        localFiles.set(id, file);
        accepted.push({ kind: "local", projectId: id, name: file.name.replace(/\.glb$/i, ""), size: file.size, capturedAt: file.lastModified });
      } catch { rejected += 1; }
    }
    entriesByPlatform.local.push(...accepted);
    renderPlatformView();
    setStatus(accepted.length + " GLB file(s) imported." + (rejected ? " " + rejected + " rejected (invalid GLB or over 512 MB)." : ""), rejected ? "error" : "ok");
  } finally { setBusy(false); }
}

const preferences = loadPreferences();
populatePresets();
setFormat(preferences.format || "stl");
if (typeof preferences.png === "boolean") pngCheckbox.checked = preferences.png;
syncSettingsUi();
versionEl.textContent = chrome.runtime.getManifest().version;

// The queue restores before the first render so an interrupted batch reads
// honestly: items that were mid-flight come back as failed, not completed.
queue = MeshportExportQueue.createExportQueue({
  run: runQueueItem,
  persist: saveQueueState,
  onChange: renderQueue,
});
loadQueueState().then((stored) => {
  queue.restore(stored);
  // Restored items keep the name they already used, so new exports must not
  // hand the same stem to a second model.
  batchNames = new Set(
    queue
      .snapshot()
      .items.map((item) => String(item.baseName || "").toLowerCase())
      .filter(Boolean),
  );
  renderQueue();
});

if (workspaceMode) {
  document.body.classList.add("workspace-mode");
  document.getElementById("platforms").hidden = true;
  scanButton.hidden = true;
  localTools.hidden = false;
  for (const input of [...formatInputs, ...defaultFormatInputs]) {
    if (input.value === "fbx") input.closest("label").hidden = true;
  }
  localInput.addEventListener("change", () => { importLocalFiles([...localInput.files]); localInput.value = ""; });
  localDrop.addEventListener("dragover", (event) => event.preventDefault());
  localDrop.addEventListener("drop", (event) => { event.preventDefault(); importLocalFiles(event.dataTransfer.files); });
  localClear.addEventListener("click", () => {
    if (busy || queueRunning || queue.hasWaiting()) return setStatus("Finish the queue before clearing files.", "error");
    localFiles.clear();
    entriesByPlatform.local = [];
    selectedKeys.clear();
    selectedEntry = null;
    selectionKey = "";
    previewEpoch += 1;
    previewPanel.hidden = true;
    previewOpen.textContent = "Open preview";
    previewImage.removeAttribute("src");
    inspectedKey = "";
    lastStats = null;
    renderPlatformView();
    renderDiagnostics();
    setStatus("Imported files cleared.", "ok");
  });
  MeshportLocalSource.bindRodinForm();
} else {
  document.getElementById("open-workspace").addEventListener("click", () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("popup.html?workspace=1") });
  });
}
showView("export");
renderPlatformView();
updateActionState();
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", scan);
} else {
  scan();
}
