"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  FiUser,
  FiShoppingBag,
  FiRotateCcw,
  FiMapPin,
  FiLogOut,
} from "react-icons/fi";
import Navbar from "@/app/components/navbar";
import Footer from "@/app/components/footer";
import { getJson, postJson } from "@/app/lib/api";
import { Star } from "lucide-react";
import { useEffect, useMemo, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth, requireAuthRedirect } from "@/app/lib/useAuth";

type OrderItem = {
  product_id: number;
  product_name: string;
  product_slug?: string;
  variant_id: number | null;
  variant_name?: string | null;
  image?: string | null;
  quantity: number;
  unit_price: number; // IDR integer
  total_price: number; // IDR integer
};

type OrderSummary = {
  id: number;
  created_at: string;
  status: string;
  subtotal: number;
  shipping_cost: number;
  discount_total: number;
  tax_total: number;
  tax_rate?: number;
  shipping_method_code?: string | null;
  shipping_eta_min?: number | null;
  shipping_eta_max?: number | null;
  total: number;
  midtrans_fee?: number;
  grand_total?: number;
  payment_status: string;
  items: OrderItem[];
};

type OrdersResponse = {
  orders: OrderSummary[];
  meta?: {
    page: number;
    per_page: number;
    total: number;
    last_page: number;
  };
};

