function isTripoGlbUrl(value) {
  if (!value || typeof value !== "string") return false;
  try {
    const url = new URL(value, globalThis.location?.href || "https://studio.tripo3d.ai/");
    const host = url.hostname.toLowerCase();
    const onTripo =
      host === "tripo3d.ai" ||
      host.endsWith(".tripo3d.ai") ||
      host === "tripo3d.com" ||
      host.endsWith(".tripo3d.com");
    if (!onTripo || !/\.glb$/i.test(url.pathname)) return false;
    const name = decodeURIComponent(url.pathname.split("/").pop() || "");
    return /^tripo_(?:[a-z0-9]+_)*model_/i.test(name);
  } catch {
    return false;
  }
}

function tripoFileStem(value) {
  try {
    const name = decodeURIComponent(new URL(value).pathname.split("/").pop() || "");
    return name
      .replace(/\.(?:glb|gltf|fbx|obj|zip)$/i, "")
      .replace(/_meshopt$/i, "")
      .replace(/^tripo_(?:[a-z0-9]+_)*model_/i, "");
  } catch {
    return "";
  }
}

function tripoModelMatchesStem(value, stems) {
  const list = (Array.isArray(stems) ? stems : [stems]).filter(
    (stem) => typeof stem === "string" && stem.trim(),
  );
  if (!list.length) return true;
  const stem = tripoFileStem(value).toLowerCase();
  return list.some((item) => item.trim().toLowerCase() === stem);
}

function tripoAbsoluteUrl(value, base) {
  const raw = typeof value === "string" ? value : value?.url;
  if (typeof raw !== "string" || !raw) return "";
  try {
    const fallback = globalThis.location?.origin || "https://studio.tripo3d.ai";
    const url = new URL(raw, base || fallback);
    return /^https?:$/i.test(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function tripoProjectCover(project) {
  const objects = [
    ...(Array.isArray(project?.cover_image_object) ? project.cover_image_object : []),
    ...(Array.isArray(project?.cover_image) ? project.cover_image : []),
  ];
  for (const object of objects) {
    const sizes = Array.isArray(object?.sizes) ? object.sizes : [];
    const best = sizes
      .filter((size) => size?.url)
      .sort((a, b) => (Number(b.width) || 0) - (Number(a.width) || 0))[0];
    const url = tripoAbsoluteUrl(best) || tripoAbsoluteUrl(object);
    if (url) return url;
  }
  return "";
}

function tripoProjectCreatedAt(project) {
  const value = project?.create_time ?? project?.created_at ?? project?.createTime;
  if (typeof value === "number" && Number.isFinite(value)) {
    return new Date(value < 1e12 ? value * 1000 : value).toISOString();
  }
  if (typeof value === "string" && value.trim()) {
    const text = value.trim();
    if (/^\d+$/.test(text)) {
      const stamp = Number(text);
      return new Date(stamp < 1e12 ? stamp * 1000 : stamp).toISOString();
    }
    const parsed = Date.parse(text);
    if (Number.isFinite(parsed)) return new Date(parsed).toISOString();
  }
  return "";
}

const FBX_MAGIC = "Kaydara FBX Binary  \u0000\u001a\u0000";
const MESHPORT_MAX_FILE_BYTES = 512 * 1024 * 1024;

function meshportModelKind(bytes) {
  if (!bytes || bytes.length < 4) return "unknown";
  if (bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46) {
    return "glb";
  }
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && [3, 5, 7].includes(bytes[2])) {
    return "zip";
  }
  if (bytes.length >= FBX_MAGIC.length) {
    let matches = true;
    for (let index = 0; index < FBX_MAGIC.length; index++) {
      if (bytes[index] !== FBX_MAGIC.charCodeAt(index)) {
        matches = false;
        break;
      }
    }
    if (matches) return "fbx";
  }
  const header = new TextDecoder().decode(bytes.subarray(0, 128));
  if (/^\s*(?:;\s*FBX[ \d.]|FBXHeaderExtension\s*:)/i.test(header)) return "fbx";
  return "unknown";
}

async function meshportReadResponse(response, maxBytes, onProgress = () => {}) {
  const declared = Number(response.headers.get("content-length")) || 0;
  if (declared > maxBytes) throw new Error("Model exceeds the 512 MB safety limit.");
  if (!response.body) {
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > maxBytes) throw new Error("Model exceeds the 512 MB safety limit.");
    onProgress(buffer.byteLength, declared);
    return buffer;
  }
  const reader = response.body.getReader();
  let output = declared > 0 ? new Uint8Array(declared) : null;
  let chunks = output ? null : [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.byteLength > maxBytes)
        throw new Error("Model exceeds the 512 MB safety limit.");
      if (output && size + value.byteLength > output.byteLength) {
        chunks = [output.subarray(0, size)];
        output = null;
      }
      if (output) output.set(value, size);
      else chunks.push(value);
      size += value.byteLength;
      onProgress(size, declared);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  if (output) return size === output.byteLength ? output.buffer : output.buffer.slice(0, size);
  output = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return output.buffer;
}

function meshportValidateGlb(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 20)
    throw new Error("GLB is incomplete.");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (
    meshportModelKind(bytes) !== "glb" ||
    view.getUint32(4, true) !== 2 ||
    view.getUint32(8, true) !== bytes.byteLength
  ) {
    throw new Error("GLB header or length is invalid.");
  }
  let offset = 12;
  let first = true;
  let json = null;
  while (offset < bytes.byteLength) {
    if (offset + 8 > bytes.byteLength) throw new Error("GLB chunk header is incomplete.");
    const size = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    offset += 8;
    if (size % 4 !== 0 || size > bytes.byteLength - offset)
      throw new Error("GLB chunk length is invalid.");
    if (first) {
      if (type !== 0x4e4f534a) throw new Error("GLB is missing its JSON chunk.");
      try {
        json = JSON.parse(new TextDecoder().decode(bytes.subarray(offset, offset + size)));
      } catch {
        throw new Error("GLB JSON chunk is invalid.");
      }
      if (!json || json.asset?.version !== "2.0") throw new Error("GLB asset version is invalid.");
      first = false;
    } else if (type === 0x4e4f534a) {
      throw new Error("GLB contains multiple JSON chunks.");
    }
    offset += size;
  }
  if (first) throw new Error("GLB is missing its JSON chunk.");
  return json;
}

