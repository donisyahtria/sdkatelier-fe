import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export function configureBackend(origin, existing = {}) {
  const url = new URL(origin);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw new Error("Gunakan origin HTTPS Railway saja, tanpa path atau kredensial.");
  }
  if (existing.routes) throw new Error("vercel.json sudah memakai routes. Gabungkan aturan secara manual sebelum melanjutkan.");
  const paths = ["/api/:path*", "/media/:path*"];
  const known = new Set([...paths, "/admin", "/admin/:path*", "/preview", "/projects"]);
  const replacements = paths.map((source) => ({ source, destination: `${url.origin}${source}` }));
  const pages = ["/admin", "/admin/:path*", "/preview", "/projects"].map((source) => ({ source, destination: "/index.html" }));
  return {
    ...existing,
    $schema: "https://openapi.vercel.sh/vercel.json",
    rewrites: [...replacements, ...(existing.rewrites || []).filter((rule) => !known.has(rule.source)), ...pages],
    headers: [...(existing.headers || []).filter((rule) => !paths.includes(rule.source)), ...paths.map((source) => ({
      source,
      headers: [
        { key: "Cache-Control", value: "private, no-store" },
        { key: "CDN-Cache-Control", value: "no-store" },
        { key: "Vercel-CDN-Cache-Control", value: "no-store" },
        { key: "x-vercel-enable-rewrite-caching", value: "0" },
      ],
    }))],
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    if (!process.argv[2]) throw new Error("Jalankan: node scripts/configure-vercel-backend.mjs https://NAMA-API.up.railway.app");
    const target = resolve("vercel.json");
    let existing = {};
    try { existing = JSON.parse(await readFile(target, "utf8")); } catch (error) { if (error.code !== "ENOENT") throw error; }
    await writeFile(target, JSON.stringify(configureBackend(process.argv[2], existing), null, 2) + "\n");
    console.log("vercel.json siap. Push perubahan frontend, kosongkan VITE_API_URL/VITE_CMS_CONTENT_URL di Vercel, lalu redeploy.");
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
