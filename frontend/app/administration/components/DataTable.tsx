"use client";

import React from "react";
import { motion } from "framer-motion";

type Column = { key: string; label: string };

export default function DataTable({
  columns,
  data,
}: {
  columns: Column[];
  data: any[];
}) {
  return (
    <div className="border border-gray-900">
      <table className="w-full table-fixed border-collapse">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-900">
            {columns.map((c) => (
              <th
                key={c.key}
                className="text-left px-3 py-2 text-[11px] uppercase tracking-wider font-semibold text-gray-700"
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <motion.tr
              key={i}
              whileHover={{ backgroundColor: "#f5f5f5" }}
              className="border-b border-gray-200"
            >
              {columns.map((c) => (
                <td key={c.key} className="px-3 py-2 text-sm text-gray-900">
                  {row[c.key] ?? "-"}
                </td>
              ))}
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
