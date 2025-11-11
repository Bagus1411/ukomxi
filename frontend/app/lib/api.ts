// Resolve backend base URL with a sensible fallback for local dev
// Priority: NEXT_PUBLIC_BACKEND_URL env -> http://127.0.0.1:8000
export const API_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL &&
  process.env.NEXT_PUBLIC_BACKEND_URL.trim().length > 0
    ? process.env.NEXT_PUBLIC_BACKEND_URL
    : "http://127.0.0.1:8000";

export function getToken(): string | null {
  try {
    return localStorage.getItem("auth_token");
  } catch {
    return null;
  }
}

export function setToken(token: string) {
  try {
    localStorage.setItem("auth_token", token);
    // Notify app components that auth state changed
    try {
      const evt = new CustomEvent("auth:changed", { detail: { token } });
      window.dispatchEvent(evt);
    } catch {}
  } catch {}
}

export function clearToken() {
  try {
    localStorage.removeItem("auth_token");
    try {
      const evt = new CustomEvent("auth:changed", { detail: { token: null } });
      window.dispatchEvent(evt);
    } catch {}
  } catch {}
}

// Persist cart session id for guests
function getCartSessionId(): string | null {
  try {
    return localStorage.getItem("cart_session_id");
  } catch {
    return null;
  }
}

function setCartSessionId(id: string) {
  try {
    if (id && id.length > 0) localStorage.setItem("cart_session_id", id);
  } catch {}
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers || {});
  if (!headers.has("Content-Type") && init.body)
    headers.set("Content-Type", "application/json");
  if (!headers.has("Accept")) headers.set("Accept", "application/json");

  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const sid = getCartSessionId();
  if (sid) headers.set("X-Session-Id", sid);

  const base = API_URL.replace(/\/$/, "");
  const fullUrl = `${base}${path.startsWith("/") ? path : `/${path}`}`;
  // Add a client-side timeout to avoid hanging requests causing dev runtime timeouts
  const timeoutMs = Number(process.env.NEXT_PUBLIC_API_TIMEOUT_MS || 10000);
  const ctrl = new AbortController();
  const timer = setTimeout(() => {
    try {
      ctrl.abort();
    } catch {}
  }, Math.max(3000, timeoutMs));
  let res: Response;
  try {
    res = await fetch(fullUrl, {
      ...init,
      headers,
      credentials: "include",
      signal: ctrl.signal,
    });
  } catch (e: any) {
    if (e?.name === "AbortError") {
      throw new Error("Request timeout");
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
  const respSid = res.headers.get("X-Cart-Session-Id");
  if (respSid) setCartSessionId(respSid);
  return res;
}

export async function getJson<T = any>(path: string): Promise<T> {
  const res = await apiFetch(path);
  if (!res.ok) {
    // Try to extract a meaningful error message
    const ct = res.headers.get("content-type") || "";
    try {
      if (ct.includes("application/json")) {
        const data = await res.json();
        const msg =
          (data && (data.message || data.error)) || `HTTP ${res.status}`;
        const err: any = new Error(msg);
        err.name = "HttpError";
        err.status = res.status;
        err.data = data;
        throw err;
      }
      const text = await res.text();
      // Avoid dumping full HTML into the UI
      if (/<!doctype|<html/i.test(text)) throw new Error(`HTTP ${res.status}`);
      throw new Error(text || `HTTP ${res.status}`);
    } catch (e: any) {
      if (e instanceof Error) throw e;
      throw new Error(`HTTP ${res.status}`);
    }
  }
  return (await res.json()) as T;
}

export async function postJson<T = any>(
  path: string,
  body: any,
  init: RequestInit = {}
): Promise<T> {
  const res = await apiFetch(path, {
    method: "POST",
    body: JSON.stringify(body),
    ...init,
  });
  if (!res.ok) {
    const ct = res.headers.get("content-type") || "";
    try {
      if (ct.includes("application/json")) {
        const data = await res.json();
        const msg =
          (data && (data.message || data.error)) || `HTTP ${res.status}`;
        const err: any = new Error(msg);
        err.name = "HttpError";
        err.status = res.status;
        err.data = data;
        throw err;
      }
      const text = await res.text();
      if (/<!doctype|<html/i.test(text)) throw new Error(`HTTP ${res.status}`);
      throw new Error(text || `HTTP ${res.status}`);
    } catch (e: any) {
      if (e instanceof Error) throw e;
      throw new Error(`HTTP ${res.status}`);
    }
  }
  return (await res.json()) as T;
}

export async function putJson<T = any>(
  path: string,
  body: any,
  init: RequestInit = {}
): Promise<T> {
  const res = await apiFetch(path, {
    method: "PUT",
    body: JSON.stringify(body),
    ...init,
  });
  if (!res.ok) {
    const ct = res.headers.get("content-type") || "";
    try {
      if (ct.includes("application/json")) {
        const data = await res.json();
        const msg =
          (data && (data.message || data.error)) || `HTTP ${res.status}`;
        const err: any = new Error(msg);
        err.name = "HttpError";
        err.status = res.status;
        err.data = data;
        throw err;
      }
      const text = await res.text();
      if (/<!doctype|<html/i.test(text)) throw new Error(`HTTP ${res.status}`);
      throw new Error(text || `HTTP ${res.status}`);
    } catch (e: any) {
      if (e instanceof Error) throw e;
      throw new Error(`HTTP ${res.status}`);
    }
  }
  return (await res.json()) as T;
}

export async function delJson<T = any>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await apiFetch(path, {
    method: "DELETE",
    ...init,
  });
  if (!res.ok) {
    const ct = res.headers.get("content-type") || "";
    try {
      if (ct.includes("application/json")) {
        const data = await res.json();
        const msg =
          (data && (data.message || data.error)) || `HTTP ${res.status}`;
        const err: any = new Error(msg);
        err.name = "HttpError";
        err.status = res.status;
        err.data = data;
        throw err;
      }
      const text = await res.text();
      if (/<!doctype|<html/i.test(text)) throw new Error(`HTTP ${res.status}`);
      throw new Error(text || `HTTP ${res.status}`);
    } catch (e: any) {
      if (e instanceof Error) throw e;
      throw new Error(`HTTP ${res.status}`);
    }
  }
  try {
    return (await res.json()) as T;
  } catch {
    return {} as T;
  }
}
