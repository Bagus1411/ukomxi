"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function AuthCallbackPage() {
  const params = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    const token = params.get("token");
    const provider = params.get("provider");
    if (token) {
      try {
        localStorage.setItem("auth_token", token);
      } catch {}
    }
    // After storing token, send user to homepage (or close modal if you use one)
    router.replace("/");
  }, [params, router]);

  return (
    <main className="min-h-screen flex items-center justify-center text-sm text-gray-700">
      Completing sign-in...
    </main>
  );
}
