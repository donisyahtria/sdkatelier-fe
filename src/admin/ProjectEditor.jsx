import { useState } from "react";
import { Field, UploadButton } from "./EditorFields";

export default function ProjectEditor({
  project,
  update,
  upload,
  mediaUrl,
  busy,
  onBack,
  onDelete,
  onPreview,
}) {
  const [error, setError] = useState("");
  const movePhoto = (index, direction) => {
    const images = [...project.images];
    [images[index], images[index + direction]] = [
      images[index + direction],
      images[index],
    ];
    update({ images });
  };
  return (
    <div className="project-editor">
      <button className="admin-text-button" onClick={onBack}>
        ← Kembali ke daftar proyek
      </button>
      <div className="admin-page-heading">
        <div>
          <span className="admin-kicker">PROJECT EDITOR</span>
          <h1>{project.name || "Proyek baru"}</h1>
          <p>Susun cerita dan detail yang membuat ruang ini istimewa.</p>
        </div>
        <button
          className="admin-button"
          onClick={onPreview}
          disabled={busy || !onPreview || !project.images.length}
          title={!onPreview ? "Preview belum tersedia pada tahap ini." : undefined}
        >
          Preview proyek ↗
        </button>
      </div>
      <div className="editor-columns">
        <section className="admin-panel">
          <h2>Informasi proyek</h2>
          <div className="form-grid">
            <Field label="Nama proyek">
              <input
                id="project-name"
                value={project.name}
                maxLength={80}
                onChange={(event) => update({ name: event.target.value })}
                placeholder="Contoh: Rumah Sela"
              />
            </Field>
            <Field label="Kategori">
              <select
                value={project.category}
                onChange={(event) => update({ category: event.target.value })}
              >
                <option>Residential</option>
                <option>Commercial</option>
              </select>
            </Field>
            <Field label="Lokasi">
              <input
                value={project.location}
                maxLength={80}
                onChange={(event) => update({ location: event.target.value })}
                placeholder="Jakarta"
              />
            </Field>
            <Field label="Tahun">
              <input
                value={project.year}
                inputMode="numeric"
                maxLength={4}
                onChange={(event) => update({ year: event.target.value })}
                placeholder="2026"
              />
            </Field>
            <div className="form-wide">
              <Field label="Cerita proyek">
                <textarea
                  value={project.description}
                  rows={6}
                  onChange={(event) =>
                    update({ description: event.target.value })
                  }
                  placeholder="Ceritakan karakter ruang, kebutuhan klien, dan pendekatan desainnya."
                />
              </Field>
            </div>
          </div>
        </section>
        <aside className="admin-panel">
          <h2>Penayangan</h2>
          <Field
            label="Status proyek"
            hint="Perubahan mulai tampil publik setelah Anda menekan Terbitkan."
          >
            <select
              value={project.status}
              onChange={(event) => update({ status: event.target.value })}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </Field>
          <label className="admin-checkbox">
            <input
              type="checkbox"
              checked={project.featured}
              onChange={(event) => update({ featured: event.target.checked })}
            />
            <span>Proyek unggulan di homepage</span>
          </label>
          <p className="admin-help">
            Hanya proyek published yang tampil. Homepage mengambil proyek
            unggulan sesuai batas dan urutannya.
          </p>
          <Field
            label="Urutan tampil"
            hint="Angka lebih kecil tampil lebih dulu."
          >
            <input
              type="number"
              min="0"
              step="1"
              value={project.order}
              onChange={(event) =>
                update({ order: Math.max(0, Number(event.target.value)) })
              }
            />
          </Field>
          <div className="editor-danger">
            <button className="admin-text-button danger" onClick={onDelete}>
              Hapus proyek
            </button>
          </div>
        </aside>
      </div>
      <section className="admin-panel">
        <div className="panel-heading">
          <div>
            <h2>
              Galeri foto{" "}
              <span className="admin-count">{project.images.length}</span>
            </h2>
            <p>
              Foto pertama menjadi cover; dua foto pertama menjadi preview
              homepage.
            </p>
          </div>
          <UploadButton
            multiple
            disabled={busy}
            onUpload={async (files) => {
              setError("");
              try {
                const assets = await upload(files);
                update((current) => ({
                  images: [
                    ...current.images,
                    ...assets.map((asset) => asset.url),
                  ],
                }));
              } catch (error) {
                if (error.uploaded?.length) update((current) => ({
                  images: [...current.images, ...error.uploaded.map((asset) => asset.url)],
                }));
                setError(error.message);
              }
            }}
          >
            Tambah foto
          </UploadButton>
        </div>
        {error && (
          <p className="admin-error" role="alert">
            {error}
          </p>
        )}
        {project.images.length ? (
          <ol className="editor-gallery">
            {project.images.map((src, index) => (
              <li key={`${src}-${index}`}>
                <div className="editor-photo">
                  <img src={mediaUrl(src)} alt={`Foto proyek ${index + 1}`} />
                  <span>
                    {index === 0
                      ? "COVER"
                      : index === 1
                        ? "PREVIEW"
                        : String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="editor-photo-actions">
                  <button
                    disabled={index === 0}
                    onClick={() => movePhoto(index, -1)}
                    aria-label={`Geser foto ${index + 1} ke kiri`}
                  >
                    ←
                  </button>
                  <button
                    disabled={index === project.images.length - 1}
                    onClick={() => movePhoto(index, 1)}
                    aria-label={`Geser foto ${index + 1} ke kanan`}
                  >
                    →
                  </button>
                  <button
                    className="danger"
                    onClick={() =>
                      update({
                        images: project.images.filter(
                          (_, item) => item !== index,
                        ),
                      })
                    }
                    aria-label={`Hapus foto ${index + 1}`}
                  >
                    Hapus
                  </button>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <div className="admin-empty">
            <span>▧</span>
            <h3>Mulai dengan foto pertama.</h3>
            <p>
              Upload beberapa foto sekaligus, lalu atur urutannya dengan tombol
              panah.
            </p>
          </div>
        )}
        <p className="admin-help">
          Format JPG, PNG, WebP, atau GIF. Maksimal 8 MB per foto. Foto detail
          dapat ditambahkan tanpa memperpanjang homepage.
        </p>
      </section>
    </div>
  );
}
