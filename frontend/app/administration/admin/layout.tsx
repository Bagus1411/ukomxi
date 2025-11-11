"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getAdminToken } from "../lib/adminAuth";
import AdminSidebar from "../components/AdminSidebar";
import AdminNavbar from "../components/AdminNavbar";
import "./theme.css";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      router.replace("/administration/auth/login");
    }
  }, [router]);
  return (
    <div className="flex min-h-screen bg-white text-gray-900">
      <AdminSidebar />

      <div className="flex-1 flex flex-col">
        <AdminNavbar />
        <main className="p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
