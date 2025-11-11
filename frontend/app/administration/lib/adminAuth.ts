export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("admin_token");
}

export function adminAuthHeaders(): Record<string, string> {
  const token = getAdminToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchAdmin<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const base = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api";
  const headers = {
    "Content-Type": "application/json",
    ...adminAuthHeaders(),
    ...(options.headers || {}),
  } as Record<string, string>;
  const res = await fetch(`${base}${path}`, { ...options, headers });
  if (!res.ok) throw new Error(`Admin request failed: ${res.status}`);
  return res.json() as Promise<T>;
}
