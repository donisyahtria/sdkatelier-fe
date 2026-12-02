import test from "node:test";
import assert from "node:assert/strict";
import { configureBackend } from "../scripts/configure-vercel-backend.mjs";

test("Vercel routes auth and private media through same-origin without caching or losing SPA routes", () => {
  const previous = { redirects: [{ source: "/old", destination: "/", permanent: true }], rewrites: [{ source: "/custom", destination: "/other" }] };
  const config = configureBackend("https://sdk-api.up.railway.app", previous);
  assert.deepEqual(config.rewrites.slice(0, 2), [
    { source: "/api/:path*", destination: "https://sdk-api.up.railway.app/api/:path*" },
    { source: "/media/:path*", destination: "https://sdk-api.up.railway.app/media/:path*" },
  ]);
  assert.ok(config.rewrites.some((rule) => rule.source === "/admin/:path*" && rule.destination === "/index.html"));
  assert.ok(config.rewrites.some((rule) => rule.source === "/custom"));
  for (const path of ["/api/:path*", "/media/:path*"]) assert.ok(config.headers.find((rule) => rule.source === path).headers.some((header) => header.key === "CDN-Cache-Control" && header.value === "no-store"));
  assert.deepEqual(config.redirects, previous.redirects);
  assert.deepEqual(configureBackend("https://sdk-api.up.railway.app", config), config);
  assert.throws(() => configureBackend("http://localhost:4000"));
  assert.throws(() => configureBackend("https://user:password@example.test"));
  assert.throws(() => configureBackend("https://example.test/api"));
  assert.throws(() => configureBackend("https://example.test", { routes: [] }));
});
