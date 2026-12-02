import { useSiteContent } from "../hooks/useSiteContent";

export function ContentStatus({ state, preview = false }) {
  if (state.loading) return <div className="site-loading" role="status">Menyiapkan ruang…</div>;
  const empty = !preview && state.error?.status === 404;
  return <main className="content-status">
    <span>SDK ATELIER</span>
    <h1>{empty ? "Ruang baru sedang disiapkan." : "Halaman belum dapat dimuat."}</h1>
    <p>{empty ? "Cerita dan karya studio akan segera hadir di sini." : "Silakan periksa koneksi Anda dan coba lagi beberapa saat lagi."}</p>
    <button className="pill-button" onClick={state.retry}>Coba lagi</button>
    {preview && <a href="/admin" target="_top">Kembali ke admin</a>}
  </main>;
}

export default function ServerContent({ Site, archive }) {
  const state = useSiteContent();
  if (!state.content) return <ContentStatus state={state} />;
  return <Site content={state.content} archive={archive} />;
}
