"use client";

import React from "react";
import DataTable from "../../components/DataTable";
import { Image } from "lucide-react";

const columns = [
  { key: "id", label: "ID" },
  { key: "name", label: "Product" },
  { key: "price", label: "Price" },
  { key: "stock", label: "Stock" },
];

const data = [
  { id: 1, name: "Leather Bag", price: "$120", stock: 32 },
  { id: 2, name: "Premium Wallet", price: "$45", stock: 210 },
  { id: 3, name: "Silk Scarf", price: "$32", stock: 124 },
];

export default function ProductsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Products</h1>
        <div className="flex items-center gap-3">
          <button className="py-2 px-4 rounded-lg bg-gray-100 border">
            Import
          </button>
          <button className="py-2 px-4 rounded-lg bg-red-600 text-white">
            Create Product
          </button>
        </div>
      </div>

      <DataTable columns={columns} data={data} />
    </div>
  );
}
