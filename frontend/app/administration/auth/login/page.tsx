"use client";
import React, { useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await axios.post(
        `${API_BASE}/admin/login`,
        { email, password },
        { timeout: 10000 }
      );
      const { token } = res.data;
      localStorage.setItem("admin_token", token);
      router.push("/administration/admin");
    } catch (err: any) {
      if (err.code === "ECONNABORTED") {
        setError("Tidak dapat terhubung ke server (timeout).");
      } else if (err.response) {
        setError(
          err.response?.data?.message || `Login gagal (${err.response.status})`
        );
      } else {
        setError("Tidak dapat terhubung ke server backend.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white text-gray-900">
      <form
        onSubmit={handleSubmit}
        className="w-[380px] border border-gray-900 p-8"
      >
        <h1 className="text-2xl font-semibold tracking-wide mb-1">
          Admin Panel
        </h1>
        <p className="text-sm text-gray-500 mb-6">
          Masuk untuk mengelola aplikasi.
        </p>

        {error && (
          <div className="bg-gray-900 text-white px-3 py-2 text-sm mb-4">
            {error}
          </div>
        )}

        <label className="block text-xs uppercase tracking-wider mb-1">
          Email
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full border border-gray-900 px-3 py-2 mb-4 outline-none focus:bg-gray-50"
          placeholder="admin@example.com"
        />

        <label className="block text-xs uppercase tracking-wider mb-1">
          Password
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="w-full border border-gray-900 px-3 py-2 mb-6 outline-none focus:bg-gray-50"
          placeholder="••••••••"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full border border-gray-900 px-4 py-3 font-semibold tracking-wide disabled:opacity-60"
        >
          {loading ? "Memproses..." : "Masuk"}
        </button>

        <div className="text-xs text-gray-500 mt-4">
          Akses terbatas untuk administrator.
        </div>
      </form>
    </div>
  );
}
