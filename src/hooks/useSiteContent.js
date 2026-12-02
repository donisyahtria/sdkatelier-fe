import { useCallback, useEffect, useState } from "react";
import { getContent } from "../lib/content";
import { apiRequest } from "../lib/admin-api";
import { normalizeContent } from "../lib/portfolio";

export function useSiteContent(preview = false) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ loading: true, content: null, error: null });
  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setState({ loading: true, content: null, error: null });
    const timeout = setTimeout(() => controller.abort(), 10000);
    (async () => {
      try {
        const data = preview
          ? await apiRequest("/api/admin/content", { signal: controller.signal })
          : await getContent(controller.signal);
        if (active) setState({ loading: false, content: normalizeContent(preview ? data.draft : data), revision: data.revision, error: null });
      } catch (error) {
        if (active) setState({ loading: false, content: null, error });
      } finally { clearTimeout(timeout); }
    })();
    return () => { active = false; controller.abort(); clearTimeout(timeout); };
  }, [preview, attempt]);
  return { ...state, retry };
}