function zipEndOfCentralDirectory(view) {
  const lowest = Math.max(0, view.byteLength - 66_000);
  for (let offset = view.byteLength - 22; offset >= lowest; offset--) {
    if (view.getUint32(offset, true) === 0x06054b50) return offset;
  }
  return -1;
}

async function zipEntryBytes(bytes, view, entry) {
  if (entry.method !== 0 && entry.method !== 8) {
    throw new Error("Tripo sent a ZIP file with an unsupported compression.");
  }
  if (entry.size > MESHPORT_MAX_FILE_BYTES || entry.compressed > MESHPORT_MAX_FILE_BYTES) {
    throw new Error("The ZIP model exceeds Meshport's 512 MB safety limit.");
  }
  const offset = entry.localOffset;
  if (offset + 30 > bytes.length || view.getUint32(offset, true) !== 0x04034b50) {
    throw new Error("Tripo sent a ZIP file with a broken entry.");
  }
  const start = offset + 30 + view.getUint16(offset + 26, true) + view.getUint16(offset + 28, true);
  const end = start + entry.compressed;
  if (end > bytes.length) throw new Error("Tripo sent a ZIP file that ends too early.");
  const data = bytes.subarray(start, end);
  if (entry.method === 0) {
    if (data.length !== entry.size) throw new Error("The ZIP entry has a mismatched size.");
    return new Uint8Array(data);
  }
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  const reader = stream.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MESHPORT_MAX_FILE_BYTES || size > entry.size) {
        throw new Error("The ZIP entry expands beyond its declared size or safety limit.");
      }
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  if (size !== entry.size) throw new Error("The ZIP entry has a mismatched size.");
  const output = new Uint8Array(size);
  let cursor = 0;
  for (const chunk of chunks) {
    output.set(chunk, cursor);
    cursor += chunk.byteLength;
  }
  return output;
}

