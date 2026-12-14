importScripts("shared.js");

const tabTripoRequests = new Map();
const tabDetailProjects = new Map();
const recentModels = [];
const projectOperators = new Map();
const STORAGE_PREFIX = "tripo-tab-";
const RECENT_KEY = "tripo-recent";
const OPERATORS_KEY = "tripo-operators";
const MAX_ENTRIES = 20;
const RECENT_LIMIT = 30;
const RECENT_TTL = 30 * 60 * 1000;
const OPERATOR_TTL = 30 * 60 * 1000;
const OPERATOR_LIMIT = 20;
const DETAIL_BIND_TTL = 2 * 60 * 1000;

function storageKey(tabId) {
  return `${STORAGE_PREFIX}${tabId}`;
}

function pruneRecent(list) {
  const cutoff = Date.now() - RECENT_TTL;
  return list.filter((entry) => entry?.url && (entry.capturedAt || 0) >= cutoff);
}

function rememberRecent(url, projectId = "", doc = "") {
  if (!isTripoGlbUrl(url)) return;
  const index = recentModels.findIndex((entry) => entry.url === url);
  if (index >= 0) {
    const previous = recentModels[index];
    if (!projectId && previous.projectId) projectId = previous.projectId;
    if (!doc && previous.doc) doc = previous.doc;
    recentModels.splice(index, 1);
  }
  recentModels.unshift({ url, capturedAt: Date.now(), projectId, doc });
  while (recentModels.length > RECENT_LIMIT) recentModels.pop();
  chrome.storage.session.set({ [RECENT_KEY]: recentModels }).catch(() => {});
}

function remember(tabId, url, projectId = "", doc = "") {
  if (!isTripoGlbUrl(url)) return;
  rememberRecent(url, projectId, doc);
  if (tabId < 0) return;

  const entries = tabTripoRequests.get(tabId) || [];
  const existing = entries.find((entry) => entry.url === url);
  if (existing) {
    if (!existing.projectId && projectId) existing.projectId = projectId;
    if (!existing.doc && doc) existing.doc = doc;
    return;
  }

  entries.unshift({ url, capturedAt: Date.now(), projectId, doc });
  const trimmed = entries.slice(0, MAX_ENTRIES);
  tabTripoRequests.set(tabId, trimmed);
  chrome.storage.session.set({ [storageKey(tabId)]: trimmed }).catch(() => {});
}

async function getEntries(tabId) {
  const cached = tabTripoRequests.get(tabId);
  if (cached?.length) return cached;

  try {
    const stored = await chrome.storage.session.get(storageKey(tabId));
    const entries = stored[storageKey(tabId)] || [];
    if (entries.length) tabTripoRequests.set(tabId, entries);
    return entries;
  } catch {
    return [];
  }
}

async function getRecent() {
  if (!recentModels.length) {
    try {
      const stored = await chrome.storage.session.get(RECENT_KEY);
      recentModels.push(...pruneRecent(stored[RECENT_KEY] || []));
    } catch {
      return [];
    }
  }
  const pruned = pruneRecent(recentModels);
  if (pruned.length !== recentModels.length) {
    recentModels.length = 0;
    recentModels.push(...pruned);
  }
  return pruned;
}

// The project page calls the detail endpoint with the current operator id in
// the query string. That id is what Tripo names GLB files after, so keep it
// per project as a trusted stem for downloads.
async function rememberOperators(projectId, operatorId) {
  if (!projectId || !operatorId) return;
  const entries = projectOperators.get(projectId) || [];
  const existing = entries.find((entry) => entry.id === operatorId);
  if (existing) {
    existing.at = Date.now();
  } else {
    entries.push({ id: operatorId, at: Date.now() });
    while (entries.length > OPERATOR_LIMIT) entries.shift();
  }
  projectOperators.set(projectId, entries);
  const snapshot = {};
  for (const [id, list] of projectOperators) snapshot[id] = list;
  chrome.storage.session.set({ [OPERATORS_KEY]: snapshot }).catch(() => {});
}

async function getOperators() {
  if (!projectOperators.size) {
    try {
      const stored = await chrome.storage.session.get(OPERATORS_KEY);
      for (const [projectId, list] of Object.entries(stored[OPERATORS_KEY] || {})) {
        if (Array.isArray(list)) projectOperators.set(projectId, list);
      }
    } catch {
      return {};
    }
  }
  const cutoff = Date.now() - OPERATOR_TTL;
  const snapshot = {};
  for (const [projectId, list] of projectOperators) {
    const fresh = list.filter((entry) => (entry.at || 0) >= cutoff).map((entry) => entry.id);
    if (fresh.length) snapshot[projectId] = fresh;
  }
  return snapshot;
}

function forget(tabId) {
  tabTripoRequests.delete(tabId);
  tabDetailProjects.delete(tabId);
  chrome.storage.session.remove(storageKey(tabId)).catch(() => {});
}

