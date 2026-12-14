// Viewer URL identity is based on its origin and path, not a temporary signature.
function meshportViewerUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return "";
    if (!/\.meshy$/i.test(url.pathname) && !url.pathname.includes("/misc/cdn-models")) return "";
    url.hash = "";
    return url.href;
  } catch {
    return "";
  }
}

function meshportViewerIdentity(value) {
  const valid = meshportViewerUrl(value);
  if (!valid) return "";
  const url = new URL(valid);
  return url.origin + url.pathname;
}

function meshportViewerForTask(entries, taskId, knownUrl = "") {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(taskId)) return "";
  if (!Array.isArray(entries)) return "";
  const resources = [];
  const opens = [];
  for (const entry of entries) {
    if (!Number.isFinite(entry?.startTime) || entry.startTime < 0) continue;
    const viewer = meshportViewerUrl(entry.name);
    if (viewer) resources.push({ url: viewer, at: entry.startTime });
    try {
      const url = new URL(entry.name);
      if (url.protocol !== "https:" || !/(^|\.)meshy\.ai$/i.test(url.hostname)) continue;
      const match =
        /^\/meshyd-api\/web\/v\d\/tasks\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:\/(?:status|open))?\/?$/i.exec(
          url.pathname,
        );
      if (match) opens.push({ id: match[1].toLowerCase(), at: entry.startTime });
    } catch {
      // Resource names that are not URLs cannot identify a task.
    }
  }
  const uniquePaths = (items) => {
    const paths = new Map();
    for (const item of [...items].sort((a, b) => a.at - b.at)) {
      paths.set(meshportViewerIdentity(item.url), item.url);
    }
    return [...paths.values()];
  };
  const knownIdentity = meshportViewerIdentity(knownUrl);
  if (knownIdentity) {
    const known = uniquePaths(
      resources.filter((entry) => meshportViewerIdentity(entry.url) === knownIdentity),
    );
    return known.length === 1 ? known[0] : "";
  }
  const idPattern = new RegExp(`(?:^|[^0-9a-f])${taskId}(?:$|[^0-9a-f])`, "i");
  const exact = uniquePaths(resources.filter(({ url }) => idPattern.test(new URL(url).pathname)));
  if (exact.length) return exact.length === 1 ? exact[0] : "";
  if (knownUrl) return "";

  // A single recent resource after the latest open/status is a fallback, not
  // proof of identity. Any competing resource or task makes it unusable.
  opens.sort((a, b) => b.at - a.at);
  const open = opens[0];
  if (!open || open.id !== taskId.toLowerCase()) return "";
  if (opens.some((item, i) => i > 0 && item.at === open.at && item.id !== open.id)) return "";
  const candidates = uniquePaths(
    resources.filter((entry) => entry.at >= open.at && entry.at - open.at <= 30000),
  );
  return candidates.length === 1 ? candidates[0] : "";
}

globalThis.meshportViewerUrl = meshportViewerUrl;
globalThis.meshportViewerForTask = meshportViewerForTask;
