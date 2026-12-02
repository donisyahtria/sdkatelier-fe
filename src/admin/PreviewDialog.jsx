import { useState } from "react";

export default function PreviewDialog({ projectId }) {
  const [mobile, setMobile] = useState(false);
  const query = projectId ? `?view=projects&project=${encodeURIComponent(projectId)}` : "";
  return <>
    <div className="preview-controls">
      <span>Draft tersimpan · hanya dapat dibuka admin</span>
      <div>
        <button aria-pressed={!mobile} onClick={() => setMobile(false)}>Desktop</button>
        <button aria-pressed={mobile} onClick={() => setMobile(true)}>Mobile</button>
      </div>
      <a href={`/preview${query}`} target="_blank" rel="noreferrer">Buka tab baru ↗</a>
    </div>
    <div className="preview-canvas">
      <iframe className={mobile ? "preview-mobile" : ""} title="Preview draft website" src={`/preview${query}`} />
    </div>
  </>;
}
