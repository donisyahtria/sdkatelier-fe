import { useEffect, useRef, useState } from "react";
import { defaultContent } from "../data/content";
import { getContent } from "../lib/content";
import { normalizeContent } from "../lib/portfolio";
import {
  loadLocalWorkspace,
  saveLocalWorkspace,
  storeFiles,
} from "../lib/local-cms";

export function useWorkspace({ enabled = true } = {}) {
  const [workspace, setWorkspace] = useState(null);
  const [urls, setUrls] = useState({});
  const [storageError, setStorageError] = useState("");
  const createdUrls = useRef([]);
  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    (async () => {
      let seed;
      try {
        seed = normalizeContent(await getContent(controller.signal));
      } catch {
        seed = normalizeContent(defaultContent);
      }
      clearTimeout(timeout);
      try {
        const loaded = await loadLocalWorkspace(seed);
        if (disposed) return;
        const assetUrls = {};
        loaded.assets.forEach((asset) => {
          assetUrls[asset.id] = URL.createObjectURL(asset.blob);
          createdUrls.current.push(assetUrls[asset.id]);
        });
        setUrls(assetUrls);
        setWorkspace({
          ...loaded.workspace,
          draft: normalizeContent(loaded.workspace.draft),
          published: normalizeContent(loaded.workspace.published),
        });
      } catch {
        if (disposed) return;
        setStorageError(
          "Penyimpanan browser tidak tersedia. Izinkan penyimpanan situs untuk memakai dashboard demo.",
        );
        setWorkspace({
          draft: structuredClone(seed),
          published: structuredClone(seed),
          savedAt: null,
          publishedAt: null,
        });
      }
    })();
    return () => {
      disposed = true;
      clearTimeout(timeout);
      controller.abort();
      createdUrls.current.forEach((url) => URL.revokeObjectURL(url));
      createdUrls.current = [];
    };
  }, [enabled]);

  const save = async (draft, publish = false) => {
    const now = new Date().toISOString();
    const next = { ...workspace, draft: structuredClone(draft), savedAt: now };
    if (publish) {
      next.published = structuredClone(draft);
      next.publishedAt = now;
    }
    await saveLocalWorkspace(next);
    setWorkspace(next);
    return next;
  };
  const upload = async (files, allowVideo) => {
    const assets = await storeFiles(files, allowVideo);
    const next = {};
    assets.forEach((asset) => {
      next[asset.id] = URL.createObjectURL(asset.blob);
      createdUrls.current.push(next[asset.id]);
    });
    setUrls((previous) => ({ ...previous, ...next }));
    return assets;
  };
  return { workspace, urls, storageError, save, upload };
}
