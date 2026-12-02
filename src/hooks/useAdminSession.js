import { useCallback, useEffect, useRef, useState } from "react";
import { authRequest } from "../lib/admin-api";

export function useAdminSession() {
  const [state, setState] = useState({ status: "checking", admin: null, message: "" });
  const [busy, setBusy] = useState(false);
  const latest = useRef(state);
  const current = useRef(null);
  const mutating = useRef(false);
  const update = useCallback((next) => {
    latest.current = next;
    setState(next);
  }, []);
  const begin = useCallback(() => {
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    return controller;
  }, []);

  const check = useCallback(async () => {
    if (mutating.current) return;
    const controller = begin();
    try {
      const admin = await authRequest("me", { signal: controller.signal });
      if (!controller.signal.aborted) update({ status: "authenticated", admin, message: "" });
    } catch (error) {
      if (controller.signal.aborted) return;
      update({
        status: error.status === 401 ? "anonymous" : "error",
        admin: null,
        message: error.status === 401
          ? latest.current.admin ? "Sesi Anda berakhir. Silakan masuk kembali." : ""
          : error.message,
      });
    }
  }, [begin, update]);

  useEffect(() => {
    // Old demo flags no longer grant access.
    try { sessionStorage.removeItem("djiwa-demo-admin"); } catch { /* Storage is optional for auth. */ }
    check();
    const onFocus = () => { if (!document.hidden) check(); };
    window.addEventListener("focus", onFocus);
    window.addEventListener("admin-session-expired", check);
    document.addEventListener("visibilitychange", onFocus);
    const timer = setInterval(onFocus, 60000);
    return () => {
      current.current?.abort();
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("admin-session-expired", check);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [check]);

  const login = async (email, password) => {
    if (mutating.current) return;
    mutating.current = true;
    setBusy(true);
    const controller = begin();
    try {
      const admin = await authRequest("login", { method: "POST", body: { email, password }, signal: controller.signal });
      // Verify the browser actually accepted the cookie before showing the workspace.
      await authRequest("me", { signal: controller.signal });
      if (!controller.signal.aborted) update({ status: "authenticated", admin, message: "" });
    } finally {
      mutating.current = false;
      setBusy(false);
    }
  };
  const logout = async () => {
    if (mutating.current) return;
    mutating.current = true;
    setBusy(true);
    const controller = begin();
    try {
      await authRequest("logout", { method: "POST", signal: controller.signal });
      if (!controller.signal.aborted) update({ status: "anonymous", admin: null, message: "" });
    } finally {
      mutating.current = false;
      setBusy(false);
    }
  };
  return { ...state, busy, check, login, logout };
}
