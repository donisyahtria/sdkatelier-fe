import { ApiError, baseUrl } from "./admin-api";

const isText = (value) => typeof value === "string" && value.trim().length > 0;
export function isSafeUrl(value) {
  if (!isText(value)) return false;
  try {
    return ["http:", "https:"].includes(
      new URL(value, window.location.origin).protocol,
    );
  } catch {
    return false;
  }
}

export function validContent(data) {
  return (
    data &&
    isText(data.studio?.name) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.studio.email) &&
    isText(data.studio.location) &&
    ["image", "gif", "video"].includes(data.hero?.media?.type) &&
    isSafeUrl(data.hero.media.src) &&
    isText(data.hero.media.alt) &&
    (!data.hero.media.poster || isSafeUrl(data.hero.media.poster)) &&
    isText(data.hero.eyebrow) &&
    isText(data.hero.caption) &&
    Array.isArray(data.hero.title) &&
    data.hero.title.length === 2 &&
    data.hero.title.every(isText) &&
    Array.isArray(data.about?.heading) &&
    data.about.heading.every(isText) &&
    isText(data.about.text) &&
    isText(data.about.more) &&
    Array.isArray(data.about.images) &&
    data.about.images.length >= 2 &&
    data.about.images.every(
      (item) => isSafeUrl(item.src) && isText(item.alt),
    ) &&
    Array.isArray(data.projects) &&
    (!data.portfolio || [4, 6].includes(data.portfolio.featuredLimit)) &&
    new Set(data.projects.map((item) => item.id)).size ===
      data.projects.length &&
    data.projects.every(
      (item) =>
        isText(item.id) &&
        (item.status === undefined ||
          ["draft", "published"].includes(item.status)) &&
        (item.featured === undefined || typeof item.featured === "boolean") &&
        (item.order === undefined ||
          (Number.isInteger(item.order) && item.order >= 0)) &&
        isText(item.name) &&
        ["Residential", "Commercial"].includes(item.category) &&
        isText(item.description) &&
        isText(item.location) &&
        isText(item.year) &&
        Array.isArray(item.images) &&
        item.images.length > 0 &&
        item.images.every(isSafeUrl),
    ) &&
    isText(data.journal?.title) &&
    isText(data.journal.caption) &&
    Array.isArray(data.journal.images) &&
    data.journal.images.length === 2 &&
    data.journal.images.every(
      (item) => isSafeUrl(item.src) && isText(item.alt),
    ) &&
    Array.isArray(data.services) &&
    data.services.length > 0 &&
    data.services.every(
      (item) =>
        isText(item.title) && isText(item.stage) && isText(item.description),
    )
  );
}

export async function getContent(signal) {
  const endpoint = import.meta.env.VITE_CMS_CONTENT_URL || `${baseUrl}/api/content`;
  const response = await fetch(endpoint, {
    signal,
    credentials: "omit",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new ApiError("Konten belum dapat dimuat.", response.status);
  const data = await response.json();
  if (!validContent(data))
    throw new Error("CMS content does not match the expected schema");
  return data;
}
