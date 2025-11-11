"use client";

import React from "react";
import StatCard from "../components/StatCard";
import ChartCard from "../components/ChartCard";
import { ShoppingBag, DollarSign, Users } from "lucide-react";

const data = [
  { name: "Jan", sales: 1200 },
  { name: "Feb", sales: 1800 },
  { name: "Mar", sales: 2200 },
  { name: "Apr", sales: 1600 },
  { name: "May", sales: 2500 },
  { name: "Jun", sales: 2100 },
];

export default function AdminDashboard() {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Products" value="128" icon={<ShoppingBag />} />
        <StatCard title="Total Sales" value="$12,540" icon={<DollarSign />} />
        <StatCard title="Active Users" value="876" icon={<Users />} />
        <StatCard title="Revenue" value="$45,120" icon={<DollarSign />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ChartCard data={data} />
        </div>

        <div className="space-y-4">
          <div className="bg-white p-6 border border-gray-900">
            <h3 className="text-lg font-semibold">Top Products</h3>
            <ul className="mt-4 space-y-3 text-sm text-gray-700">
              <li className="flex justify-between">
                <span>Leather Bag</span>
                <span className="font-medium">320</span>
              </li>
              <li className="flex justify-between">
                <span>Premium Wallet</span>
                <span className="font-medium">210</span>
              </li>
              <li className="flex justify-between">
                <span>Silk Scarf</span>
                <span className="font-medium">124</span>
              </li>
            </ul>
          </div>

          <div className="bg-white p-6 border border-gray-900">
            <h3 className="text-lg font-semibold">Quick Actions</h3>
            <div className="mt-4 flex flex-col gap-3">
              <button className="w-full py-2 border border-gray-900 bg-gray-900 text-white font-medium">
                Create Product
              </button>
              <button className="w-full py-2 border border-gray-900">
                Export Sales
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