chrome.webRequest.onBeforeRequest.addListener(
  (details) => {
    if (details.type === "main_frame") {
      if (details.tabId >= 0) forget(details.tabId);
      return;
    }
    if (details.tabId < 0) {
      if (isTripoGlbUrl(details.url)) {
        remember(details.tabId, details.url, "", details.documentUrl || "");
      }
      return;
    }

    const documentUrl = details.documentUrl || "";
    const detailProjectId = tripoProjectIdFromDetailUrl(details.url);
    if (detailProjectId) {
      tabDetailProjects.set(details.tabId, {
        projectId: detailProjectId,
        documentUrl,
        at: Date.now(),
      });
      try {
        const operatorId = new URL(details.url).searchParams.get("operator_id");
        if (operatorId) rememberOperators(detailProjectId, operatorId.slice(0, 128));
      } catch {
        // The detail link stays usable without the operator id.
      }
      return;
    }

    const documentProjectId = tripoProjectIdFromUrl(documentUrl);
    if (documentProjectId) {
      remember(details.tabId, details.url, documentProjectId, documentUrl);
      return;
    }
    if (!isTripoGlbUrl(details.url)) return;

    const detail = tabDetailProjects.get(details.tabId);
    const fresh =
      detail &&
      Date.now() - detail.at < DETAIL_BIND_TTL &&
      (!documentUrl || !detail.documentUrl || detail.documentUrl === documentUrl);
    remember(details.tabId, details.url, fresh ? detail.projectId : "", documentUrl);
  },
  { urls: ["*://tripo3d.ai/*", "*://*.tripo3d.ai/*", "*://tripo3d.com/*", "*://*.tripo3d.com/*"] },
);

chrome.tabs.onRemoved.addListener((tabId) => {
  forget(tabId);
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "remember-tripo-url" && sender.tab?.id !== undefined) {
    const projectId = typeof message.projectId === "string" ? message.projectId.slice(0, 128) : "";
    const doc = projectId ? sender.tab.url || "" : "";
    remember(sender.tab.id, message.url, projectId, doc);
    sendResponse({ ok: true });
    return;
  }

  if (message?.type === "get-tripo-requests" && Number.isInteger(message.tabId)) {
    Promise.all([getEntries(message.tabId), getRecent(), getOperators()])
      .then(([entries, recent, operators]) => sendResponse({ entries, recent, operators }))
      .catch(() => sendResponse({ entries: [], recent: [], operators: {} }));
    return true;
  }
});

// The service worker owns queue state; an offscreen document owns model bytes.
importScripts("export-queue.js");
const EXPORT_QUEUE_KEY = "meshport/queue/v1";
const queueProgress = new Map();
let queueSaveChain = Promise.resolve();
let queueHostCreation;

function queueStore(items) {
  const snapshot = structuredClone(items);
  queueSaveChain = queueSaveChain
    .then(() => chrome.storage.session.set({ [EXPORT_QUEUE_KEY]: snapshot }))
    .catch((error) => console.error("Queue save failed", error));
}

async function ensureQueueHost() {
  if (await chrome.offscreen.hasDocument()) return;
  if (!queueHostCreation) {
    queueHostCreation = chrome.offscreen
      .createDocument({
        url: "queue-host.html",
        reasons: ["BLOBS"],
        justification: "Decode model files and create download blobs while the popup is closed.",
      })
      .finally(() => {
        queueHostCreation = null;
      });
  }
  await queueHostCreation;
}

async function callQueueHost(item) {
  await ensureQueueHost();
  let lastError;
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const response = await chrome.runtime.sendMessage({ type: "queue-host-run", item });
      if (!response) throw new Error("Background export did not respond.");
      if (!response.ok) {
        if (response.permissionOrigin) item.entry.requiredOrigin = response.permissionOrigin;
        throw Object.assign(new Error(response.error || "Export failed."), { replied: true });
      }
      return response;
    } catch (error) {
      if (
        error.replied ||
        !/receiving end does not exist|could not establish connection/i.test(error.message || "")
      )
        throw error;
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw new Error("The background exporter did not start.", { cause: lastError });
}

const backgroundQueue = globalThis.MeshportExportQueue.createExportQueue({
  run: async (item, { setDetail }) => {
    const used = new Set(
      backgroundQueue
        .snapshot()
        .items.filter((other) => other.id !== item.id && other.baseName)
        .map((other) => other.baseName.toLowerCase()),
    );
    item.baseName ||= globalThis.MeshportExportQueue.nextUniqueName(
      used,
      String(item.name || "model")
        // eslint-disable-next-line no-control-regex -- Remove invalid filename characters.
        .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
        .replace(/[. ]+$/g, "") || "model",
    );
    queueProgress.set(item.id, setDetail);
    try {
      const result = await callQueueHost(item);
      item.savedAs = result.fileName;
      item.format = result.format;
      delete item.entry.requiredOrigin;
    } finally {
      queueProgress.delete(item.id);
    }
  },
  persist: queueStore,
  onChange: () => {
    chrome.runtime
      .sendMessage({ type: "queue-update", snapshot: backgroundQueue.snapshot() })
      .catch(() => {});
  },
});

