import { useState } from "react";
import { paginateProjects } from "../lib/portfolio";
import { RevealLine } from "./Motion";
import ProjectDialog from "./ProjectDialog";

export default function ProjectArchive({ projects, email, preview = false }) {
  const params = new URLSearchParams(window.location.search);
  const category = ["Residential", "Commercial"].includes(
    params.get("category"),
  )
    ? params.get("category")
    : "All";
  const { items, total, pages, page } = paginateProjects(
    projects,
    category,
    params.get("page"),
  );
  const [selected, setSelected] = useState(
    preview
      ? projects.find(
          (project) =>
            project.id === params.get("project") && project.images.length,
        )
      : null,
  );
  const href = (nextCategory, nextPage = 1) => {
    const query = new URLSearchParams(preview ? { view: "projects" } : {});
    if (nextCategory !== "All") query.set("category", nextCategory);
    if (nextPage > 1) query.set("page", nextPage);
    return `${preview ? "/preview" : "/projects"}${query.size ? `?${query}` : ""}`;
  };
  return (
    <section className="archive" aria-labelledby="archive-title">
      <div className="archive-intro">
        <span className="section-label">
          OUR PORTFOLIO / {String(projects.length).padStart(2, "0")}
        </span>
        <h1 id="archive-title">
          <RevealLine>Spaces with</RevealLine>
          <RevealLine as="strong" delay={120}>
            a story.
          </RevealLine>
        </h1>
        <p>
          Ruang yang dirancang untuk kehidupan.
          <br />
          Jelajahi hunian dan ruang komersial dari SDK Atelier.
        </p>
      </div>
      <div className="archive-toolbar">
        <div className="archive-filters" aria-label="Kategori proyek">
          {["All", "Residential", "Commercial"].map((item) => (
            <a
              key={item}
              href={href(item)}
              aria-current={category === item ? "page" : undefined}
            >
              {item === "All" ? "Semua proyek" : item}
              <sup>
                {
                  projects.filter(
                    (project) => item === "All" || project.category === item,
                  ).length
                }
              </sup>
            </a>
          ))}
        </div>
        <span>
          {total} proyek · Halaman {page} / {pages}
        </span>
      </div>
      {items.length ? (
        <div className="archive-grid">
          {items.map((project) => (
            <article className="archive-card" key={project.id}>
              <button
                onClick={() => setSelected(project)}
                disabled={!project.images.length}
                aria-label={`Lihat proyek ${project.name || "Tanpa judul"}`}
              >
                <div className="archive-image">
                  {project.images.length ? (
                    <img
                      src={project.images[0]}
                      alt={project.name}
                      loading="lazy"
                    />
                  ) : (
                    <span>Belum ada foto</span>
                  )}
                  <span className="archive-open" aria-hidden="true">
                    ↗
                  </span>
                </div>
                <div className="archive-card-meta">
                  <span>{project.category}</span>
                  <span>{project.year}</span>
                </div>
                <h2>{project.name || "Proyek tanpa judul"}</h2>
                <p>{project.location}</p>
              </button>
            </article>
          ))}
        </div>
      ) : (
        <div className="archive-empty">
          <h2>Belum ada proyek di kategori ini.</h2>
          <p>Koleksi kami akan terus bertambah.</p>
          <a className="pill-button" href={href("All")}>
            Lihat semua proyek
          </a>
        </div>
      )}
      {pages > 1 && (
        <nav className="archive-pagination" aria-label="Halaman proyek">
          {page > 1 ? (
            <a href={href(category, page - 1)}>← Sebelumnya</a>
          ) : (
            <span aria-disabled="true">← Sebelumnya</span>
          )}
          <div>
            {Array.from({ length: pages }, (_, index) => index + 1)
              .filter(
                (number) =>
                  number === 1 ||
                  number === pages ||
                  Math.abs(number - page) <= 1,
              )
              .map((number, index, list) => (
                <span key={number}>
                  {index > 0 && number - list[index - 1] > 1 && (
                    <span className="pagination-gap">…</span>
                  )}
                  <a
                    href={href(category, number)}
                    aria-current={page === number ? "page" : undefined}
                  >
                    {number}
                  </a>
                </span>
              ))}
          </div>
          {page < pages ? (
            <a href={href(category, page + 1)}>Berikutnya →</a>
          ) : (
            <span aria-disabled="true">Berikutnya →</span>
          )}
        </nav>
      )}
      {selected && (
        <ProjectDialog
          key={selected.id}
          project={selected}
          onClose={() => setSelected(null)}
          email={email}
        />
      )}
    </section>
  );
}
