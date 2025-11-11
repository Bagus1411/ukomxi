"use client";

import React, { useEffect, useMemo, useState } from "react";
import DataTable from "../../components/DataTable";
import Link from "next/link";
import { fetchAdmin } from "../../lib/adminAuth";

type AdminOrder = {
  id: number;
  created_at: string;
  status: string;
  payment_status: string;
  total: number;
  customer: { id: number; name: string; email: string } | null;
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await fetchAdmin<{
          orders: AdminOrder[];
          meta: { page: number; last_page: number };
        }>(`/admin/orders?page=${page}`);
        setOrders(res.orders);
        setLastPage(res.meta.last_page);
      } catch (e: any) {
        setError("Gagal memuat orders");
      } finally {
        setLoading(false);
      }
    })();
  }, [page]);

  const columns = useMemo(
    () => [
      { key: "id", label: "Order" },
      { key: "customer", label: "Customer" },
      { key: "total", label: "Total" },
      { key: "status", label: "Status" },
      { key: "actions", label: "" },
    ],
    []
  );

  const rows = orders.map((o) => ({
    id: `#${o.id}`,
    customer: o.customer?.name
      ? `${o.customer.name} (${o.customer.email})`
      : "-",
    total: `Rp ${o.total.toLocaleString("id-ID")}`,
    status: (
      <AdminStatusBadge status={o.status} paymentStatus={o.payment_status} />
    ),
    actions: (
      <Link className="underline" href={`/administration/admin/orders/${o.id}`}>
        Detail
      </Link>
    ),
  }));

  function displayStatus(raw: string) {
    const s = raw.toLowerCase();
    if (s === "processing") return "in delivery";
    return raw;
  }

  function AdminStatusBadge({
    status,
    paymentStatus,
  }: {
    status: string;
    paymentStatus: string;
  }) {
    const sNorm =
      status === "processing" ? "in_delivery" : status.toLowerCase();
    const pNorm = paymentStatus.toLowerCase();
    let label = "";
    let classes = "bg-gray-100 text-gray-700 border-gray-300";
    // Green: paid + delivered
    if (sNorm === "delivered" && pNorm === "paid") {
      label = "Delivered";
      classes = "bg-green-50 text-green-700 border-green-200";
      // Yellow/Orange: in_delivery + (pending|paid)
    } else if (sNorm === "in_delivery" && ["pending", "paid"].includes(pNorm)) {
      label = "In Delivery";
      classes = "bg-yellow-50 text-yellow-700 border-yellow-200";
      // Red: unpaid or pending (not in delivery / delivered)
    } else if (
      ["unpaid", "pending"].includes(pNorm) &&
      sNorm !== "delivered" &&
      sNorm !== "in_delivery"
    ) {
      label = pNorm === "unpaid" ? "Unpaid" : "Pending";
      classes = "bg-red-50 text-red-700 border-red-200";
      // Delivered but not paid (edge case) -> keep delivered label red alert
    } else if (sNorm === "delivered" && pNorm !== "paid") {
      label = "Delivered";
      classes = "bg-red-50 text-red-700 border-red-200";
      // Fallback: show combined for clarity
    } else {
      label = `${displayStatus(status)} / ${paymentStatus}`;
    }
    return (
      <span
        className={`inline-block text-[11px] px-2 py-0.5 rounded-full border ${classes}`}
      >
        {label}
      </span>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold tracking-wide uppercase">
          Orders
        </h1>
        <div className="flex gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-2 border border-gray-900 text-xs uppercase tracking-wide disabled:opacity-40"
          >
            Prev
          </button>
          <button
            disabled={page >= lastPage}
            onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
            className="px-3 py-2 border border-gray-900 text-xs uppercase tracking-wide disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      {error && (
        <div className="border border-gray-900 px-3 py-2 text-sm">{error}</div>
      )}
      {loading ? (
        <div className="text-sm">Memuat...</div>
      ) : (
        <>
          <DataTable columns={columns} data={rows} />
          <div className="flex justify-between items-center text-xs mt-2">
            <span>
              Halaman {page} / {lastPage}
            </span>
            <span>Menampilkan {orders.length} order</span>
          </div>
        </>
      )}
    </div>
  );
}
