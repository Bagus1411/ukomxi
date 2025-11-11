"use client";
import { useEffect, useState } from "react";
import { getToken } from "@/app/lib/api";

export function useAuth() {
  // Initialize synchronously to avoid redirect flicker and false unauth flashes
  const [token, setToken] = useState<string | null>(() => getToken());
  const [ready, setReady] = useState(true);

  useEffect(() => {
    const handler = () => {
      setToken(getToken());
    };
    window.addEventListener("auth:changed", handler as any);
    return () => window.removeEventListener("auth:changed", handler as any);
  }, []);

  return { token, isAuthed: !!token, ready };
}

export function requireAuthRedirect(pathname: string) {
  if (!getToken()) {
    return "/authentication/login?next=" + encodeURIComponent(pathname);
  }
  return null;
}
