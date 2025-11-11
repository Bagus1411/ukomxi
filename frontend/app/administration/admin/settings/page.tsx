"use client";

import React from "react";

export default function SettingsPage() {
  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <div className="bg-white p-6 rounded-xl shadow border border-gray-200">
        <h3 className="text-lg font-medium">General</h3>
        <div className="mt-4 grid grid-cols-1 gap-4">
          <label className="flex flex-col">
            <span className="text-sm text-gray-600 mb-2">Site Name</span>
            <input className="p-3 border rounded-lg" defaultValue="My Store" />
          </label>

          <label className="flex flex-col">
            <span className="text-sm text-gray-600 mb-2">Currency</span>
            <select className="p-3 border rounded-lg">
              <option>USD</option>
              <option>IDR</option>
            </select>
          </label>

          <div className="flex items-center gap-3 mt-2">
            <button className="py-2 px-4 rounded-lg bg-red-600 text-white">
              Save
            </button>
            <button className="py-2 px-4 rounded-lg border">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}
