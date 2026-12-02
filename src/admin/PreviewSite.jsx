import { useEffect } from "react";
import { useAdminSession } from "../hooks/useAdminSession";
import { useSiteContent } from "../hooks/useSiteContent";
import { ContentStatus } from "../components/ServerContent";
import AdminLogin from "./AdminLogin";
import "./admin.css";

function Draft({ Site, archive }) {
  const state = useSiteContent(true);
  if (!state.content) return <ContentStatus state={state} preview />;
  return <>
    <aside className="preview-banner">
      <span>PREVIEW DRAFT · Versi {state.revision} · Hanya admin · Belum diterbitkan</span>
      <nav>
        <a href="/preview">Homepage</a>
        <a href="/preview?view=projects">Semua proyek (termasuk draft)</a>
        <a href="/admin" target="_top">Kembali ke admin</a>
      </nav>
    </aside>
    <Site content={state.content} archive={archive} preview />
  </>;
}

export default function PreviewSite(props) {
  const auth = useAdminSession();
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow, noarchive";
    document.head.append(meta);
    return () => meta.remove();
  }, []);
  if (auth.status !== "authenticated") return <AdminLogin auth={auth} />;
  return <Draft {...props} />;
}