async function meshportModelFromZip(buffer, allowFbx = false) {
  const bytes = new Uint8Array(buffer);
  if (bytes.length > MESHPORT_MAX_FILE_BYTES) {
    throw new Error("The ZIP model exceeds Meshport's 512 MB safety limit.");
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = zipEndOfCentralDirectory(view);
  if (end < 0) throw new Error("Tripo sent a ZIP file that could not be read.");
  const count = view.getUint16(end + 10, true);
  const centralSize = view.getUint32(end + 12, true);
  let offset = view.getUint32(end + 16, true);
  if (!count || count > 1024 || offset + centralSize > end) {
    throw new Error("Tripo sent a ZIP file Meshport cannot read.");
  }

  const entries = [];
  for (let index = 0; index < count; index++) {
    if (offset + 46 > end || view.getUint32(offset, true) !== 0x02014b50) {
      throw new Error("Tripo sent a ZIP file with a broken index.");
    }
    if (view.getUint16(offset + 8, true) & 1) {
      throw new Error("Tripo sent an encrypted ZIP file.");
    }
    const nameLength = view.getUint16(offset + 28, true);
    const recordEnd =
      offset +
      46 +
      nameLength +
      view.getUint16(offset + 30, true) +
      view.getUint16(offset + 32, true);
    if (recordEnd > end) throw new Error("Tripo sent a ZIP file with a broken index.");
    const name = new TextDecoder().decode(bytes.subarray(offset + 46, offset + 46 + nameLength));
    entries.push({
      name,
      method: view.getUint16(offset + 10, true),
      compressed: view.getUint32(offset + 20, true),
      size: view.getUint32(offset + 24, true),
      localOffset: view.getUint32(offset + 42, true),
    });
    offset = recordEnd;
  }

  const largest = (extension) =>
    entries
      .filter((entry) => entry.name.toLowerCase().endsWith(extension))
      .sort((a, b) => b.size - a.size)[0];
  const glb = largest(".glb");
  if (glb) {
    const data = await zipEntryBytes(bytes, view, glb);
    if (meshportModelKind(data) === "glb") return data;
  }
  const fbx = allowFbx && largest(".fbx");
  if (!fbx) return null;
  const data = await zipEntryBytes(bytes, view, fbx);
  return meshportModelKind(data) === "fbx" ? data : null;
}

function tripoProjectIdFromUrl(value) {
  if (!value || typeof value !== "string") return "";
  try {
    const url = new URL(value);
    const match = url.pathname.match(/\/workspace\/generate\/([^/?#]+)/);
    return match ? decodeURIComponent(match[1]).slice(0, 128) : "";
  } catch {
    return "";
  }
}

function tripoProjectIdFromDetailUrl(value) {
  if (!value || typeof value !== "string") return "";
  try {
    const url = new URL(value);
    const match = url.pathname.match(/\/v2\/studio\/project\/detail\/v3\/([^/?#]+)/);
    return match ? decodeURIComponent(match[1]).slice(0, 128) : "";
  } catch {
    return "";
  }
}

function tripoLibraryProject(project, scope) {
  const id = project?.id;
  if (!id) return null;
  const rawName = project?.project_name || project?.biz_info?.short_description || "";
  return {
    id: String(id),
    name: String(rawName).trim().slice(0, 120),
    cover: tripoProjectCover(project),
    createdAt: tripoProjectCreatedAt(project),
    scope: scope === "collected" ? "collected" : "mine",
  };
}

globalThis.isTripoGlbUrl = isTripoGlbUrl;
globalThis.tripoFileStem = tripoFileStem;
globalThis.tripoModelMatchesStem = tripoModelMatchesStem;
globalThis.tripoProjectIdFromUrl = tripoProjectIdFromUrl;
globalThis.tripoProjectIdFromDetailUrl = tripoProjectIdFromDetailUrl;
globalThis.tripoLibraryProject = tripoLibraryProject;
globalThis.meshportModelKind = meshportModelKind;
globalThis.meshportModelFromZip = meshportModelFromZip;

globalThis.meshportValidateGlb = meshportValidateGlb;

globalThis.meshportReadResponse = meshportReadResponse;