export default function OrdersPage() {
  const router = useRouter();
  const params = useSearchParams();
  const { isAuthed, ready } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState({
    page: 1,
    per_page: 5,
    total: 0,
    last_page: 1,
  });
  // Initialize page state from URL param synchronously to avoid bounce back to 1
  const initialPage = (() => {
    const raw = params.get("page");
    const num = raw ? Number(raw) : 1;
    return !Number.isNaN(num) && num > 0 ? num : 1;
  })();
  const [page, setPage] = useState(initialPage);
  const pageSize = 5;
  // Filters: all | paid | unpaid | in_delivery | delivered
  const initialFilter = (params.get("filter") || "all").toLowerCase();
  const [filter, setFilter] = useState<
    "all" | "paid" | "unpaid" | "in_delivery" | "delivered"
  >(
    (["all", "paid", "unpaid", "in_delivery", "delivered"] as const).includes(
      initialFilter as any
    )
      ? (initialFilter as any)
      : "all"
  );
  // Modal state for order detail popup
  const [detailOpen, setDetailOpen] = useState(false);
  type OrderDetail = OrderSummary & {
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
  };
  const [detailOrder, setDetailOrder] = useState<OrderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const openDetails = async (o: OrderSummary) => {
    setDetailLoading(true);
    setDetailOpen(true);
    try {
      const full = await getJson<OrderDetail>(`/api/orders/${o.id}`);
      setDetailOrder(full);
    } catch {
      // fallback to shallow data
      setDetailOrder(o as any);
    } finally {
      setDetailLoading(false);
    }
  };
  const closeDetails = () => {
    setDetailOpen(false);
    setDetailOrder(null);
  };

  // Remove previous debounced param sync; rely on explicit updates from navigation clicks

  // Ensure consistent SSR/CSR markup: defer auth-based UI until mounted
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let mounted = true;
    if (!ready) return; // wait until hook ready
    if (!isAuthed) {
      // redirect to login preserving next
      router.replace(requireAuthRedirect("/userpage/orders")!);
      return;
    }
    (async () => {
      try {
        const res = await getJson<OrdersResponse>(
          `/api/orders?page=${page}&per_page=${pageSize}`
        );
        if (!mounted) return;
        setOrders(res.orders || []);
        if (res.meta) {
          setMeta({
            page: res.meta.page,
            per_page: res.meta.per_page,
            total: res.meta.total,
            last_page: res.meta.last_page,
          });
        } else {
          setMeta({
            page: 1,
            per_page: pageSize,
            total: res.orders?.length || 0,
            last_page: 1,
          });
        }
      } catch (e: any) {
        if (!mounted) return;
        setError("Failed to load orders. Please ensure you're logged in.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [isAuthed, ready, router, page]);

  // Helper to change page and sync URL immediately
  const goToPage = (p: number) => {
    if (p === page) return;
    setPage(p);
    const nextParams = new URLSearchParams(params.toString());
    nextParams.set("page", String(p));
    nextParams.set("filter", filter);
    router.replace(`/userpage/orders?${nextParams.toString()}`);
  };

  const formatIDR = (n: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(n);

  const paginationRange = useMemo(() => {
    const totalPages = meta.last_page;
    const windowSize = 5;
    const start = Math.max(1, page - Math.floor(windowSize / 2));
    const end = Math.min(totalPages, start + windowSize - 1);
    const computedStart = Math.max(1, end - windowSize + 1);
    return Array.from(
      { length: end - computedStart + 1 },
      (_, idx) => computedStart + idx
    );
  }, [page, meta.last_page]);

  // Stable date formatter to avoid hydration mismatches (fixed TZ/locale)
  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Jakarta",
      }),
    []
  );

  const filteredOrders = useMemo(() => {
    if (filter === "all") return orders;
    if (filter === "paid")
      return orders.filter((o) => o.payment_status?.toLowerCase() === "paid");
    if (filter === "unpaid")
      return orders.filter((o) => {
        const p = o.payment_status?.toLowerCase();
        return p === "pending" || p === "unpaid" || !p;
      });
    if (filter === "in_delivery")
      return orders.filter((o) => o.status?.toLowerCase() === "in_delivery");
    if (filter === "delivered")
      return orders.filter((o) => o.status?.toLowerCase() === "delivered");
    return orders;
  }, [orders, filter]);

  return (
    <div className="bg-white min-h-screen flex flex-col pt-16 text-gray-800">
      {/* Navbar */}
      <Navbar />

      {/* Container */}
      <main className="flex flex-1 max-w-7xl mx-auto w-full py-10 px-6 md:px-10 gap-10">
        {/* Sidebar */}
        <aside className="w-1/4 bg-white shadow-sm border border-gray-200 p-6 h-[650px] flex-shrink-0">
          <nav className="space-y-2">
            <SidebarItem
              icon={<FiUser />}
              text="Profile"
              href="/userpage/profile"
            />
            <SidebarItem
              icon={<FiShoppingBag />}
              text="My Orders"
              href="/userpage/orders"
              active
            />
            <SidebarItem
              icon={<FiMapPin />}
              text="My Address"
              href="/userpage/address"
            />
            <div className="border-t border-gray-200 pt-4 mt-4">
              <SidebarItem icon={<FiLogOut />} text="Logout" href="#" danger />
            </div>
          </nav>
        </aside>

        {/* Orders Content */}
        <section className="flex-1 space-y-8 min-h-[650px]">
          <div className="bg-white shadow-sm border border-gray-200 p-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-6">
              My Orders
            </h2>
            {/* Filters */}
            <div className="mb-5 flex flex-wrap gap-2 text-xs">
              {(
                [
                  { key: "all", label: "All" },
                  { key: "paid", label: "Paid" },
                  { key: "unpaid", label: "Unpaid/Pending" },
                  { key: "in_delivery", label: "In Delivery" },
                  { key: "delivered", label: "Delivered" },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  onClick={() => {
                    setFilter(f.key as any);
                    // sync URL and reset to page 1 for clarity
                    const nextParams = new URLSearchParams(params.toString());
                    nextParams.set("filter", f.key);
                    nextParams.set("page", "1");
                    router.replace(`/userpage/orders?${nextParams.toString()}`);
                    setPage(1);
                  }}
                  className={`px-3 py-1 rounded border ${
                    filter === f.key
                      ? "bg-gray-900 text-white border-gray-900"
                      : "border-gray-300 text-gray-700 hover:border-gray-500"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            {mounted && !isAuthed && (
              <div className="text-sm text-gray-600 mb-4">
                Silakan login untuk melihat riwayat order.
                <button
                  onClick={() =>
                    router.push(
                      "/authentication/login?next=" +
                        encodeURIComponent("/userpage/orders")
                    )
                  }
                  className="ml-2 underline text-red-600 hover:text-red-700 text-xs"
                >
                  Login sekarang →
                </button>
              </div>
            )}

            <div className="space-y-8">
              {!mounted && <p className="text-gray-500">Loading…</p>}
              {mounted && isAuthed && loading && (
                <p className="text-gray-500">Loading your orders…</p>
              )}
              {mounted && isAuthed && error && !loading && (
                <p className="text-red-600">{error}</p>
              )}
              {mounted &&
                isAuthed &&
                !loading &&
                !error &&
                filteredOrders.length === 0 && (
                  <p className="text-gray-500">You have no orders yet.</p>
                )}
              {mounted &&
                isAuthed &&
                !loading &&
                !error &&
                filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    className="border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow duration-300 bg-white"
                  >
                    <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-700">
                          Order ID: {order.id}
                        </p>
                        <p className="text-sm text-gray-700">
                          Date:{" "}
                          {dateFormatter.format(new Date(order.created_at))}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Unified status/payment badge mapping */}
                          <OrderStatusBadge
                            status={order.status}
                            payment_status={order.payment_status}
                          />
                          {order.status && (
                            <span className="text-[11px] text-gray-400">•</span>
                          )}
                          {order.status && (
                            <span className="text-xs text-gray-500">
                              {order.status}
                            </span>
                          )}
                        </div>
                        <div className="text-right space-y-1">
                          <p
                            className="text-base font-semibold text-gray-900"
                            title="Grand Total"
                          >
                            {formatIDR(
                              ((order as any).grand_total as number) ||
                                order.total +
                                  (((order as any).midtrans_fee || 0) as number)
                            )}
                          </p>
                          <p className="text-xs text-gray-500">
                            {order.shipping_method_code ?? "-"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Order Items */}
                    <div className="space-y-4">
                      {order.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-6 border border-gray-100 rounded-lg p-4"
                        >
                          <div className="flex items-center gap-4">
                            <img
                              src={
                                item.image
                                  ? `/images/${item.image}`
                                  : "https://via.placeholder.com/80x80?text=No+Image"
                              }
                              alt={item.product_name}
                              className="w-20 h-20 rounded-lg object-cover border border-gray-200"
                            />
                            <div>
                              <h3 className="font-medium text-gray-900">
                                {item.product_name}
                              </h3>
                              <p className="text-sm text-gray-700">
                                {item.variant_name
                                  ? `Variant: ${item.variant_name}`
                                  : ""}
                              </p>
                              <p className="text-sm text-gray-700">
                                Qty: {item.quantity}
                              </p>
                            </div>
                          </div>
                          <p className="font-semibold text-gray-900">
                            {formatIDR(item.total_price)}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Brief meta instead of full breakdown (moved to details) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 text-sm text-gray-700">
                      <div className="space-y-1">
                        <div className="flex justify-between">
                          <span>
                            Shipping{" "}
                            {order.shipping_method_code
                              ? `(${order.shipping_method_code})`
                              : ""}
                          </span>
                          <span>
                            {order.shipping_cost > 0
                              ? formatIDR(order.shipping_cost)
                              : "FREE"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>ETA</span>
                          <span>
                            {order.shipping_eta_min && order.shipping_eta_max
                              ? order.shipping_eta_min ===
                                order.shipping_eta_max
                                ? `${order.shipping_eta_min} hari`
                                : `${order.shipping_eta_min}-${order.shipping_eta_max} hari`
                              : "-"}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-xs text-gray-700">Status</span>
                          <OrderStatusBadge
                            status={order.status}
                            payment_status={order.payment_status}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end mt-4">
                      <button
                        onClick={() => openDetails(order)}
                        className="text-sm font-medium text-red-600 hover:text-red-700 transition"
                      >
                        View Order Details →
                      </button>
                    </div>
                  </div>
                ))}
            </div>
            {isAuthed && !loading && !error && meta.last_page > 1 && (
              <div className="flex items-center justify-end gap-2 mt-10">
                <button
                  className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-40"
                  disabled={page <= 1}
                  onClick={() => goToPage(Math.max(1, page - 1))}
                >
                  Prev
                </button>
                {paginationRange.map((p) => (
                  <button
                    key={p}
                    className={`px-3 py-1.5 border text-sm rounded ${
                      p === page
                        ? "border-gray-900 bg-gray-900 text-white"
                        : "border-gray-300 text-gray-700 hover:border-gray-500"
                    }`}
                    onClick={() => goToPage(p)}
                  >
                    {p}
                  </button>
                ))}
                <button
                  className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-40"
                  disabled={page >= meta.last_page}
                  onClick={() => goToPage(Math.min(meta.last_page, page + 1))}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </section>
      </main>
      {/* Footer */}
      <Footer />
      {/* Order details modal */}
      <AnimatePresence>
        {detailOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
            aria-modal="true"
            role="dialog"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
              className="w-full max-w-2xl bg-white rounded-md shadow-xl border border-gray-200 p-6"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold">
                    Order #{detailOrder?.id}
                  </h3>
                  <p className="text-xs text-gray-700 mt-1">
                    {detailOrder &&
                      dateFormatter.format(new Date(detailOrder.created_at))}
                  </p>
                </div>
                <button
                  onClick={closeDetails}
                  className="w-8 h-8 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center hover:bg-gray-200"
                  aria-label="Close order details"
                >
                  ✕
                </button>
              </div>
              {detailLoading && (
                <div className="text-sm text-gray-700">Loading details…</div>
              )}
              {!detailLoading && detailOrder && (
                <>
                  <div className="grid grid-cols-2 gap-4 text-xs mb-6">
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span>{formatIDR(detailOrder.subtotal)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>
                          Shipping{" "}
                          {detailOrder.shipping_method_code &&
                            `(${detailOrder.shipping_method_code})`}
                        </span>
                        <span>
                          {detailOrder.shipping_cost > 0
                            ? formatIDR(detailOrder.shipping_cost)
                            : "FREE"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Discount</span>
                        <span>- {formatIDR(detailOrder.discount_total)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Tax {detailOrder.tax_rate ?? 11}%</span>
                        <span>{formatIDR(detailOrder.tax_total)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Midtrans Fee</span>
                        <span>
                          {formatIDR(
                            ((detailOrder as any).midtrans_fee || 0) as number
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between font-semibold border-t pt-2 mt-1 text-sm">
                        <span>Grand Total</span>
                        <span>
                          {formatIDR(
                            (((detailOrder as any).grand_total as number) ||
                              detailOrder.total +
                                (((detailOrder as any).midtrans_fee ||
                                  0) as number)) as number
                          )}
                        </span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <span>Status</span>
                        <OrderStatusBadge
                          status={detailOrder.status}
                          payment_status={detailOrder.payment_status}
                          small
                        />
                      </div>
                      <div className="flex justify-between">
                        <span>ETA</span>
                        <span>
                          {detailOrder.shipping_eta_min &&
                          detailOrder.shipping_eta_max
                            ? detailOrder.shipping_eta_min ===
                              detailOrder.shipping_eta_max
                              ? `${detailOrder.shipping_eta_min} hari`
                              : `${detailOrder.shipping_eta_min}-${detailOrder.shipping_eta_max} hari`
                            : "-"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                    {detailOrder.items.map((it, i) => (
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
                        <div className="flex items-center gap-3">
                          <div className="text-xs font-semibold text-gray-800">
                            {formatIDR(it.total_price)}
                          </div>
                          {/* Quick review button: only show when delivered */}
                          {it.product_slug &&
                            (detailOrder?.status || "").toLowerCase() ===
                              "delivered" && (
                              <QuickReviewButton
                                slug={it.product_slug}
                                productName={it.product_name}
                                canReviewByStatus={true}
                              />
                            )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 flex justify-end">
                    <button
                      onClick={closeDetails}
                      className="text-xs font-medium text-gray-700 underline mr-4"
                    >
                      Close
                    </button>
                    {/* Payment button only if pending */}
                    {detailOrder.payment_status.toLowerCase() === "pending" && (
                      <PayNowInline
                        order={detailOrder}
                        onPaid={async () => {
                          try {
                            const fresh = await getJson<OrderDetail>(
                              `/api/orders/${detailOrder.id}`
                            );
                            setDetailOrder(fresh);
                            const res = await getJson<OrdersResponse>(
                              `/api/orders?page=${page}&per_page=${pageSize}`
                            );
                            setOrders(res.orders || []);
                            // auto-close modal after successful payment
                            closeDetails();
                          } catch {}
                        }}
                      />
                    )}
                    {/* Complete Order button when in delivery */}
                    {detailOrder.status?.toLowerCase() === "in_delivery" && (
                      <CompleteOrderButton
                        orderId={detailOrder.id}
                        onCompleted={async () => {
                          try {
                            const fresh = await getJson<OrderDetail>(
                              `/api/orders/${detailOrder.id}`
                            );
                            setDetailOrder(fresh);
                            const res = await getJson<OrdersResponse>(
                              `/api/orders?page=${page}&per_page=${pageSize}`
                            );
                            setOrders(res.orders || []);
                          } catch {}
                        }}
                      />
                    )}
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---- SidebarItem Component ---- */
function SidebarItem({
  icon,
  text,
  href,
  active = false,
  danger = false,
}: {
  icon: React.ReactNode;
  text: string;
  href: string;
  active?: boolean;
  danger?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center w-full gap-3 py-2.5 px-4 transition-all duration-300 group relative overflow-hidden ${
        active
          ? "bg-gray-900 text-white font-medium"
          : danger
          ? "text-red-600 hover:bg-red-50"
          : "text-gray-700 hover:text-gray-900 hover:bg-gray-50"
      }`}
    >
      <span className="text-lg">{icon}</span>
      <span className="font-medium text-sm tracking-wide">{text}</span>
    </Link>
  );
}

/* ---- Inline Pay Now Button using Midtrans Snap ---- */
function PayNowInline({
  order,
  onPaid,
}: {
  order: {
    id: number;
    payment?: { provider?: string | null; snap_token?: string | null };
  };
  onPaid: () => void | Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    // Always (re)generate a fresh snap token from backend to ensure popup method selection
    type InitPayResp =
      | {
          payment?: {
            provider?: string | null;
            snap_token?: string | null;
            redirect_url?: string | null;
          };
          [k: string]: any;
        }
      | {
          provider?: string | null;
          snap_token?: string | null;
          redirect_url?: string | null;
          [k: string]: any;
        };
    let token: string | null = null;
    try {
      const init = (await postJson(
        `/api/orders/${order.id}/initiate-payment`,
        {}
      )) as InitPayResp;
      token =
        (init as any)?.payment?.snap_token ||
        (init as any)?.snap_token ||
        order?.payment?.snap_token ||
        null;
    } catch (e) {
      // fallback to existing token if available
      token = order?.payment?.snap_token || null;
    }
    if (!token) {
      setBusy(false);
      return;
    }
    const w: any = window as any;
    // best-effort update helper
    const updateStatus = async (status: "pending" | "paid") => {
      try {
        await postJson(`/api/orders/${order.id}/payment-status`, { status });
      } catch {}
    };
    const start = () => {
      if (w.snap && typeof w.snap.pay === "function") {
        w.snap.pay(token, {
          onSuccess: async () => {
            await updateStatus("paid");
            setBusy(false);
            await onPaid();
          },
          onPending: async () => {
            await updateStatus("pending");
            setBusy(false);
            await onPaid();
          },
          onError: async () => {
            await updateStatus("pending");
            setBusy(false);
          },
          onClose: async () => {
            await updateStatus("pending");
            setBusy(false);
          },
        });
      } else {
        console.warn("Midtrans snap not loaded");
        setBusy(false);
      }
    };
    if (!w.snap) {
      const s = document.createElement("script");
      s.src = "https://app.sandbox.midtrans.com/snap/snap.js";
      s.setAttribute(
        "data-client-key",
        process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || ""
      );
      s.onload = start;
      s.onerror = () => setBusy(false);
      document.body.appendChild(s);
    } else {
      start();
    }
  }
  return (
    <button
      onClick={run}
      disabled={busy}
      className="px-4 py-2 text-xs bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
    >
      {busy ? "PROCESSING…" : "PAY NOW"}
    </button>
  );
}

/* ---- Quick Review Button & Modal ---- */
function QuickReviewButton({
  slug,
  productName,
  canReviewByStatus,
}: {
  slug: string;
  productName: string;
  canReviewByStatus?: boolean;
}) {
  const { isAuthed } = useAuth();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [hasReview, setHasReview] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [existingReview, setExistingReview] = useState<{
    id: number;
    rating: number;
    comment: string;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    if (!isAuthed) return;
    (async () => {
      setStatusLoading(true);
      try {
        const ps = await getJson<{
          purchased: boolean;
          can_review: boolean;
          has_review: boolean;
          review: { id: number; rating: number; comment: string } | null;
        }>(`/api/products/${slug}/reviews/purchase-status`);
        if (!mounted) return;
        setCanReview(!!ps.can_review);
        setHasReview(!!ps.has_review);
        setExistingReview(ps.review);
        if (ps.review) {
          setRating(ps.review.rating);
          setComment(ps.review.comment || "");
        }
      } catch {
        // ignore
      } finally {
        if (mounted) setStatusLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [slug, isAuthed]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthed || !canReview || !canReviewByStatus) return;
    setPosting(true);
    setError(null);
    setSuccess(false);
    try {
      await postJson(`/api/products/${slug}/reviews`, {
        rating,
        comment: comment?.trim() || null,
      });
      setSuccess(true);
      setComment("");
      setRating(5);
      setHasReview(true);
      // auto close after short delay
      setTimeout(() => setOpen(false), 1200);
    } catch (err: any) {
      let msg = err?.message || "Gagal menyimpan review";
      try {
        const parsed = JSON.parse(msg);
        if (parsed?.message) msg = parsed.message;
      } catch {}
      setError(msg);
    } finally {
      setPosting(false);
    }
  };

  return (
    <>
      <button
        onClick={() => {
          if (!isAuthed || !canReview || !canReviewByStatus) return;
          if (existingReview) {
            setRating(existingReview.rating);
            setComment(existingReview.comment || "");
          }
          setOpen(true);
        }}
        disabled={!isAuthed || !canReview || !canReviewByStatus}
        title={
          !isAuthed
            ? "Login required"
            : !canReviewByStatus
            ? "Review only after order delivered"
            : !canReview
            ? "Review only after backend eligibility"
            : existingReview
            ? `Edit review for ${productName}`
            : `Review ${productName}`
        }
        className="text-[10px] px-2 py-1 border border-gray-300 rounded hover:border-black disabled:opacity-40"
      >
        {existingReview ? "Edit Review" : "Review"}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-black/40 flex items-center justify-center p-4"
            aria-modal="true"
            role="dialog"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
              className="w-full max-w-sm bg-white rounded-md shadow-xl border border-gray-200 p-5"
            >
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold">
                  {existingReview ? "Edit Review" : `Review ${productName}`}
                </h4>
                <button
                  onClick={() => setOpen(false)}
                  className="w-7 h-7 rounded-full flex items-center justify-center bg-gray-100 text-gray-600"
                  aria-label="Close review"
                >
                  ✕
                </button>
              </div>
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Rating
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <button
                        type="button"
                        key={i}
                        onClick={() => setRating(i)}
                        aria-label={`Set rating ${i}`}
                        className="p-0.5"
                      >
                        <Star
                          size={18}
                          className={
                            i <= rating ? "text-yellow-500" : "text-gray-300"
                          }
                          strokeWidth={1.8}
                          fill={i <= rating ? "currentColor" : "none"}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Comment (optional)
                  </label>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={3}
                    className="w-full border border-gray-300 rounded-sm p-2 text-xs focus:outline-none focus:ring-1 focus:ring-black"
                    placeholder="Tulis pengalamanmu…"
                  />
                </div>
                {error && (
                  <div className="text-[10px] text-red-600">{error}</div>
                )}
                {success && (
                  <div className="text-[10px] text-green-600">
                    Review tersimpan!
                  </div>
                )}
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="px-3 py-1.5 text-[11px] border border-gray-300 hover:border-black"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={posting}
                    className="px-4 py-1.5 text-[11px] bg-black text-white rounded disabled:opacity-50"
                  >
                    {posting ? "Menyimpan…" : "Kirim"}
                  </button>
                </div>
              </form>
              <p className="mt-3 text-[10px] text-gray-500">
                {!canReviewByStatus
                  ? "Review tersedia setelah pesanan dikonfirmasi diterima (Delivered)."
                  : canReview
                  ? "Satu user hanya satu review per produk. Kamu bisa edit review yang sudah ada."
                  : "Menunggu eligibility dari sistem."}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* ---- OrderStatusBadge Component ---- */
function OrderStatusBadge({
  status,
  payment_status,
  small = false,
}: {
  status?: string;
  payment_status?: string;
  small?: boolean;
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
    // If paid but status not yet in_delivery (e.g. processing)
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
      className={`text-${
        small ? "[11px]" : "xs"
      } px-2 py-0.5 rounded-full border ${style}`}
      title={label}
    >
      {label}
    </span>
  );
}

/* ---- CompleteOrderButton ---- */
function CompleteOrderButton({
  orderId,
  onCompleted,
}: {
  orderId: number;
  onCompleted: () => void | Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  async function run() {
    if (busy) return;
    setBusy(true);
    try {
      await postJson(`/api/orders/${orderId}/complete`, {});
      await onCompleted();
    } catch (e) {
      // ignore (could surface toast)
    } finally {
      setBusy(false);
    }
  }
  return (
    <button
      onClick={run}
      disabled={busy}
      className="px-4 py-2 text-xs bg-black text-white rounded hover:bg-gray-800 disabled:opacity-50"
    >
      {busy ? "COMPLETING…" : "COMPLETE ORDER"}
    </button>
  );
}
