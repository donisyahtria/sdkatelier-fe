import { Field, MediaField } from "./EditorFields";

export default function HomeEditor({
  content,
  change,
  upload,
  mediaUrl,
  busy,
}) {
  const text = (path, value, label, multiline = false) => (
    <Field label={label}>
      {multiline ? (
        <textarea
          rows={4}
          value={value}
          onChange={(event) => change(path, event.target.value)}
        />
      ) : (
        <input
          value={value}
          onChange={(event) => change(path, event.target.value)}
        />
      )}
    </Field>
  );
  const image = (path, value, label, video = false, required = true) => (
    <MediaField
      label={label}
      value={value}
      video={video}
      required={required}
      onChange={(value) => change(path, value)}
      upload={upload}
      mediaUrl={mediaUrl}
      disabled={busy}
    />
  );
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span className="admin-kicker">HOMEPAGE EDITOR</span>
          <h1>Cerita studio Anda.</h1>
          <p>Edit media, tulisan, layanan, dan kontak dari satu tempat.</p>
        </div>
      </div>
      <section className="admin-panel">
        <h2>Identitas & kontak</h2>
        <div className="form-grid">
          {text(["studio", "name"], content.studio.name, "Nama studio")}
          {text(["studio", "email"], content.studio.email, "Email kontak")}
          {text(
            ["studio", "location"],
            content.studio.location,
            "Lokasi studio",
          )}
          {text(
            ["studio", "instagramUrl"],
            content.studio.instagramUrl,
            "URL Instagram (opsional)",
          )}
          <Field label="Jumlah proyek unggulan di homepage">
            <select
              value={content.portfolio.featuredLimit}
              onChange={(event) =>
                change(
                  ["portfolio", "featuredLimit"],
                  Number(event.target.value),
                )
              }
            >
              <option value={4}>4 proyek</option>
              <option value={6}>6 proyek</option>
            </select>
          </Field>
        </div>
      </section>
      <section className="admin-panel">
        <h2>Hero / pembuka</h2>
        <div className="form-grid">
          <Field label="Jenis media">
            <select
              value={content.hero.media.type}
              onChange={(event) =>
                change(["hero", "media", "type"], event.target.value)
              }
            >
              <option value="image">Foto</option>
              <option value="gif">GIF</option>
              <option value="video">Video</option>
            </select>
          </Field>
          {text(
            ["hero", "media", "alt"],
            content.hero.media.alt,
            "Deskripsi media (teks alternatif)",
          )}
          {image(
            ["hero", "media", "src"],
            content.hero.media.src,
            "Media utama",
            content.hero.media.type === "video",
          )}
          {image(
            ["hero", "media", "poster"],
            content.hero.media.poster || "",
            "Poster / gambar diam",
            false,
            content.hero.media.type !== "image",
          )}
          {content.hero.title.map((line, index) => (
            <div key={index}>
              {text(["hero", "title", index], line, `Judul baris ${index + 1}`)}
            </div>
          ))}
          {text(["hero", "eyebrow"], content.hero.eyebrow, "Keterangan jasa")}
          {text(["hero", "caption"], content.hero.caption, "Caption hero")}
        </div>
      </section>
      <section className="admin-panel">
        <h2>Tentang studio</h2>
        <div className="form-grid">
          {content.about.heading.map((line, index) => (
            <div key={index}>
              {text(
                ["about", "heading", index],
                line,
                `Judul studio baris ${index + 1}`,
              )}
            </div>
          ))}
          <div className="form-wide">
            {text(
              ["about", "text"],
              content.about.text,
              "Deskripsi singkat",
              true,
            )}
          </div>
          <div className="form-wide">
            {text(
              ["about", "more"],
              content.about.more,
              "Cerita lengkap",
              true,
            )}
          </div>
          {content.about.images.map((item, index) => (
            <div key={index}>
              {image(
                ["about", "images", index, "src"],
                item.src,
                `Foto studio ${index + 1}`,
              )}
              {text(
                ["about", "images", index, "alt"],
                item.alt,
                "Deskripsi foto",
              )}
            </div>
          ))}
        </div>
      </section>
      <section className="admin-panel">
        <h2>Layanan</h2>
        {content.services.map((service, index) => (
          <div className="service-editor" key={index}>
            <span className="admin-count">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="form-grid">
              {text(
                ["services", index, "title"],
                service.title,
                "Nama layanan",
              )}
              {text(["services", index, "stage"], service.stage, "Tahap")}
              <div className="form-wide">
                {text(
                  ["services", index, "description"],
                  service.description,
                  "Deskripsi layanan",
                  true,
                )}
              </div>
            </div>
          </div>
        ))}
      </section>
      <section className="admin-panel">
        <h2>Journal / inspirasi</h2>
        <div className="form-grid">
          {text(["journal", "title"], content.journal.title, "Teks bergerak")}
          {text(["journal", "caption"], content.journal.caption, "Caption")}
          {content.journal.images.map((item, index) => (
            <div key={index}>
              {image(
                ["journal", "images", index, "src"],
                item.src,
                `Foto Journal ${index + 1}`,
              )}
              {text(
                ["journal", "images", index, "alt"],
                item.alt,
                "Deskripsi foto",
              )}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
