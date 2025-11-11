"use client";

import React from "react";
import { Search, Bell } from "lucide-react";

export default function AdminNavbar({ title }: { title?: string }) {
  return (
    <header className="border-b border-gray-900 px-6 py-3 flex items-center justify-between bg-white">
      <div>
        <h2 className="text-lg font-semibold tracking-wide uppercase">
          {title ?? "Dashboard"}
        </h2>
        <p className="text-xs text-gray-500">Overview and quick stats</p>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative">
          <input
            placeholder="Search"
            className="pl-8 pr-3 py-2 w-56 border border-gray-900 text-sm outline-none focus:bg-gray-50"
          />
          <div className="absolute left-2 top-2 text-gray-600">
            <Search size={14} />
          </div>
        </div>

        <button className="relative px-3 py-2 border border-transparent hover:border-gray-900">
          <Bell className="text-gray-700" size={16} />
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-gray-900" />
        </button>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-xs font-semibold uppercase tracking-wide">
              Admin
            </div>
            <div className="text-[10px] text-gray-500">Superuser</div>
          </div>
          <div className="w-9 h-9 border border-gray-900 flex items-center justify-center text-xs font-bold">
            A
          </div>
        </div>
      </div>
    </header>
  );
}
