"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { fetchAdmin } from "../../../lib/adminAuth";
import { useRouter } from "next/navigation";

type OrderDetail = {
  id: number;
  created_at: string;
  status: string;
  payment_status: string;
  subtotal: number;
  shipping_cost: number;
  discount_total: number;
  tax_total: number;
  total: number;
  customer: { id: number; name: string; email: string } | null;
  items: Array<{
    product: { id: number; name: string; slug: string } | null;
    variant: { id: number; name: string } | null;
    size: { id: number; name: string } | null;
    quantity: number;
    unit_price: number;
    total_price: number;
  }>;
};

export default function OrderDetailPage() {
  const params = useParams();
  const orderId = params?.id as string;
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [note, setNote] = useState("");
  const router = useRouter();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await fetchAdmin<OrderDetail>(`/admin/orders/${orderId}`);
        setOrder(data);
      } catch (e) {
        setError("Gagal memuat detail order");
      } finally {
        setLoading(false);
      }
    })();
  }, [orderId]);

  async function updatePayment(status: string) {
    try {
      setUpdating(true);
      const res = await fetchAdmin<{
        payment_status: string;
        status: string;
        changed_at?: string;
        unchanged?: boolean;
      }>(`/admin/orders/${orderId}/payment-status`, {
        method: "POST",
        body: JSON.stringify({ status, note: note || undefined }),
      });
      setOrder((prev) =>
        prev
          ? { ...prev, payment_status: res.payment_status, status: res.status }
          : prev
      );
      if (!res.unchanged) {
        setNote("");
      }
    } catch {
      setError("Gagal update payment status");
    } finally {
      setUpdating(false);
    }
  }

  async function deliverOrder() {
    if (!order) return;
    try {
      setUpdating(true);
      const res = await fetchAdmin<{
        status: string;
        delivered_at?: string;
        unchanged?: boolean;
      }>(`/admin/orders/${orderId}/deliver`, { method: "POST" });
      setOrder((prev) => (prev ? { ...prev, status: res.status } : prev));
    } catch {
      setError("Gagal menandai delivered");
    } finally {
      setUpdating(false);
    }
  }

  if (loading) return <div className="text-sm">Memuat...</div>;
  if (error)
    return <div className="border border-gray-900 px-3 py-2">{error}</div>;
  if (!order) return <div>Order tidak ditemukan.</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold uppercase tracking-wide">
          Order #{order.id}
        </h1>
        <button
          onClick={() => router.back()}
          className="px-3 py-2 border border-gray-900 text-xs uppercase tracking-wide"
        >
          Back
        </button>
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <div className="border border-gray-900 p-4">
            <h2 className="text-xs uppercase tracking-wider mb-3">Items</h2>
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-gray-900 text-[11px] uppercase tracking-wider">
                  <th className="text-left py-2">Product</th>
                  <th className="text-left py-2">Variant</th>
                  <th className="text-left py-2">Size</th>
                  <th className="text-left py-2">Qty</th>
                  <th className="text-left py-2">Unit</th>
                  <th className="text-left py-2">Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((it, i) => (
                  <tr key={i} className="border-b border-gray-200">
                    <td className="py-1">{it.product?.name}</td>
                    <td className="py-1">{it.variant?.name ?? "-"}</td>
                    <td className="py-1">{it.size?.name ?? "-"}</td>
                    <td className="py-1">{it.quantity}</td>
                    <td className="py-1">
                      Rp {it.unit_price.toLocaleString("id-ID")}
                    </td>
                    <td className="py-1">
                      Rp {it.total_price.toLocaleString("id-ID")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="space-y-4">
          <div className="border border-gray-900 p-4">
            <h2 className="text-xs uppercase tracking-wider mb-3">Ringkasan</h2>
            <div className="text-sm space-y-1">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>Rp {order.subtotal.toLocaleString("id-ID")}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>Rp {order.shipping_cost.toLocaleString("id-ID")}</span>
              </div>
              <div className="flex justify-between">
                <span>Discount</span>
                <span>Rp {order.discount_total.toLocaleString("id-ID")}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax</span>
                <span>Rp {order.tax_total.toLocaleString("id-ID")}</span>
              </div>
              <div className="flex justify-between font-semibold mt-2 border-t border-gray-200 pt-2">
                <span>Total</span>
                <span>Rp {order.total.toLocaleString("id-ID")}</span>
              </div>
            </div>
          </div>
          <div className="border border-gray-900 p-4 space-y-3">
            <h2 className="text-xs uppercase tracking-wider">Status</h2>
            <div className="flex items-center gap-2">
              <AdminStatusBadge
                status={order.status}
                paymentStatus={order.payment_status}
              />
              <span className="text-[10px] text-gray-500 uppercase tracking-wider">
                {order.status} / {order.payment_status}
              </span>
            </div>
            <div className="flex gap-2 mt-2">
              <button
                disabled={updating}
                onClick={() => updatePayment("pending")}
                className="px-3 py-2 border border-gray-900 text-xs uppercase tracking-wide disabled:opacity-50"
              >
                Set Pending
              </button>
              <button
                disabled={updating}
                onClick={() => updatePayment("paid")}
                className="px-3 py-2 border border-gray-900 text-xs uppercase tracking-wide disabled:opacity-50"
              >
                Set Paid
              </button>
              {order.status !== "delivered" && (
                <button
                  disabled={updating}
                  onClick={deliverOrder}
                  className="px-3 py-2 border border-gray-900 text-xs uppercase tracking-wide disabled:opacity-50"
                >
                  Set Delivered
                </button>
              )}
            </div>
            <div className="mt-3 space-y-2">
              <label className="text-[10px] uppercase tracking-wider">
                Catatan (opsional)
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full border border-gray-900 px-2 py-1 text-sm outline-none h-20"
                placeholder="Alasan perubahan status..."
              />
            </div>
          </div>
          <div className="border border-gray-900 p-4">
            <h2 className="text-xs uppercase tracking-wider mb-2">Customer</h2>
            {order.customer ? (
              <div className="text-sm space-y-1">
                <div>{order.customer.name}</div>
                <div className="text-gray-600 text-xs">
                  {order.customer.email}
                </div>
              </div>
            ) : (
              <div className="text-sm">Tidak ada data customer</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminStatusBadge({
  status,
  paymentStatus,
}: {
  status: string;
  paymentStatus: string;
}) {
  const sNorm = status === "processing" ? "in_delivery" : status.toLowerCase();
  const pNorm = paymentStatus.toLowerCase();
  let label = "";
  let classes = "bg-gray-100 text-gray-700 border-gray-300";
  if (sNorm === "delivered" && pNorm === "paid") {
    label = "Delivered";
    classes = "bg-green-50 text-green-700 border-green-200";
  } else if (sNorm === "in_delivery" && ["pending", "paid"].includes(pNorm)) {
    label = "In Delivery";
    classes = "bg-yellow-50 text-yellow-700 border-yellow-200";
  } else if (
    ["unpaid", "pending"].includes(pNorm) &&
    sNorm !== "delivered" &&
    sNorm !== "in_delivery"
  ) {
    label = pNorm === "unpaid" ? "Unpaid" : "Pending";
    classes = "bg-red-50 text-red-700 border-red-200";
  } else if (sNorm === "delivered" && pNorm !== "paid") {
    label = "Delivered";
    classes = "bg-red-50 text-red-700 border-red-200";
  } else {
    label = `${
      status === "processing" ? "in delivery" : status
    } / ${paymentStatus}`;
  }
  return (
    <span
      className={`inline-block text-[11px] px-2 py-0.5 rounded-full border ${classes}`}
    >
      {label}
    </span>
  );
}
