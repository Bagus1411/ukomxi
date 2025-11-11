"use client";

import React from "react";
import DataTable from "../../components/DataTable";

const columns = [
  { key: "id", label: "ID" },
  { key: "name", label: "Name" },
  { key: "email", label: "Email" },
  { key: "role", label: "Role" },
];

const data = [
  { id: 1, name: "John Doe", email: "john@example.com", role: "Customer" },
  { id: 2, name: "Jane Smith", email: "jane@example.com", role: "Admin" },
  { id: 3, name: "Alice Brown", email: "alice@example.com", role: "Customer" },
];

export default function UsersPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Users</h1>
        <div className="flex items-center gap-3">
          <button className="py-2 px-4 rounded-lg bg-gray-100 border">
            Import
          </button>
          <button className="py-2 px-4 rounded-lg bg-red-600 text-white">
            Create User
          </button>
        </div>
      </div>

      <DataTable columns={columns} data={data} />
    </div>
  );
}
