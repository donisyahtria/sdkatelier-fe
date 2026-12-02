import { useEffect, useRef, useState } from "react";
import {
  featuredProjects,
  publicProjects,
  validateForPublish,
  sameContent,
  publicationContent,
} from "../lib/portfolio";
import ProjectEditor from "./ProjectEditor";
import HomeEditor from "./HomeEditor";
import AdminLogin from "./AdminLogin";
import PreviewDialog from "./PreviewDialog";
import { useAdminSession } from "../hooks/useAdminSession";
import { useServerWorkspace } from "../hooks/useServerWorkspace";
import "./admin.css";

function Modal({ children, title, onClose, className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const element = ref.current;
    element.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      element.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`admin-dialog ${className}`}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="admin-modal-heading">
        <h2>{title}</h2>
        <button autoFocus onClick={onClose} aria-label="Tutup dialog">
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}

const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value))
    : "Belum ada";

export default function AdminDashboard() {
  const auth = useAdminSession();
  const cms = useServerWorkspace(auth.status === "authenticated");
  const { workspace } = cms;
  const storageError = cms.error;
  const [working, setWorking] = useState(null);
  const [view, setView] = useState("overview");
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [workingBusy, setBusy] = useState(false);
  const busy = workingBusy || auth.busy || cms.loading;
  const [notice, setNotice] = useState("");
  const [errors, setErrors] = useState([]);
  const [confirmation, setConfirmation] = useState(null);
  const [conflict, setConflict] = useState(false);
  const [preview, setPreview] = useState(null);
  const errorRef = useRef(null);
  const dirty = !!working && !!workspace && !sameContent(working, workspace.draft);
  const unpublished =
    !!working && !!workspace && !sameContent(publicationContent(working), workspace.published);
  const mediaUrl = (value) => value || "";
  const currentProject = working?.projects.find(
    (project) => project.id === editingId,
  );
  const ordered = [...(working?.projects || [])].sort((a, b) => a.order - b.order);
  const listed = ordered.filter(
    (project) =>
      (status === "all" || project.status === status) &&
      (category === "all" || project.category === category) &&
      `${project.name} ${project.location}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );

  useEffect(() => {
    if (workspace && !working) setWorking(structuredClone(workspace.draft));
  }, [workspace, working]);

  useEffect(() => {
    if (!dirty && !busy) return;
    const prevent = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [dirty, busy]);
  useEffect(() => {
    if (errors.length) errorRef.current?.focus();
  }, [errors]);

  const navigate = (next) => {
    setView(next);
    setErrors([]);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const change = (path, value) =>
    setWorking((previous) => {
      const next = structuredClone(previous);
      let target = next;
      for (const key of path.slice(0, -1)) target = target[key];
      target[path.at(-1)] = value;
      return next;
    });
  const updateProject = (id, patch) =>
    setWorking((previous) => ({
      ...previous,
      projects: previous.projects.map((project) =>
        project.id === id
          ? {
              ...project,
              ...(typeof patch === "function" ? patch(project) : patch),
            }
          : project,
      ),
    }));
  const addProject = () => {
    const project = {
      id: `project-${crypto.randomUUID()}`,
      name: "",
      category: "Residential",
      location: "",
      year: String(new Date().getFullYear()),
      description: "",
      images: [],
      status: "draft",
      featured: false,
      order: Math.max(0, ...working.projects.map((item) => item.order)) + 1,
    };
    setWorking((previous) => ({
      ...previous,
      projects: [...previous.projects, project],
    }));
    setEditingId(project.id);
    navigate("editor");
  };
  const persist = async () => {
    if (busy || storageError || conflict) return;
    setErrors([]);
    setNotice("");
    setBusy(true);
    try {
      const saved = await cms.save(working);
      setWorking(structuredClone(saved.draft));
      setNotice("Draft tersimpan di server. Halaman publik belum berubah.");
    } catch (error) {
      if (error.status === 409) setConflict(true);
      setErrors(error.issues?.length
        ? error.issues.map((issue) => issue.path.join(" / ") + ": " + issue.message)
        : [error.message || "Draft belum berhasil disimpan."]);
    } finally { setBusy(false); }
  };
  const reloadDraft = async () => {
    setConfirmation(null);
    setBusy(true);
    try {
      const latest = await cms.reload();
      if (!latest) return;
      setWorking(structuredClone(latest.draft));
      setConflict(false);
      setErrors([]);
      setEditingId(null);
      setView("overview");
      setNotice("Draft terbaru dari server berhasil dimuat.");
    } catch (error) { setErrors([error.message]); }
    finally { setBusy(false); }
  };
  const openPreview = async (projectId = null) => {
    if (busy || storageError || conflict) return;
    setBusy(true);
    setErrors([]);
    setNotice("");
    try {
      if (dirty) {
        const saved = await cms.save(working);
        setWorking(structuredClone(saved.draft));
      }
      setPreview({ projectId });
    } catch (error) {
      if (error.status === 409) setConflict(true);
      setErrors(error.issues?.length ? error.issues.map((issue) => issue.path.join(" / ") + ": " + issue.message) : [error.message]);
    } finally { setBusy(false); }
  };
  const requestPublish = () => {
    if (busy || dirty || conflict || storageError) return;
    setNotice("");
    const issues = validateForPublish(working);
    setErrors(issues);
    if (issues.length) return;
    setConfirmation({
      title: "Terbitkan versi ini?",
      text: `Seluruh isi draft tersimpan akan mengganti website publik, termasuk teks, media, urutan, dan penghapusan. ${publicProjects(working).length} proyek siap ditampilkan; proyek berstatus draft tetap privat.`,
      action: "Terbitkan sekarang",
      onConfirm: async () => {
        setConfirmation(null);
        setBusy(true);
        try {
          await cms.publish();
          setNotice("Website berhasil diterbitkan. Buka atau muat ulang halaman publik untuk melihatnya.");
        } catch (error) {
          if (error.status === 409) setConflict(true);
          setErrors(error.issues?.length ? error.issues.map((issue) => issue.path.join(" / ") + ": " + issue.message) : [error.message]);
        } finally { setBusy(false); }
      },
    });
  };
  const requestReload = () => {
    if (!dirty) { reloadDraft(); return; }
    setConfirmation({
      title: "Muat versi server?",
      text: "Perubahan yang belum disimpan di editor akan diganti dengan versi server. Unduh draft Anda terlebih dahulu jika ingin menyimpannya.",
      action: "Muat versi server", onConfirm: reloadDraft,
    });
  };
  const downloadDraft = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(working, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "sdkatelier-draft.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const importLocal = () => setConfirmation({
    title: "Salin draft lokal ke editor?",
    text: "Isi editor saat ini akan diganti dengan draft lokal. Foto lokal yang digunakan akan diunggah ke server. Periksa hasilnya, lalu tekan Simpan draft untuk memperbarui database. Data lokal lama tetap disimpan.",
    action: "Salin ke editor",
    onConfirm: async () => {
      setConfirmation(null);
      setBusy(true);
      setErrors([]);
      try {
        const content = await cms.importLocal();
        setWorking(content);
        setEditingId(null);
        setView("overview");
        setNotice("Draft lokal sudah disalin ke editor. Periksa isi lalu Simpan draft.");
      } catch (error) { setErrors([error.message]); }
      finally { setBusy(false); }
    },
  });
  const upload = async (files, allowVideo = false) => {
    setBusy(true);
    try {
      return await cms.upload(files, allowVideo);
    } finally {
      setBusy(false);
    }
  };
  const logout = () => {
    const perform = async () => {
      setConfirmation(null);
      try {
        await auth.logout();
        cms.clear();
        setWorking(null);
        setConflict(false);
        setErrors([]);
        setNotice("");
      } catch (error) {
        setErrors([`Gagal keluar: ${error.message}`]);
      }
    };
    if (dirty)
      setConfirmation({
        title: "Keluar tanpa menyimpan?",
        text: "Perubahan yang belum disimpan akan dibuang. Draft terakhir tetap tersedia.",
        action: "Keluar",
        onConfirm: perform,
      });
    else perform();
  };

  if (auth.status !== "authenticated") return <AdminLogin auth={auth} />;
  if (!workspace || !working) return (
    <main className="admin-login">
      <section>
        <span className="admin-kicker">STUDIO MANAGER</span>
        <h1>Ruang kerja studio.</h1>
        {storageError ? <>
          <p role="alert">{storageError}</p>
          <button className="admin-button primary" disabled={busy} onClick={() => cms.reload().catch(() => {})}>Coba lagi</button>
        </> : <p role="status">Memuat draft dari server...</p>}
        <button className="admin-button" disabled={auth.busy} onClick={() => auth.logout().catch((error) => setErrors([error.message]))}>Keluar</button>
        {errors.length > 0 && <p role="alert">{errors[0]}</p>}
      </section>
    </main>
  );

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a className="admin-brand" href="/" target="_blank" rel="noreferrer">
          SDK Atelier<span>STUDIO MANAGER</span>
        </a>
        <span className="sidebar-caption">WORKSPACE</span>
        <nav aria-label="Navigasi admin">
          {[
            ["overview", "◫", "Ringkasan"],
            ["projects", "▧", "Proyek"],
            ["homepage", "⌂", "Homepage"],
          ].map(([id, icon, label]) => (
            <button
              key={id}
              disabled={busy}
              onClick={() => navigate(id)}
              aria-current={
                view === id || (id === "projects" && view === "editor")
                  ? "page"
                  : undefined
              }
            >
              <span aria-hidden="true">{icon}</span>
              {label}
              {id === "projects" && <small>{working.projects.length}</small>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className="demo-dot">ADMIN STUDIO</span>
          <p>
            {auth.admin.email}
            <br />
            Draft tersimpan di server.
          </p>
          <button
            className="admin-text-button"
            disabled={busy}
            onClick={logout}
          >
            Keluar ↗
          </button>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <span>
            Workspace <span>/</span>{" "}
            {view === "overview"
              ? "Ringkasan"
              : view === "homepage"
                ? "Homepage"
                : "Proyek"}
          </span>
          <a href="/" target="_blank" rel="noreferrer">
            Lihat website ↗
          </a>
          <button
            className="admin-mobile-logout"
            disabled={busy}
            onClick={logout}
          >
            Keluar
          </button>
          <span className="admin-avatar" aria-label={`Admin: ${auth.admin.email}`}>
            {auth.admin.email.charAt(0).toUpperCase()}
          </span>
        </header>
        <div className="admin-savebar">
          <div>
            <span className={`save-dot ${dirty ? "unsaved" : ""}`} />
            <span>
              {busy
                ? cms.progress || "Memproses…"
                : dirty
                  ? "Perubahan belum disimpan"
                  : unpublished
                    ? "Draft tersimpan · belum diterbitkan"
                    : "Semua perubahan tersimpan"}
            </span>
          </div>
          <div>
            <button className="admin-button" disabled={busy || !!storageError || conflict} onClick={() => openPreview()}>Preview</button>
            <button className="admin-button primary" disabled={busy || !dirty || !!storageError || conflict} onClick={persist}>Simpan draft</button>
            <button className="admin-button" disabled={busy || dirty || !!storageError || conflict || !unpublished} title={dirty ? "Simpan draft sebelum menerbitkan." : undefined} onClick={requestPublish}>Terbitkan</button>
          </div>
        </div>
        <div className="admin-content">
          <p className="admin-help server-stage-note">Preview menyimpan perubahan lalu membuka draft khusus admin. Simpan draft sebelum Terbitkan; hanya publikasi yang mengubah website pengunjung.</p>
          {cms.legacy && <details className="legacy-draft-panel">
            <summary>Draft lokal lama tersedia ({cms.legacy.workspace.draft.projects.length} proyek)</summary>
            <p>Anda bisa melanjutkan draft dari server atau menyalin draft lokal ke editor untuk diperiksa. Data lokal tidak dihapus.</p>
            <button className="admin-button" disabled={busy} onClick={importLocal}>Salin draft lokal</button>
          </details>}
          {(conflict || storageError) && <div className="admin-conflict" role="status">
            <p>{conflict ? "Draft di server telah berubah. Perubahan Anda masih ada di editor; simpan salinannya sebelum memuat versi server." : "Draft belum dapat dimuat ulang. Perubahan editor tetap tersedia."}</p>
            <div>
              <button className="admin-button" onClick={downloadDraft} disabled={busy}>Unduh draft saya</button>
              <button className="admin-button" onClick={requestReload} disabled={busy}>Muat versi server</button>
            </div>
          </div>}
          {storageError && (
            <p className="admin-error" role="alert">
              {storageError}
            </p>
          )}
          {notice && (
            <p className="admin-notice" role="status">
              {notice}
              <button
                aria-label="Tutup notifikasi"
                onClick={() => setNotice("")}
              >
                ×
              </button>
            </p>
          )}
          {errors.length > 0 && (
            <div
              className="admin-error"
              role="alert"
              tabIndex={-1}
              ref={errorRef}
            >
              <strong>Periksa sebelum melanjutkan:</strong>
              <ul>
                {errors.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </div>
          )}
          <fieldset className="admin-workspace" disabled={busy}>
            {view === "overview" && (
              <>
                <div className="admin-page-heading">
                  <div>
                    <span className="admin-kicker">
                      YOUR STUDIO, AT A GLANCE
                    </span>
                    <h1>
                      Ruang untuk
                      <br />
                      cerita baru.
                    </h1>
                    <p>
                      Portofolio yang baik dimulai dari detail yang dirawat.
                    </p>
                  </div>
                  <button className="admin-button primary" onClick={addProject}>
                    Tambah proyek <span>+</span>
                  </button>
                </div>
                <div className="admin-stats">
                  {[
                    [
                      "Total proyek",
                      working.projects.length,
                      "Dalam koleksi studio",
                    ],
                    [
                      "Published",
                      publicProjects(working).length,
                      "Siap ditayangkan saat publikasi",
                    ],
                    [
                      "Draft",
                      working.projects.filter(
                        (project) => project.status === "draft",
                      ).length,
                      "Masih dalam pengerjaan",
                    ],
                    [
                      "Di homepage",
                      featuredProjects(working).length,
                      `Maksimal ${working.portfolio.featuredLimit} proyek unggulan`,
                    ],
                  ].map(([label, count, caption]) => (
                    <div key={label}>
                      <span>{label}</span>
                      <strong>{String(count).padStart(2, "0")}</strong>
                      <small>{caption}</small>
                    </div>
                  ))}
                </div>
                <div className="admin-overview-grid">
                  <section className="admin-panel">
                    <div className="panel-heading">
                      <div>
                        <h2>Proyek pilihan homepage</h2>
                        <p>Urutan ini mengikuti pengaturan draft Anda.</p>
                      </div>
                      <button
                        className="admin-text-button"
                        onClick={() => navigate("projects")}
                      >
                        Kelola →
                      </button>
                    </div>
                    {featuredProjects(working).length ? (
                      <div className="featured-preview">
                        {featuredProjects(working).map((project) => (
                          <button
                            key={project.id}
                            onClick={() => {
                              setEditingId(project.id);
                              navigate("editor");
                            }}
                          >
                            <img
                              src={mediaUrl(project.images[0])}
                              alt={project.name}
                            />
                            <span>{project.name}</span>
                            <small>{project.category}</small>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="admin-empty">
                        <h3>Belum ada proyek unggulan.</h3>
                        <p>
                          Pilih proyek published untuk ditampilkan di homepage.
                        </p>
                      </div>
                    )}
                  </section>
                  <section className="admin-panel publication-panel">
                    <span className="admin-kicker">PUBLISHING</span>
                    <h2>
                      Dari draft
                      <br />
                      menjadi cerita.
                    </h2>
                    <ol>
                      <li>
                        <strong>01</strong>
                        <span>Edit konten dan media</span>
                      </li>
                      <li>
                        <strong>02</strong>
                        <span>Simpan lalu periksa preview</span>
                      </li>
                      <li>
                        <strong>03</strong>
                        <span>Terbitkan versi yang siap</span>
                      </li>
                    </ol>
                    <p>
                      Draft terakhir
                      <br />
                      <strong>{formatDate(workspace.savedAt)}</strong>
                    </p>
                    <p>
                      Publikasi terakhir
                      <br />
                      <strong>{formatDate(workspace.publishedAt)}</strong>
                    </p>
                  </section>
                </div>
              </>
            )}
            {view === "projects" && (
              <>
                <div className="admin-page-heading">
                  <div>
                    <span className="admin-kicker">PROJECT COLLECTION</span>
                    <h1>
                      Setiap ruang,
                      <br />
                      sebuah cerita.
                    </h1>
                    <p>Atur koleksi, status, serta proyek unggulan studio.</p>
                  </div>
                  <button className="admin-button primary" onClick={addProject}>
                    Tambah proyek <span>+</span>
                  </button>
                </div>
                <section className="admin-panel">
                  <div className="admin-list-filters">
                    <label>
                      <span className="sr-only">Cari proyek</span>
                      <input
                        type="search"
                        placeholder="Cari nama atau lokasi…"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                      />
                    </label>
                    <label>
                      <span className="sr-only">Filter status</span>
                      <select
                        value={status}
                        onChange={(event) => setStatus(event.target.value)}
                      >
                        <option value="all">Semua status</option>
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                      </select>
                    </label>
                    <label>
                      <span className="sr-only">Filter kategori</span>
                      <select
                        value={category}
                        onChange={(event) => setCategory(event.target.value)}
                      >
                        <option value="all">Semua kategori</option>
                        <option>Residential</option>
                        <option>Commercial</option>
                      </select>
                    </label>
                  </div>
                  <div className="admin-table-wrap">
                    <table className="admin-project-table">
                      <thead>
                        <tr>
                          <th>Proyek</th>
                          <th>Status</th>
                          <th>Homepage</th>
                          <th>Urutan</th>
                          <th>
                            <span className="sr-only">Tindakan</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {listed.map((project) => (
                          <tr key={project.id}>
                            <td>
                              <button
                                className="table-project"
                                onClick={() => {
                                  setEditingId(project.id);
                                  navigate("editor");
                                }}
                              >
                                {project.images.length ? (
                                  <img
                                    src={mediaUrl(project.images[0])}
                                    alt=""
                                  />
                                ) : (
                                  <span className="table-no-photo">▧</span>
                                )}
                                <span>
                                  <strong>
                                    {project.name || "Proyek tanpa judul"}
                                  </strong>
                                  <small>
                                    {project.category} ·{" "}
                                    {project.location || "Lokasi belum diisi"}
                                  </small>
                                </span>
                              </button>
                            </td>
                            <td>
                              <span
                                className={`status-badge ${project.status}`}
                              >
                                {project.status === "published"
                                  ? "Published"
                                  : "Draft"}
                              </span>
                            </td>
                            <td>
                              <button
                                className={`featured-toggle ${project.featured ? "active" : ""}`}
                                aria-label={`${project.featured ? "Hapus" : "Pilih"} ${project.name || "proyek"} sebagai unggulan`}
                                aria-pressed={project.featured}
                                onClick={() =>
                                  updateProject(project.id, {
                                    featured: !project.featured,
                                  })
                                }
                              >
                                {project.featured ? "★ Unggulan" : "☆ Pilih"}
                              </button>
                            </td>
                            <td>{String(project.order).padStart(2, "0")}</td>
                            <td>
                              <button
                                className="admin-text-button"
                                onClick={() => {
                                  setEditingId(project.id);
                                  navigate("editor");
                                }}
                              >
                                Edit ↗
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {!listed.length && (
                    <div className="admin-empty">
                      <h3>Tidak ada proyek yang cocok.</h3>
                      <p>Ubah pencarian atau tambahkan proyek baru.</p>
                    </div>
                  )}
                  <p className="admin-help">
                    {listed.length} dari {working.projects.length} proyek ·
                    Homepage menampilkan maksimal{" "}
                    {working.portfolio.featuredLimit} proyek published yang
                    ditandai unggulan.
                  </p>
                </section>
              </>
            )}
            {view === "editor" && currentProject && (
              <ProjectEditor
                key={currentProject.id}
                project={currentProject}
                update={(patch) => updateProject(currentProject.id, patch)}
                upload={upload}
                mediaUrl={mediaUrl}
                busy={busy}
                onBack={() => navigate("projects")}
                onPreview={() => openPreview(currentProject.id)}
                onDelete={() =>
                  setConfirmation({
                    title: "Hapus proyek dari draft?",
                    text: `${currentProject.name || "Proyek ini"} akan dihapus dari draft. Versi publik baru berubah setelah Anda menekan Terbitkan.`,
                    action: "Hapus proyek",
                    onConfirm: () => {
                      setWorking((previous) => ({
                        ...previous,
                        projects: previous.projects.filter(
                          (project) => project.id !== currentProject.id,
                        ),
                      }));
                      setConfirmation(null);
                      navigate("projects");
                    },
                  })
                }
              />
            )}
            {view === "homepage" && (
              <HomeEditor
                content={working}
                change={change}
                upload={upload}
                mediaUrl={mediaUrl}
                busy={busy}
              />
            )}
          </fieldset>
          <footer className="admin-footer">
            <span>SDK ATELIER</span>
            <span>Draft tersimpan di server</span>
          </footer>
        </div>
      </div>
      {preview && <Modal title="Preview website" className="admin-preview-dialog" onClose={() => setPreview(null)}>
        <PreviewDialog projectId={preview.projectId} />
      </Modal>}
      {confirmation && (
        <Modal title={confirmation.title} onClose={() => setConfirmation(null)}>
          <div className="confirm-body">
            <p>{confirmation.text}</p>
            <div>
              <button
                className="admin-button"
                onClick={() => setConfirmation(null)}
              >
                Batal
              </button>
              <button
                className="admin-button danger-solid"
                onClick={confirmation.onConfirm}
              >
                {confirmation.action}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
