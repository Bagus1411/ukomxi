"use client";

import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

// Monochrome chart with subtle red accent used in small places
export default function ChartCard({ data }: { data: Array<any> }) {
  return (
    <div className="bg-white p-6 border border-gray-900">
      <h3 className="text-base font-semibold mb-4 tracking-wide uppercase flex items-center gap-2">
        Monthly Sales
        <span className="w-2 h-2 bg-gray-900" />
      </h3>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="name" stroke="#6b7280" />
            <YAxis stroke="#6b7280" />
            <Tooltip wrapperStyle={{}} cursor={{ fill: "#f5f5f5" }} />
            <Bar dataKey="sales" fill="#111827" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
