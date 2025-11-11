"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Navbar from "@/app/components/navbar";
import Footer from "@/app/components/footer";
import { useEffect, useState } from "react";
import { getJson } from "@/app/lib/api";

type OrderInfo = {
  id: number;
  total: number;
  payment_status: string;
  status: string;
};

export default function PaymentSuccessPage() {
  const params = useSearchParams();
  const orderId = params.get("order_id");
  const isPending = params.get("pending") === "1";
  const isError = params.get("error") === "1";
  const [order, setOrder] = useState<OrderInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    if (!orderId) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const data = await getJson<{ order: OrderInfo }>(
          `/api/orders/${orderId}`
        );
        if (!mounted) return;
        setOrder(data.order || null);
      } catch (e: any) {
        if (!mounted) return;
        setError(e?.message || "Failed to load order");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [orderId]);

  return (
    <div className="min-h-screen bg-white text-gray-800 flex flex-col">
      <Navbar />
      <main className="flex-1 pt-24 px-6 pb-20 flex flex-col items-center">
        <div className="w-full max-w-2xl text-center">
          <div className="mx-auto mb-8 w-24 h-24 rounded-full flex items-center justify-center bg-green-100 text-green-600 border border-green-200">
            {isError ? (
              <span className="text-4xl">❌</span>
            ) : isPending ? (
              <span className="text-4xl">⏳</span>
            ) : (
              <span className="text-4xl">✔</span>
            )}
          </div>
          <h1 className="text-3xl font-semibold mb-4">
            {isError
              ? "Payment Failed"
              : isPending
              ? "Payment Pending"
              : "Payment Successful"}
          </h1>
          <p className="text-sm text-gray-600 max-w-md mx-auto">
            {isError &&
              "We couldn't confirm your payment. You can retry from your order details or contact support."}
            {isPending &&
              "Your payment is being processed. We'll update the order status shortly. You can review the order in your history."}
            {!isError &&
              !isPending &&
              "Thank you! Your order has been received and is now being processed."}
          </p>
          {loading && (
            <p className="mt-6 text-sm text-gray-500">Loading order…</p>
          )}
          {error && <p className="mt-6 text-sm text-red-600">{error}</p>}
          {!loading && !error && order && (
            <div className="mt-10 bg-gray-50 border border-gray-200 rounded-md p-6 text-left">
              <div className="grid grid-cols-2 gap-y-2 text-sm">
                <span className="text-gray-500">Order ID</span>
                <span className="font-semibold">{order.id}</span>
                <span className="text-gray-500">Total Paid</span>
                <span className="font-semibold">
                  Rp {order.total.toLocaleString("id-ID")}
                </span>
                <span className="text-gray-500">Payment Status</span>
                <span className="font-semibold capitalize">
                  {order.payment_status}
                </span>
                <span className="text-gray-500">Order Status</span>
                <span className="font-semibold capitalize">{order.status}</span>
              </div>
              <div className="mt-6 text-xs text-gray-500">
                You will receive an email confirmation shortly. Tracking will be
                available once the order ships.
              </div>
            </div>
          )}
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link
              href="/transaction/catalog"
              className="px-6 py-3 text-sm font-medium bg-black text-white rounded-md hover:bg-gray-900"
            >
              Continue Shopping
            </Link>
            <Link
              href="/cart"
              className="px-6 py-3 text-sm font-medium border border-gray-300 rounded-md hover:border-black"
            >
              View Cart
            </Link>
            <Link
              href="/userpage/orders"
              className="px-6 py-3 text-sm font-medium border border-gray-300 rounded-md hover:border-black"
            >
              Order History
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
