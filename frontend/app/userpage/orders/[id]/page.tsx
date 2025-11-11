"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import Navbar from "@/app/components/navbar";
import Footer from "@/app/components/footer";
import { getJson, postJson } from "@/app/lib/api";
import { useAuth, requireAuthRedirect } from "@/app/lib/useAuth";
import Link from "next/link";

interface OrderItem {
  product_id: number;
  product_name: string;
  variant_id: number | null;
  variant_name?: string | null;
  image?: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
}
interface OrderData {
  id: number;
  created_at: string;
  status: string;
  subtotal: number;
  shipping_cost: number;
  discount_total: number;
  tax_total: number;
  tax_rate?: number;
  total: number;
  shipping_method_code?: string | null;
  shipping_eta_min?: number | null;
  shipping_eta_max?: number | null;
  payment_status: string;
  payment?: {
    provider?: string | null;
    snap_token?: string | null;
    redirect_url?: string | null;
  };
  shipping_address?: {
    name?: string | null;
    phone?: string | null;
    line1?: string | null;
    line2?: string | null;
    city?: string | null;
    state?: string | null;
    postal_code?: string | null;
    country?: string | null;
  } | null;
  items: OrderItem[];
}

export default function OrderDetailsPage() {
  const { id } = useParams() as { id?: string };
  const orderId = id ? Number(id) : NaN;
  const router = useRouter();
  const { isAuthed, ready } = useAuth();
  const [order, setOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (!isAuthed) {
      router.replace(requireAuthRedirect(`/userpage/orders/${orderId}`)!);
      return;
    }
    if (!orderId || Number.isNaN(orderId)) {
      setError("Invalid order id");
      setLoading(false);
      return;
    }
    let mounted = true;
    getJson<OrderData>(`/api/orders/${orderId}`)
      .then((data) => {
        if (!mounted) return;
        setOrder(data);
      })
      .catch((e: any) => {
        if (!mounted) return;
        setError(e?.message || "Failed to load order");
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [orderId, isAuthed, ready, router]);

  const formatIDR = (n: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(n);

  const canPay = useMemo(
    () => order && order.payment_status === "pending",
    [order]
  );

  async function handlePay() {
    if (!order || !canPay) return;
    setPaying(true);
    let token = order.payment?.snap_token || null;
    if (!token) {
      try {
        const init = await postJson<{
          payment?: { snap_token?: string | null };
        }>(`/api/orders/${order.id}/initiate-payment`, {});
        token = init?.payment?.snap_token || null;
      } catch {}
    }
    if (!token) {
      setPaying(false);
      return;
    }
    const updateStatus = async (status: "pending" | "paid") => {
      try {
        await postJson(`/api/orders/${order.id}/payment-status`, { status });
        const fresh = await getJson<OrderData>(`/api/orders/${order.id}`);
        setOrder(fresh);
      } catch {}
    };
    const w: any = window as any;
    const startSnap = () => {
      if (w.snap && typeof w.snap.pay === "function") {
        w.snap.pay(token, {
          onSuccess: async () => {
            await updateStatus("paid");
            setPaying(false);
          },
          onPending: async () => {
            await updateStatus("pending");
            setPaying(false);
          },
          onError: async () => {
            await updateStatus("pending");
            setPaying(false);
          },
          onClose: async () => {
            await updateStatus("pending");
            setPaying(false);
          },
        });
      } else {
        console.warn("Snap not loaded yet");
        setPaying(false);
      }
    };
    // Ensure script loaded
    if (!w.snap) {
      const script = document.createElement("script");
      script.src = "https://app.sandbox.midtrans.com/snap/snap.js";
      // Optionally read from public env if exposed; fallback to blank
      script.setAttribute(
        "data-client-key",
        process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || ""
      );
      script.onload = () => startSnap();
      script.onerror = () => setPaying(false);
      document.body.appendChild(script);
    } else {
      startSnap();
    }
  }

  const formatDate = useMemo(
    () =>
      new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Jakarta",
      }),
    []
  );

  async function completeOrder() {
    if (!order || order.status?.toLowerCase() !== "in_delivery") return;
    try {
      await postJson(`/api/orders/${order.id}/complete`, {});
      const fresh = await getJson<OrderData>(`/api/orders/${order.id}`);
      setOrder(fresh);
    } catch {}
  }

  return (
    <div className="bg-white min-h-screen flex flex-col pt-16 text-gray-800">
      <Navbar />
      <main className="flex flex-1 max-w-5xl mx-auto w-full py-10 px-6 md:px-10">
        <div className="flex-1">
          <Link
            href="/userpage/orders"
            className="text-xs text-red-600 hover:text-red-700 underline"
          >
            ← Back to Orders
          </Link>
          <h1 className="text-2xl font-semibold mt-4 mb-6">Order Details</h1>
          {loading && <p className="text-gray-500 text-sm">Loading…</p>}
          {!loading && error && <p className="text-red-600 text-sm">{error}</p>}
          {!loading && order && (
            <div className="space-y-8">
              <div className="border border-gray-200 p-6 rounded-md bg-white">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-sm text-gray-700">
                      Order ID: {order.id}
                    </p>
                    <p className="text-sm text-gray-700">
                      Date: {formatDate.format(new Date(order.created_at))}
                    </p>
                  </div>
                  <OrderStatusBadge
                    status={order.status}
                    payment_status={order.payment_status}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4 text-xs mb-6">
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>{formatIDR(order.subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Shipping</span>
                      <span>
                        {order.shipping_cost > 0
                          ? formatIDR(order.shipping_cost)
                          : "FREE"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Discount</span>
                      <span>- {formatIDR(order.discount_total)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tax {order.tax_rate ?? 11}%</span>
                      <span>{formatIDR(order.tax_total)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Midtrans Fee</span>
                      <span>{formatIDR((order as any).midtrans_fee || 0)}</span>
                    </div>
                    <div className="flex justify-between font-semibold border-t pt-2 mt-1 text-sm">
                      <span>Grand Total</span>
                      <span>
                        {formatIDR(
                          (order as any).grand_total ||
                            order.total + ((order as any).midtrans_fee || 0)
                        )}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span>ETA</span>
                      <span>
                        {order.shipping_eta_min && order.shipping_eta_max
                          ? order.shipping_eta_min === order.shipping_eta_max
                            ? `${order.shipping_eta_min} hari`
                            : `${order.shipping_eta_min}-${order.shipping_eta_max} hari`
                          : "-"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Method</span>
                      <span>{order.shipping_method_code ?? "-"}</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  {order.items.map((it, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-4 border border-gray-100 rounded-md p-3"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            it.image
                              ? `/images/${it.image}`
                              : "https://via.placeholder.com/64x64?text=No+Image"
                          }
                          alt={it.product_name}
                          className="w-16 h-16 rounded object-cover border border-gray-200"
                        />
                        <div className="text-xs">
                          <div className="font-semibold text-gray-800">
                            {it.product_name}
                          </div>
                          {it.variant_name && (
                            <div className="text-gray-700">
                              Variant: {it.variant_name}
                            </div>
                          )}
                          <div className="text-gray-700">
                            Qty: {it.quantity}
                          </div>
                        </div>
                      </div>
                      <div className="text-xs font-semibold text-gray-800">
                        {formatIDR(it.total_price)}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-end gap-3 mt-6">
                  {order.status?.toLowerCase() === "in_delivery" && (
                    <button
                      onClick={completeOrder}
                      className="px-4 py-2 text-xs bg-black text-white rounded hover:bg-gray-800"
                    >
                      Complete Transaction
                    </button>
                  )}
                  {canPay && (
                    <button
                      onClick={handlePay}
                      disabled={paying}
                      className="px-4 py-2 text-xs bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
                    >
                      {paying ? "PROCESSING…" : "COMPLETE TRANSACTION"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

/* Reuse badge logic (duplicated minimal) */
function OrderStatusBadge({
  status,
  payment_status,
}: {
  status?: string;
  payment_status?: string;
}) {
  const s = status?.toLowerCase();
  const p = payment_status?.toLowerCase();
  let label = "";
  let style = "bg-gray-50 text-gray-600 border-gray-300";
  if (s === "delivered") {
    label = "Delivered";
    style = "bg-green-50 text-green-700 border-green-200";
  } else if (s === "in_delivery") {
    label = "Delivery";
    style = "bg-yellow-50 text-yellow-700 border-yellow-200";
  } else if (p === "unpaid" || p === "pending") {
    label = "Belum Dibayar";
    style = "bg-red-50 text-red-700 border-red-200";
  } else if (p === "paid") {
    label = "Paid";
    style = "bg-green-50 text-green-700 border-green-200";
  } else if (s) {
    label = s;
  } else if (p) {
    label = p;
  } else {
    label = "Unknown";
  }
  return (
    <span
      className={`text-xs px-2 py-0.5 rounded-full border ${style}`}
      title={label}
    >
      {label}
    </span>
  );
}
