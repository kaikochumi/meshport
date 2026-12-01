(function (root) {
  "use strict";

  const MAX_BYTES = 512 * 1024 * 1024;
  const RODIN_ORIGIN = "https://api.hyper3d.com/*";
  const RODIN_DOWNLOAD = "https://api.hyper3d.com/api/v2/download";

  async function validateGlbFile(file) {
    if (!file || !/\.glb$/i.test(file.name) || file.size < 20 || file.size > MAX_BYTES) {
      throw new Error("Choose a GLB file up to 512 MB.");
    }
    const header = new DataView(await file.slice(0, 12).arrayBuffer());
    if (header.getUint32(0, true) !== 0x46546c67 || header.getUint32(4, true) !== 2
        || header.getUint32(8, true) !== file.size) {
      throw new Error("Invalid glTF 2.0 binary header.");
    }
  }

  async function readGlbFile(file) {
    await validateGlbFile(file);
    return file.arrayBuffer();
  }

  function validateTask(key, taskId) {
    if (!key.trim()) throw new Error("Enter your Rodin API key.");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(taskId.trim())) {
      throw new Error("Enter the completed task UUID.");
    }
  }

  function resultFiles(payload) {
    if (payload?.error) throw new Error("Rodin could not find or authorize this task.");
    if (!Array.isArray(payload?.list)) throw new Error("Rodin returned an unexpected response.");
    return payload.list.slice(0, 100).flatMap((item) => {
      if (typeof item?.name !== "string" || typeof item.url !== "string") return [];
      try {
        const url = new URL(item.url);
        if (url.protocol !== "https:" || url.username || url.password) return [];
        const name = item.name.split(/[\\/]/).pop().replace(/[<>:"|?*\x00-\x1f]/g, "_");
        if (!name || name === "." || name === "..") return [];
        return [{ name, url: url.href }];
      } catch { return []; }
    });
  }

  async function fetchRodinResults(key, taskId, fetcher = fetch) {
    validateTask(key, taskId);
    const response = await fetcher(RODIN_DOWNLOAD, {
      method: "POST",
      headers: { Authorization: "Bearer " + key.trim(), "Content-Type": "application/json" },
      body: JSON.stringify({ task_uuid: taskId.trim() }),
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error("Rodin request failed (HTTP " + response.status + ").");
    return resultFiles(await response.json());
  }

  function bindRodinForm() {
    const form = document.getElementById("rodin-form");
    const keyInput = document.getElementById("rodin-key");
    const idInput = document.getElementById("rodin-id");
    const submit = document.getElementById("rodin-fetch");
    const status = document.getElementById("rodin-status");
    const results = document.getElementById("rodin-results");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      submit.disabled = true;
      results.replaceChildren();
      const key = keyInput.value;
      const taskId = idInput.value;
      keyInput.value = "";
      try {
        validateTask(key, taskId);
        const allowed = await chrome.permissions.request({ origins: [RODIN_ORIGIN] });
        if (!allowed) throw new Error("Rodin access was not granted.");
        status.textContent = "Reading completed results...";
        const files = await fetchRodinResults(key, taskId);
        status.textContent = files.length
          ? "Choose a file to download. Import GLB files above to convert them."
          : "No downloadable files found. Check that every job has completed.";
        for (const file of files) {
          const row = document.createElement("li");
          row.className = "queue-item";
          const name = document.createElement("strong");
          name.textContent = file.name;
          const download = document.createElement("button");
          download.type = "button";
          download.className = "ghost";
          download.textContent = "Download";
          download.addEventListener("click", async () => {
            try {
              await chrome.downloads.download({ url: file.url, filename: file.name, conflictAction: "uniquify" });
              status.textContent = "Download started. Open browser downloads to check its progress.";
            } catch {
              status.textContent = "Download failed. Request fresh results and try again.";
            }
          });
          row.append(name, download);
          results.append(row);
        }
      } catch (error) {
        status.textContent = error.message || "Could not read Rodin results.";
      } finally { submit.disabled = false; }
    });
  }

  root.MeshportLocalSource = { validateGlbFile, readGlbFile, validateTask, resultFiles, fetchRodinResults, bindRodinForm };
})(globalThis);
