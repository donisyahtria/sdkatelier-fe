import test from "node:test";
import assert from "node:assert/strict";
import {
  featuredProjects,
  normalizeContent,
  paginateProjects,
  publicProjects,
  sameContent,
  publicationContent,
} from "../src/lib/portfolio.js";

test("publication comparison ignores JSONB key order and private edits, but detects gallery order and removals", () => {
  const draft = { studio: { name: "Studio", email: "studio@example.test" }, projects: [
    { id: "public", status: "published", images: ["a.jpg", "b.jpg"] },
    { id: "private", status: "draft", name: "Work in progress" },
  ] };
  const published = { projects: [{ images: ["a.jpg", "b.jpg"], status: "published", id: "public" }], studio: { email: "studio@example.test", name: "Studio" } };
  assert.equal(sameContent(publicationContent(draft), published), true);
  draft.projects[1].name = "Another private edit";
  assert.equal(sameContent(publicationContent(draft), published), true);
  draft.projects[0].images.reverse();
  assert.equal(sameContent(publicationContent(draft), published), false);
  draft.projects[0].status = "draft";
  assert.equal(sameContent(publicationContent(draft), published), false);
  assert.equal(sameContent(publicationContent(draft), null), false);
});

const projects = Array.from({ length: 25 }, (_, index) => ({
  id: `p${index}`,
  name: `Project ${index}`,
  order: index + 1,
  category: index % 2 ? "Commercial" : "Residential",
  status: index === 0 ? "draft" : "published",
  featured: true,
}));

test("homepage caps featured projects and never includes drafts", () => {
  const content = { projects, portfolio: { featuredLimit: 4 } };
  const result = featuredProjects(content);
  assert.equal(result.length, 4);
  assert.deepEqual(
    result.map((project) => project.id),
    ["p1", "p2", "p3", "p4"],
  );
  assert.equal(
    featuredProjects({ ...content, portfolio: { featuredLimit: 6 } }).length,
    6,
  );
  assert.equal(projects.length, 25);
});

test("non-featured published projects remain in archive, ordered independently of input", () => {
  const content = {
    projects: [
      { ...projects[4], order: 0, featured: false },
      projects[0],
      projects[2],
    ],
  };
  assert.deepEqual(
    publicProjects(content).map((project) => project.id),
    ["p4", "p2"],
  );
  assert.equal(publicProjects(content, true).length, 3);
});

test("pagination applies category before page slicing and clamps invalid pages", () => {
  const visible = publicProjects({ projects });
  const first = paginateProjects(visible, "Residential", 1);
  const second = paginateProjects(visible, "Residential", 2);
  assert.equal(first.total, 12);
  assert.equal(first.items.length, 9);
  assert.equal(second.items.length, 3);
  assert.equal(first.pages, 2);
  assert.equal(
    new Set([...first.items, ...second.items].map((project) => project.id))
      .size,
    12,
  );
  assert.equal(paginateProjects(visible, "All", -10).page, 1);
  assert.equal(paginateProjects(visible, "All", "bad").page, 1);
  assert.equal(paginateProjects(visible, "All", 999).page, 3);
  assert.deepEqual(paginateProjects([], "All").items, []);
});

test("legacy CMS metadata gets defaults without overwriting explicit editorial choices", () => {
  const normalized = normalizeContent({
    projects: [
      { id: "old", name: "Old" },
      { id: "new", name: "New", status: "draft", featured: false, order: 0 },
    ],
  });
  assert.equal(normalized.projects[0].status, "published");
  assert.equal(normalized.projects[0].featured, true);
  assert.equal(normalized.projects[1].status, "draft");
  assert.equal(normalized.projects[1].order, 0);
});
