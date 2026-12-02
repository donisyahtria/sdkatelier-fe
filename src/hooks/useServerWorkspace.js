import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "../lib/admin-api";
import { normalizeContent, publicationContent } from "../lib/portfolio";
import { readLegacyWorkspace } from "../lib/local-cms";
import { convertLegacyDraft, uploadFiles } from "../lib/cms-media";
import { rebrandLegacyContent } from "../lib/studio-brand";

function normalizeWorkspace(data) {
  if (!Number.isInteger(data?.revision) || !Array.isArray(data?.draft?.projects)) {
    throw new Error("Data draft dari server tidak valid.");
  }
  return { ...data, draft: normalizeContent(data.draft), published: data.published ? normalizeContent(data.published) : null };
}

export function useServerWorkspace(enabled) {
  const [workspace, setWorkspace] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [legacy, setLegacy] = useState(null);
  const [progress, setProgress] = useState("");
  const snapshot = useRef(null);
  const loadController = useRef(null);
  const imported = useRef(new Map());
  const attempted = useRef(false);
  const accept = useCallback((value) => {
    snapshot.current = value;
    setWorkspace(value);
    return value;
  }, []);
  const reload = useCallback(async () => {
    loadController.current?.abort();
    const controller = new AbortController();
    loadController.current = controller;
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/api/admin/content", { signal: controller.signal });
      if (controller.signal.aborted) return null;
      return accept(normalizeWorkspace(data));
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message);
      throw failure;
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [accept]);

  useEffect(() => {
    if (!enabled) { attempted.current = false; return; }
    if (!snapshot.current && !attempted.current) {
      attempted.current = true;
      reload().catch(() => {});
    }
    let cancelled = false;
    readLegacyWorkspace().then((data) => {
      if (!cancelled) setLegacy(data);
    }).catch(() => {}); // Unavailable browser storage never blocks the server CMS.
    return () => { cancelled = true; loadController.current?.abort(); attempted.current = false; };
  }, [enabled, reload]);

  const save = async (draft) => {
    if (!enabled || !snapshot.current) throw new Error("Sesi admin belum siap.");
    const previous = snapshot.current;
    const data = await apiRequest("/api/admin/content", {
      method: "PUT", body: { content: draft, revision: previous.revision },
    });
    if (data.revision !== previous.revision + 1 || !data.draft) throw new Error("Respons simpan belum dapat dipastikan. Muat versi server sebelum menyimpan ulang.");
    return accept(normalizeWorkspace({ ...previous, ...data }));
  };

  const publish = async () => {
    if (!enabled || !snapshot.current) throw new Error("Sesi admin belum siap.");
    const previous = snapshot.current;
    const result = await apiRequest("/api/admin/content/publish", {
      method: "POST", body: { revision: previous.revision },
    });
    if (result.revision !== previous.revision + 1 || !result.publishedAt) {
      throw new Error("Hasil publikasi belum dapat dipastikan. Muat versi server sebelum mencoba lagi.");
    }
    return accept({ ...previous, ...result, published: publicationContent(previous.draft) });
  };

  const uploadOne = async (file) => {
    const body = new FormData();
    body.append("file", file);
    return apiRequest("/api/admin/media", { method: "POST", body, timeoutMs: 120000 });
  };
  const upload = async (files, allowVideo = false) => {
    if (!enabled) throw new Error("Silakan masuk kembali sebelum mengunggah.");
    try {
      return await uploadFiles(files, allowVideo, uploadOne, (index, total) => setProgress(`Mengunggah ${index} dari ${total} file…`));
    } finally { setProgress(""); }
  };
  const importLocal = async () => {
    if (!legacy) throw new Error("Draft lokal tidak ditemukan.");
    return convertLegacyDraft(rebrandLegacyContent(normalizeContent(legacy.workspace.draft)), legacy.assets, async (asset) => {
      const file = new File([asset.blob], asset.name, { type: asset.type });
      const [media] = await upload([file], true);
      return media;
    }, imported.current);
  };
  const clear = () => {
    loadController.current?.abort();
    snapshot.current = null;
    attempted.current = false;
    setWorkspace(null);
    setLoading(false);
    setError("");
  };
  return { workspace, loading, error, legacy, progress, save, publish, upload, reload, importLocal, clear };
}
