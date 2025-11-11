"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Home, Box, Users, ShoppingCart, Settings, LogOut } from "lucide-react";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import { fetchAdmin } from "../lib/adminAuth";

// Sidebar closes by default and expands when hovered.
// Palette: monochrome (grays) with thin red accents.
export default function AdminSidebar() {
  const [hovered, setHovered] = useState(false);
  const router = useRouter();

  const pathname = usePathname() || "";

  const items = [
    {
      label: "Dashboard",
      href: "/administration/admin",
      icon: <Home size={18} />,
    },
    {
      label: "Products",
      href: "/administration/admin/products",
      icon: <Box size={18} />,
    },
    {
      label: "Orders",
      href: "/administration/admin/orders",
      icon: <ShoppingCart size={18} />,
    },
    {
      label: "Customers",
      href: "/administration/admin/users",
      icon: <Users size={18} />,
    },
    {
      label: "Settings",
      href: "/administration/admin/settings",
      icon: <Settings size={18} />,
    },
  ];

  return (
    <motion.aside
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      initial={false}
      animate={{ width: hovered ? 240 : 72 }}
      transition={{ type: "tween", duration: 0.14 }}
      className="h-screen flex flex-col border-r border-gray-900 bg-white text-gray-900"
    >
      <div className="px-3 py-4 border-b border-gray-900">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 flex items-center justify-center border border-gray-900 text-xs font-bold">
            ADM
          </div>
          <h1
            className={`text-sm tracking-wide font-semibold uppercase ${
              !hovered ? "opacity-0 w-0 overflow-hidden" : "opacity-100"
            }`}
          >
            Admin Panel
          </h1>
        </div>
      </div>

      <nav className="flex-1 px-2 py-4 space-y-1">
        {items.map((it) => {
          const active = pathname.startsWith(it.href);
          return (
            <Link href={it.href} key={it.href} className="block">
              <div
                className={`flex items-center gap-3 px-3 py-2 border border-transparent hover:border-gray-900 ${
                  active ? "border-gray-900 bg-gray-50" : ""
                }`}
              >
                <span className="text-gray-700">{it.icon}</span>
                <span
                  className={`text-xs font-medium tracking-wide ${
                    !hovered ? "opacity-0 w-0 overflow-hidden" : "opacity-100"
                  }`}
                >
                  {it.label}
                </span>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-2 border-t border-gray-900">
        <button
          className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs tracking-wide uppercase border border-transparent hover:border-gray-900"
          onClick={async () => {
            try {
              await fetchAdmin("/admin/logout", { method: "POST" });
            } catch {}
            localStorage.removeItem("admin_token");
            router.replace("/administration/auth/login");
          }}
        >
          <LogOut size={16} />
          <span
            className={`${
              !hovered ? "opacity-0 w-0 overflow-hidden" : "opacity-100"
            }`}
          >
            Logout
          </span>
        </button>
      </div>
    </motion.aside>
  );
}
