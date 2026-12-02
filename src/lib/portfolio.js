export const PAGE_SIZE = 9;

// JSONB does not preserve object key order; editorial equality must ignore it.
export function sameContent(first, second) {
  const serialize = (value) => JSON.stringify(value, (_, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.keys(item).sort().map((key) => [key, item[key]]))
      : item);
  return serialize(first) === serialize(second);
}

export function publicationContent(draft) {
  return { ...draft, projects: draft.projects.filter((project) => project.status === "published") };
}

export function normalizeContent(content) {
  return {
    ...content,
    portfolio: { featuredLimit: 4, ...content.portfolio },
    projects: content.projects.map((project, index) => ({
      status: "published",
      featured: index < 4,
      order: index + 1,
      ...project,
    })),
  };
}

export function publicProjects(content, includeDrafts = false) {
  return content.projects
    .filter((project) => includeDrafts || project.status === "published")
    .slice()
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

export function featuredProjects(content) {
  return publicProjects(content)
    .filter((project) => project.featured)
    .slice(0, content.portfolio.featuredLimit);
}

export function paginateProjects(projects, category, requestedPage = 1) {
  const filtered = projects.filter(
    (project) => category === "All" || project.category === category,
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.max(
    1,
    Math.min(pages, Math.floor(Number(requestedPage)) || 1),
  );
  return {
    items: filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: filtered.length,
    pages,
    page,
  };
}

export function validateForPublish(content, assetKeys = []) {
  const errors = [];
  if (![4, 6].includes(content.portfolio.featuredLimit)) errors.push("Jumlah proyek unggulan harus 4 atau 6.");
  content.projects.forEach((project) => {
    if (!Number.isInteger(project.order) || project.order < 0) errors.push(`${project.name || "Proyek tanpa judul"}: urutan harus bilangan bulat minimal 0.`);
  });
  const required = (value, label) => {
    if (typeof value !== "string" || !value.trim())
      errors.push(`${label} wajib diisi.`);
  };
  const media = (value, label) => {
    if (assetKeys.includes(value)) return;
    try {
      if (
        !value ||
        !["http:", "https:"].includes(
          new URL(value, window.location.origin).protocol,
        )
      )
        throw new Error();
    } catch {
      errors.push(
        `${label} harus berupa foto/video yang diunggah atau URL http(s).`,
      );
    }
  };
  required(content.studio.name, "Nama studio");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(content.studio.email))
    errors.push("Alamat email studio belum valid.");
  required(content.studio.location, "Lokasi studio");
  if (content.studio.instagramUrl)
    media(content.studio.instagramUrl, "Tautan Instagram");
  media(content.hero.media.src, "Media hero");
  if (content.hero.media.type !== "image" || content.hero.media.poster)
    media(content.hero.media.poster, "Poster hero");
  required(content.hero.media.alt, "Deskripsi media hero");
  content.hero.title.forEach((line, index) =>
    required(line, `Judul hero baris ${index + 1}`),
  );
  required(content.hero.caption, "Caption hero");
  required(content.hero.eyebrow, "Keterangan jasa hero");
  content.about.heading.forEach((line, index) =>
    required(line, `Judul studio baris ${index + 1}`),
  );
  required(content.about.text, "Deskripsi studio");
  required(content.about.more, "Cerita studio");
  required(content.journal.title, "Judul Journal");
  required(content.journal.caption, "Caption Journal");
  [...content.about.images, ...content.journal.images].forEach(
    (image, index) => {
      media(image.src, `Foto studio/Journal ${index + 1}`);
      required(image.alt, `Deskripsi foto studio/Journal ${index + 1}`);
    },
  );
  content.services.forEach((service, index) => {
    required(service.title, `Nama layanan ${index + 1}`);
    required(service.stage, `Tahap layanan ${index + 1}`);
    required(service.description, `Deskripsi layanan ${index + 1}`);
  });
  content.projects
    .filter((project) => project.status === "published")
    .forEach((project, index) => {
      const label = project.name || `Proyek ${index + 1}`;
      required(project.name, `${label}: nama`);
      required(project.location, `${label}: lokasi`);
      required(project.year, `${label}: tahun`);
      required(project.description, `${label}: deskripsi`);
      if (!project.images.length)
        errors.push(`${label}: tambahkan minimal satu foto.`);
      project.images.forEach((src) => media(src, `${label}: foto`));
    });
  return errors;
}
