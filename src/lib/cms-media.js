export function validateUploads(files, allowVideo = false) {
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (allowVideo) allowed.push("video/mp4", "video/webm");
  for (const file of files) {
    if (!allowed.includes(file.type)) throw new Error(`${file.name}: format file tidak didukung.`);
    const max = file.type.startsWith("video/") ? 40 : 8;
    if (file.size > max * 1024 * 1024) throw new Error(`${file.name}: batas ukuran ${max} MB.`);
  }
}

export async function uploadFiles(files, allowVideo, uploadOne, onProgress = () => {}) {
  const list = Array.from(files);
  validateUploads(list, allowVideo);
  const uploaded = [];
  for (const [index, file] of list.entries()) {
    onProgress(index + 1, list.length);
    try { uploaded.push(await uploadOne(file)); }
    catch (error) {
      error.uploaded = uploaded;
      error.message = `${file.name}: ${error.message}${uploaded.length ? ` ${uploaded.length} foto sebelumnya berhasil diunggah.` : ""}`;
      throw error;
    }
  }
  return uploaded;
}

// Preserve gallery order and replace every occurrence of each legacy asset once.
export async function convertLegacyDraft(draft, assets, uploadOne, cache = new Map()) {
  const references = new Set();
  const visit = (value) => {
    if (typeof value === "string" && value.startsWith("asset:")) references.add(value);
    else if (value && typeof value === "object") Object.values(value).forEach(visit);
  };
  visit(draft);
  const byId = new Map(assets.map((asset) => [asset.id, asset]));
  for (const id of references) {
    if (!byId.has(id)) throw new Error("Ada file lokal yang tidak ditemukan. Draft belum disalin; data server tetap aman.");
  }
  for (const id of references) {
    if (!cache.has(id)) cache.set(id, await uploadOne(byId.get(id)));
  }
  const replace = (value) => {
    if (typeof value === "string") return cache.get(value)?.url || value;
    if (Array.isArray(value)) return value.map(replace);
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replace(item)]));
    return value;
  };
  return replace(draft);
}
