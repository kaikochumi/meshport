const queueSandbox = document.getElementById("sandbox");
let queueJobId = 0;

function queueMessage(type, payload = {}) {
  return chrome.runtime.sendMessage({ type, ...payload }).then((response) => {
    if (!response?.ok) {
      const error = new Error(response?.error || "Background export failed.");
      if (response?.permissionOrigin) error.permissionOrigin = response.permissionOrigin;
      throw error;
    }
    return response;
  });
}

function queueDecode(buffer) {
  return new Promise((resolve, reject) => {
    const id = `queue-${++queueJobId}`;
    const timer = setTimeout(() => finish(new Error("The model decoder timed out.")), 120000);
    function finish(error, glb) {
      clearTimeout(timer);
      window.removeEventListener("message", receive);
      if (error) reject(error);
      else resolve(glb);
    }
    function receive(event) {
      if (event.source !== queueSandbox.contentWindow || event.data?.id !== id) return;
      if (!event.data.ok) finish(new Error(event.data.error || "Decoding failed."));
      else finish(null, event.data.glb);
    }
    window.addEventListener("message", receive);
    queueSandbox.contentWindow.postMessage({ type: "decode-meshy", id, buffer }, "*", [buffer]);
  });
}

async function queueEnsureSandbox() {
  return new Promise((resolve, reject) => {
    const id = `ready-${++queueJobId}`;
    let attempts = 0;
    const timer = setInterval(() => {
      if (++attempts > 100) return finish(new Error("The model decoder did not start."));
      queueSandbox.contentWindow?.postMessage({ type: "ping", id }, "*");
    }, 150);
    function finish(error) {
      clearInterval(timer);
      window.removeEventListener("message", receive);
      if (error) reject(error);
      else resolve();
    }
    function receive(event) {
      if (
        event.source === queueSandbox.contentWindow &&
        event.data?.id === id &&
        event.data?.type === "pong"
      )
        finish();
    }
    window.addEventListener("message", receive);
    queueSandbox.contentWindow?.postMessage({ type: "ping", id }, "*");
  });
}

async function queueFetch(url, platform, update) {
  if (!/^https:\/\//i.test(url)) throw new Error("Invalid model link.");
  await queueMessage("queue-check-origin", { url });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);
  try {
    const response = await fetch(url, {
      credentials: platform === "meshy" ? "include" : "omit",
      signal: controller.signal,
    });
    if (!response.ok)
      throw Object.assign(new Error(`Model request failed (HTTP ${response.status}).`), {
        status: response.status,
      });
    let last = 0;
    return await globalThis.meshportReadResponse(response, 512 * 1024 * 1024, (loaded, total) => {
      const now = Date.now();
      if (now - last < 500 && loaded !== total) return;
      last = now;
      update(
        total
          ? `Downloading... ${Math.min(100, Math.floor((loaded / total) * 100))}%`
          : `Downloading... ${(loaded / 1048576).toFixed(1)} MB`,
      );
    });
  } catch (error) {
    if (error.name === "AbortError")
      throw new Error("Download timed out after 2 minutes.", { cause: error });
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function queueCleanFolder(value) {
  return String(value || "")
    .split(/[\\/]+/)
    .map((part) =>
      part
        .trim()
        // eslint-disable-next-line no-control-regex -- Remove invalid filename characters.
        .replace(/[<>:"|?*\u0000-\u001f]/g, "")
        .replace(/[. ]+$/, ""),
    )
    .filter((part) => part && part !== "." && part !== "..")
    .join("/")
    .slice(0, 120);
}

async function queueExport(item) {
  const entry = item.entry;
  if (!entry?.projectId) throw new Error("Model identification is missing. Rescan and retry.");
  const update = (detail) =>
    chrome.runtime.sendMessage({ type: "queue-progress", id: item.id, detail }).catch(() => {});
  let url = entry.url || "";
  if (item.platform !== "meshy" || !url)
    url = (
      await queueMessage("queue-resolve-model", {
        platform: item.platform,
        projectId: entry.projectId,
      })
    ).url;
  update("Downloading model...");
  let buffer;
  try {
    buffer = await queueFetch(url, item.platform, update);
  } catch (error) {
    if (item.platform !== "meshy" || ![401, 403].includes(error.status)) throw error;
    update("Refreshing the Meshy link...");
    url = (
      await queueMessage("queue-resolve-model", {
        platform: "meshy",
        projectId: entry.projectId,
        fresh: true,
      })
    ).url;
    buffer = await queueFetch(url, item.platform, update);
  }
  let bytes = new Uint8Array(buffer);
  let format = globalThis.meshportModelKind(bytes);
  if (item.platform === "meshy" && format !== "glb") {
    const path = new URL(url).pathname;
    if (!/\.meshy$/i.test(path) && !path.includes("/misc/cdn-models"))
      throw new Error("Meshy returned an unsupported model file.");
    update("Decoding Meshy model...");
    await queueEnsureSandbox();
    bytes = new Uint8Array(await queueDecode(buffer));
    format = "glb";
  }
  if (item.platform === "meshy") globalThis.meshportValidateGlb(bytes);
  if (!["glb", "fbx", "zip"].includes(format))
    throw new Error("The platform returned an unsupported model file.");
  const filename = `${item.baseName}.${format}`;
  let settings = {};
  try {
    settings = JSON.parse(localStorage.getItem("meshport/settings/v1") || "{}");
  } catch {
    // Use the defaults when settings are invalid.
  }
  if (!settings || typeof settings !== "object") settings = {};
  const folder = settings.askSave
    ? ""
    : queueCleanFolder(typeof settings.subfolder === "string" ? settings.subfolder : "Meshport");
  const downloadName = folder ? `${folder}/${filename}` : filename;
  const mime =
    format === "glb"
      ? "model/gltf-binary"
      : format === "zip"
        ? "application/zip"
        : "application/octet-stream";
  const objectUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
  try {
    update("Saving file...");
    await queueMessage("queue-save-blob", {
      url: objectUrl,
      filename: downloadName,
      askSave: Boolean(settings.askSave),
    });
    try {
      globalThis.MeshportExportTools.recordExport(localStorage, {
        name: item.name,
        platform: item.platform,
        format,
        fileName: filename,
        bytes: bytes.byteLength,
      });
    } catch {
      // The download already completed; history is optional.
    }
    return { fileName: filename, format };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message?.type === "queue-host-ping") {
    respond({ ok: true });
    return;
  }
  if (message?.type !== "queue-host-run") return;
  const heartbeat = setInterval(
    () => chrome.runtime.sendMessage({ type: "queue-heartbeat" }).catch(() => {}),
    20000,
  );
  queueExport(message.item)
    .then((result) => respond({ ok: true, ...result }))
    .catch((error) =>
      respond({ ok: false, error: error.message, permissionOrigin: error.permissionOrigin || "" }),
    )
    .finally(() => clearInterval(heartbeat));
  return true;
});