const queueBoot = chrome.storage.session
  .get(EXPORT_QUEUE_KEY)
  .then((stored) => {
    backgroundQueue.restore(stored[EXPORT_QUEUE_KEY]);
  })
  .catch((error) => console.error("Queue restore failed", error));

async function resolveBackgroundModel(platform, projectId, fresh) {
  const patterns =
    platform === "meshy"
      ? ["*://meshy.ai/*", "*://*.meshy.ai/*"]
      : ["*://tripo3d.ai/*", "*://*.tripo3d.ai/*", "*://tripo3d.com/*", "*://*.tripo3d.com/*"];
  const tabs = await chrome.tabs.query({ url: patterns });
  const ordered = [...tabs].sort((a, b) => Number(Boolean(b.active)) - Number(Boolean(a.active)));
  let lastError = "";
  for (const tab of ordered) {
    try {
      const response = await chrome.tabs.sendMessage(
        tab.id,
        platform === "meshy"
          ? { type: "get-meshy-url", taskId: projectId, fresh: Boolean(fresh) }
          : { type: "resolve-tripo-project", projectId },
      );
      if (response?.ok && response.url) return { ok: true, url: response.url };
      if (response?.error) lastError = response.error;
    } catch {
      // Try the next open workspace.
    }
  }
  throw new Error(
    lastError || `Open the ${platform === "meshy" ? "Meshy" : "Tripo"} workspace and rescan.`,
  );
}

async function saveQueueBlob(url, filename, askSave) {
  if (!url.startsWith(`blob:${chrome.runtime.getURL("")}`))
    throw new Error("Invalid temporary download.");
  const id = await chrome.downloads.download({
    url,
    filename,
    conflictAction: "uniquify",
    saveAs: askSave,
  });
  return new Promise((resolve, reject) => {
    let finished = false;
    const timer = setTimeout(
      () => finish(new Error("The browser download timed out.")),
      10 * 60 * 1000,
    );
    function finish(error) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      chrome.downloads.onChanged.removeListener(onChanged);
      if (error) reject(error);
      else resolve();
    }
    function onChanged(delta) {
      if (delta.id !== id) return;
      if (delta.state?.current === "complete") finish();
      if (delta.state?.current === "interrupted")
        finish(new Error(`Download interrupted: ${delta.error?.current || "browser error"}.`));
    }
    chrome.downloads.onChanged.addListener(onChanged);
    chrome.downloads
      .search({ id })
      .then((matches) => {
        if (matches[0]?.state === "complete") finish();
        else if (matches[0]?.state === "interrupted")
          finish(new Error(`Download interrupted: ${matches[0].error || "browser error"}.`));
      })
      .catch(finish);
  });
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || !sender.url?.startsWith(chrome.runtime.getURL(""))) return;
  if (message?.type === "queue-heartbeat") {
    respond({ ok: true });
    return;
  }
  if (message?.type === "queue-progress") {
    queueProgress.get(message.id)?.(message.detail);
    respond({ ok: true });
    return;
  }
  if (message?.type === "queue-command") {
    queueBoot
      .then(async () => {
        const { action } = message;
        let value;
        if (action === "snapshot") value = backgroundQueue.snapshot();
        else if (action === "add") value = backgroundQueue.add(message.items);
        else if (action === "add-and-start") {
          value = backgroundQueue.add(message.items);
          if (value) backgroundQueue.start();
        } else if (action === "cancel") value = backgroundQueue.cancel(message.id);
        else if (action === "retry") value = backgroundQueue.retry(message.id);
        else if (action === "clear") value = backgroundQueue.clearFinished();
        else if (action === "start") {
          backgroundQueue.start();
          value = true;
        } else throw new Error("Unknown queue command.");
        respond({ ok: true, value, snapshot: backgroundQueue.snapshot() });
      })
      .catch((error) => respond({ ok: false, error: error.message }));
    return true;
  }
  if (message?.type === "queue-resolve-model") {
    resolveBackgroundModel(message.platform, message.projectId, message.fresh)
      .then(respond)
      .catch((error) => respond({ ok: false, error: error.message }));
    return true;
  }
  if (message?.type === "queue-check-origin") {
    try {
      const url = new URL(message.url);
      if (url.protocol !== "https:" || url.username || url.password)
        throw new Error("Invalid model origin.");
      const origin = `${url.protocol}//${url.hostname}/*`;
      chrome.permissions
        .contains({ origins: [origin] })
        .then((allowed) =>
          respond(
            allowed
              ? { ok: true }
              : {
                  ok: false,
                  permissionOrigin: origin,
                  error: `Allow access to ${url.hostname} and retry.`,
                },
          ),
        )
        .catch((error) => respond({ ok: false, error: error.message }));
    } catch (error) {
      respond({ ok: false, error: error.message });
    }
    return true;
  }
  if (message?.type === "queue-save-blob") {
    saveQueueBlob(message.url, message.filename, Boolean(message.askSave))
      .then(() => respond({ ok: true }))
      .catch((error) => respond({ ok: false, error: error.message }));
    return true;
  }
});
