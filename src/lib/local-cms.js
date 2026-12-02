// Legacy prototype storage retained only to recover existing browser drafts.
// Keep the original storage name so existing browser drafts remain recoverable.
const DATABASE = "djiwaruang-cms-demo";
const VERSION = 1;
let databasePromise;

function database() {
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE, VERSION);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("documents");
        request.result.createObjectStore("assets", { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        databasePromise = undefined;
        reject(request.error);
      };
    });
  }
  return databasePromise;
}

async function read(store, key) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, "readonly");
    const request = key
      ? transaction.objectStore(store).get(key)
      : transaction.objectStore(store).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadLocalWorkspace(seed) {
  const [document, assets] = await Promise.all([
    read("documents", "workspace"),
    read("assets"),
  ]);
  return {
    workspace: document || {
      draft: structuredClone(seed),
      published: structuredClone(seed),
      savedAt: null,
      publishedAt: null,
    },
    assets,
  };
}

// Read-only recovery path for the earlier demo. Never overwrites browser data.
export async function readLegacyWorkspace() {
  const [workspace, assets] = await Promise.all([
    read("documents", "workspace"),
    read("assets"),
  ]);
  return workspace ? { workspace, assets } : null;
}

export async function saveLocalWorkspace(workspace) {
  const db = await database();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction("documents", "readwrite");
    transaction.objectStore("documents").put(workspace, "workspace");
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () =>
      reject(transaction.error || new Error("Penyimpanan dibatalkan."));
  });
}

export async function storeFiles(files, allowVideo = false) {
  const allowed = allowVideo
    ? [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
        "video/mp4",
        "video/webm",
      ]
    : ["image/jpeg", "image/png", "image/webp", "image/gif"];
  const assets = Array.from(files).map((file) => {
    if (!allowed.includes(file.type))
      throw new Error(`${file.name}: format file tidak didukung.`);
    const limit = file.type.startsWith("video/") ? 40 : 8;
    if (file.size > limit * 1024 * 1024)
      throw new Error(`${file.name}: batas ukuran ${limit} MB.`);
    return {
      id: `asset:${crypto.randomUUID()}`,
      blob: file,
      name: file.name,
      type: file.type,
    };
  });
  const db = await database();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction("assets", "readwrite");
    assets.forEach((asset) => transaction.objectStore("assets").put(asset));
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () =>
      reject(transaction.error || new Error("Upload dibatalkan."));
  });
  return assets;
}

export function resolveAssets(value, urls) {
  if (typeof value === "string")
    return value.startsWith("asset:") ? urls[value] || "" : value;
  if (Array.isArray(value))
    return value.map((item) => resolveAssets(item, urls));
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        resolveAssets(item, urls),
      ]),
    );
  return value;
}
