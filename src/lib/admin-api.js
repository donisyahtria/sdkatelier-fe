export const baseUrl = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:4000" : "")
).replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest(path, { signal, body, method = "GET", timeoutMs = 10000 } = {}) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) abort();
  const timeout = setTimeout(abort, timeoutMs);
  const multipart = body instanceof FormData;
  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
      headers: body && !multipart ? { "Content-Type": "application/json" } : undefined,
      body: multipart ? body : body ? JSON.stringify(body) : undefined,
    });
    if (response.status === 204) return null;
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const error = new ApiError(
        response.status === 429
          ? "Terlalu banyak percobaan. Silakan coba lagi beberapa saat lagi."
          : data?.error || "Permintaan tidak berhasil. Silakan coba lagi.",
        response.status,
      );
      error.issues = data?.issues;
      if (response.status === 401 && path.startsWith("/api/admin/")) {
        window.dispatchEvent(new Event("admin-session-expired"));
      }
      throw error;
    }
    if (!data) throw new ApiError("Respons server tidak valid. Silakan coba lagi.");
    return data;
  } catch (error) {
    if (signal?.aborted) throw error;
    if (error instanceof ApiError) throw error;
    throw new ApiError("Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.");
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }
}

export async function authRequest(path, options) {
  const data = await apiRequest(`/api/auth/${path}`, options);
  if (path === "logout" && data === null) return null;
  if (!data?.admin?.email) throw new ApiError("Respons login tidak valid. Periksa konfigurasi backend.");
  return data.admin;
}
