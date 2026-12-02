import test from "node:test";
import assert from "node:assert/strict";
import { uploadFiles, convertLegacyDraft } from "../src/lib/cms-media.js";

test("batch validates all files before uploading and preserves successful files on partial failure", async () => {
  const photo = { name: "photo.jpg", type: "image/jpeg", size: 100 };
  let calls = 0;
  await assert.rejects(uploadFiles([photo, { ...photo, type: "image/svg+xml" }], false, async () => { calls++; }));
  assert.equal(calls, 0);
  await assert.rejects(uploadFiles([photo, { ...photo, name: "second.jpg" }], false, async () => {
    if (++calls === 2) throw new Error("Connection lost");
    return { url: "https://studio.test/media/one.jpg" };
  }), (error) => error.uploaded.length === 1 && error.uploaded[0].url.endsWith("one.jpg"));
});

test("legacy import uploads each referenced asset once, preserves order and leaves original draft untouched", async () => {
  const original = { hero: "asset:a", images: ["asset:b", "asset:a", "/images/demo.jpg"] };
  const assets = [{ id: "asset:a" }, { id: "asset:b" }, { id: "asset:unused" }];
  const uploaded = [];
  const result = await convertLegacyDraft(original, assets, async (asset) => {
    uploaded.push(asset.id);
    return { url: "https://studio.test/" + asset.id.slice(6) };
  });
  assert.deepEqual(uploaded, ["asset:a", "asset:b"]);
  assert.deepEqual(result.images, ["https://studio.test/b", "https://studio.test/a", "/images/demo.jpg"]);
  assert.equal(original.hero, "asset:a");
});

test("legacy import fails before uploading if any file is missing and reuses completed uploads on retry", async () => {
  let calls = 0;
  await assert.rejects(convertLegacyDraft(["asset:missing"], [], async () => { calls++; }));
  assert.equal(calls, 0);
  const cache = new Map();
  const assets = [{ id: "asset:a" }, { id: "asset:b" }];
  await assert.rejects(convertLegacyDraft(["asset:a", "asset:b"], assets, async (asset) => {
    if (++calls === 2) throw new Error("Upload failed");
    return { url: "/media/" + asset.id.slice(6) };
  }, cache));
  const retried = [];
  const result = await convertLegacyDraft(["asset:b", "asset:a"], assets, async (asset) => {
    retried.push(asset.id);
    return { url: "/media/" + asset.id.slice(6) };
  }, cache);
  assert.deepEqual(retried, ["asset:b"]);
  assert.deepEqual(result, ["/media/b", "/media/a"]);
});
