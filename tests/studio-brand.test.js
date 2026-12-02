import test from "node:test";
import assert from "node:assert/strict";
import { rebrandLegacyContent } from "../src/lib/studio-brand.js";

test("legacy rebrand preserves original draft, IDs, custom contacts and media while replacing studio text", () => {
  const original = {
    studio: { name: "djiwaruang studio", email: "hello@djiwaruang.studio", instagramUrl: "https://instagram.com/djiwaruang" },
    about: { more: "Djiwaruang adalah studio interior." },
    projects: [{ id: "djiwaruang-project", name: "Djiwaruang Studio Residence", images: ["https://cdn.example/djiwaruang.jpg", "asset:djiwaruang-file"] }],
  };
  const result = rebrandLegacyContent(original);
  assert.equal(result.studio.name, "SDK Atelier");
  assert.equal(result.studio.email, "hello@sdkatelier.id");
  assert.equal(result.about.more, "SDK Atelier adalah studio interior.");
  assert.equal(result.projects[0].name, "SDK Atelier Residence");
  assert.equal(result.projects[0].id, original.projects[0].id);
  assert.deepEqual(result.projects[0].images, original.projects[0].images);
  assert.equal(result.studio.instagramUrl, original.studio.instagramUrl);
  assert.equal(original.studio.name, "djiwaruang studio");
  assert.deepEqual(rebrandLegacyContent(result), result);
  assert.deepEqual(rebrandLegacyContent({ studio: { email: "custom@sdkatelier.id" }, published: null }), { studio: { email: "custom@sdkatelier.id" }, published: null });
  assert.equal(rebrandLegacyContent({ email: "custom@djiwaruang.studio" }).email, "custom@djiwaruang.studio");
});
