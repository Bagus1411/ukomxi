"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/app/components/navbar";
import Footer from "@/app/components/footer";
import { postJson, getJson } from "@/app/lib/api";
import { useSearchParams } from "next/navigation";
import { useAuth, requireAuthRedirect } from "@/app/lib/useAuth";
// Removed unused routes import; navigate using direct paths

type CartResp = {
  items: {
    id: number;
    product: {
      name: string;
      brand?: string;
      slug: string;
      image?: string | null;
    };
    quantity: number;
    unit_price: number;
  }[];
  summary: {
    subtotal: number;
    shipping: number;
    tax: number;
    discount: number;
    total: number;
  };
};

type Address = {
  id: number;
  label?: string | null;
  name?: string | null;
  phone?: string | null;
  line1?: string | null;
  line2?: string | null;
  city: string;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
  is_default?: boolean;
};

export default function ShipmentPage() {
  const router = useRouter();
  const { isAuthed, ready } = useAuth();
  // Redirect guests to login (after hook ready to avoid hydration mismatch)
  useEffect(() => {
    if (ready && !isAuthed) {
      router.replace(
        requireAuthRedirect("/payment/shipment") || "/authentication/login"
      );
    }
  }, [ready, isAuthed, router]);
  const params = useSearchParams();
  const isBuyNow = params.get("source") === "buynow";
  const productIdParam = params.get("product_id");
  const sizeIdParam = params.get("size_id");
  const variantIdParam = params.get("variant_id");
  const qtyParam = params.get("qty") || "1";
  // For buy-now single item summary we fetch product directly instead of cart
  const [cart, setCart] = useState<CartResp | null>(null);
  const [singleProduct, setSingleProduct] = useState<any | null>(null);
  const [cartLoading, setCartLoading] = useState(true);
  useEffect(() => {
    let mounted = true;
    // Preload Midtrans Snap script early so pay() is ready when checkout returns token
    if (!document.getElementById("midtrans-snap")) {
      const s = document.createElement("script");
      s.id = "midtrans-snap";
      s.src = "https://app.sandbox.midtrans.com/snap/snap.js";
      s.setAttribute(
        "data-client-key",
        process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || ""
      );
      document.body.appendChild(s);
    }
    const loadContext = async () => {
      try {
        if (isBuyNow && productIdParam) {
          const prod = await getJson<any>(
            `/api/products/${params.get("slug")}`
          );
          if (!mounted) return;
          setSingleProduct(prod);
        } else {
          const res = await getJson<CartResp>("/api/cart");
          if (!mounted) return;
          setCart(res);
        }
      } finally {
        if (mounted) setCartLoading(false);
      }
    };
    loadContext();
    // Refresh cart when auth or cart changes
    const onCartChanged = () => {
      if (!isBuyNow) {
        setCartLoading(true);
        (async () => {
          try {
            const res = await getJson<CartResp>("/api/cart");
            if (!mounted) return;
            setCart(res);
          } finally {
            if (mounted) setCartLoading(false);
          }
        })();
      }
    };
    window.addEventListener("cart:changed", onCartChanged as any);
    return () => {
      mounted = false;
      window.removeEventListener("cart:changed", onCartChanged as any);
    };
  }, [isAuthed]);

  // Addresses for selection
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addrLoading, setAddrLoading] = useState(true);
  const [addrError, setAddrError] = useState<string | null>(null);
  const [selectedAddrId, setSelectedAddrId] = useState<number | null>(null);
  // dynamic shipping options
  // Shipping options fetched from backend (fallback to empty until loaded)
  const [shippingOptions, setShippingOptions] = useState<
    {
      code: string;
      name: string;
      cost: number;
      eta_min: number;
      eta_max: number;
    }[]
  >([]);
  const [shippingLoading, setShippingLoading] = useState(true);
  const [shippingError, setShippingError] = useState<string | null>(null);
  const [shippingMethod, setShippingMethod] = useState("standard");
  // Midtrans fee preview (configurable defaults)
  const FEE_PERCENT = Number(
    process.env.NEXT_PUBLIC_MIDTRANS_FEE_PERCENT || 2.5
  );
  const FEE_FLAT = Number(process.env.NEXT_PUBLIC_MIDTRANS_FEE_FLAT || 4000);
  const calcFee = (base: number) => {
    const percent = Math.round((base * FEE_PERCENT) / 100);
    return Math.max(percent, FEE_FLAT);
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        // Include Buy Now context so backend computes shipping cost based on single item subtotal+tax
        const url =
          isBuyNow && productIdParam
            ? `/api/shipping/options?product_id=${productIdParam}&qty=${
                qtyParam || 1
              }${variantIdParam ? `&variant_id=${variantIdParam}` : ""}`
            : "/api/shipping/options";
        const res = await getJson<{
          options: {
            code: string;
            name: string;
            cost: number;
            eta_min: number;
            eta_max: number;
          }[];
        }>(url);
        if (!mounted) return;
        setShippingOptions(res.options || []);
        // set default selection to standard if available, else first option
        const hasStandard = res.options?.find((o) => o.code === "standard");
        if (hasStandard) setShippingMethod("standard");
        else if (res.options && res.options.length > 0) {
          setShippingMethod(res.options[0].code);
        }
      } catch (e: any) {
        if (!mounted) return;
        setShippingError(e?.message || "Failed to load shipping options");
      } finally {
        if (mounted) setShippingLoading(false);
      }
    })();
    const onCartChanged = () => {
      // Re-fetch options when cart content changes (prices depend on subtotal/tax)
      setShippingLoading(true);
      (async () => {
        try {
          const url =
            isBuyNow && productIdParam
              ? `/api/shipping/options?product_id=${productIdParam}&qty=${
                  qtyParam || 1
                }${variantIdParam ? `&variant_id=${variantIdParam}` : ""}`
              : "/api/shipping/options";
          const res = await getJson<{ options: any[] }>(url);
          if (!mounted) return;
          setShippingOptions(res.options || []);
        } catch (e: any) {
          if (!mounted) return;
          setShippingError(e?.message || "Failed to load shipping options");
        } finally {
          if (mounted) setShippingLoading(false);
        }
      })();
    };
    window.addEventListener("cart:changed", onCartChanged as any);
    return () => {
      mounted = false;
      window.removeEventListener("cart:changed", onCartChanged as any);
    };
  }, []);

  // Load addresses for authed user
  useEffect(() => {
    let mounted = true;
    if (!isAuthed) {
      setAddrLoading(false);
      return;
    }
    (async () => {
      try {
        const list = await getJson<Address[]>("/api/addresses");
        if (!mounted) return;
        setAddresses(list);
        const def = list.find((a) => a.is_default) || list[0] || null;
        setSelectedAddrId(def ? def.id : null);
      } catch (e: any) {
        if (!mounted) return;
        setAddrError(e?.message || "Failed to load addresses");
      } finally {
        if (mounted) setAddrLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [isAuthed]);

  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  function showToast(msg: string) {
    setToastMsg(msg);
    setToastOpen(true);
    setTimeout(() => setToastOpen(false), 3600);
  }

  async function handleContinue() {
    const selected = addresses.find((a) => a.id === selectedAddrId) || null;
    if (!selected) return;
    try {
      // Create order: cart checkout or direct single-product checkout
      const selectedOpt = shippingOptions.find(
        (o) => o.code === shippingMethod
      );
      const shipping_cost = selectedOpt ? selectedOpt.cost : 0;
      let created: any;
      if (isBuyNow && productIdParam) {
        created = await postJson(`/api/checkout/direct`, {
          product_id: Number(productIdParam),
          variant_id: null,
          size_id: sizeIdParam ? Number(sizeIdParam) : null,
          quantity: Number(qtyParam) || 1,
          shipping_address_id: selected.id,
          shipping_method_code: shippingMethod,
        });
      } else {
        created = await postJson<{
          order_id: number;
          status: string;
          total: number;
          payment?: {
            provider?: string;
            snap_token?: string;
            redirect_url?: string;
          };
        }>(`/api/checkout`, {
          shipping_address_id: selected.id,
          shipping: {
            name: selected.name || selected.label || "Receiver",
            phone: selected.phone,
            line1: selected.line1 || "",
            line2: selected.line2 || "",
            city: selected.city,
            state: selected.state || "",
            postal_code: selected.postal_code || "",
            country: selected.country || "ID",
          },
          shipping_cost,
          shipping_method_code: shippingMethod,
        });
      }
      // Notify other components to refresh cart state immediately
      try {
        const evt = new CustomEvent("cart:changed", {
          detail: { cleared: true },
        });
        window.dispatchEvent(evt);
      } catch {}
      // Handle payment error surfaced by backend (cart preserved for retry)
      if (created.payment_error) {
        if (created.payment_error === "missing_token") {
          showToast(
            "Gagal mendapatkan token pembayaran. Silakan coba lagi sebentar lagi."
          );
        } else if (created.payment_error === "midtrans_failed") {
          showToast("Midtrans gagal. Silakan coba lagi atau periksa koneksi.");
        } else {
          showToast("Terjadi kesalahan pembayaran. Coba ulang.");
        }
        return; // don't dispatch cart cleared event; user can retry
      }

      if (
        created.payment?.provider === "midtrans" &&
        created.payment?.snap_token
      ) {
        const token = created.payment.snap_token;
        // Helper to persist payment status to backend
        const updateStatus = async (status: "pending" | "paid") => {
          try {
            await postJson(`/api/orders/${created.order_id}/payment-status`, {
              status,
            });
          } catch (e) {
            // best effort only
          }
        };
        const openSnap = () => {
          const w: any = window as any;
          if (w.snap && typeof w.snap.pay === "function") {
            w.snap.pay(token, {
              onSuccess: async () => {
                await updateStatus("paid");
                router.replace(`/payment/success?order_id=${created.order_id}`);
              },
              onPending: async () => {
                await updateStatus("pending");
                router.replace(
                  `/payment/success?order_id=${created.order_id}&pending=1`
                );
              },
              onError: async () => {
                await updateStatus("pending");
                router.replace(
                  `/payment/success?order_id=${created.order_id}&error=1`
                );
              },
              onClose: async () => {
                await updateStatus("pending");
              },
            });
          } else {
            console.warn("Midtrans Snap not loaded");
          }
        };
        if (!document.getElementById("midtrans-snap")) {
          const s = document.createElement("script");
          s.id = "midtrans-snap";
          s.src = "https://app.sandbox.midtrans.com/snap/snap.js";
          s.setAttribute(
            "data-client-key",
            process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || ""
          );
          s.onload = openSnap;
          document.body.appendChild(s);
        } else {
          openSnap();
        }
        // Dispatch cart changed only after successful token retrieval (server cleared cart)
        try {
          const evt = new CustomEvent("cart:changed", {
            detail: { cleared: true },
          });
          window.dispatchEvent(evt);
        } catch {}
        return;
      } else {
        // Non-midtrans or missing token without explicit error: treat as normal order creation
        try {
          const evt = new CustomEvent("cart:changed", {
            detail: { cleared: true },
          });
          window.dispatchEvent(evt);
        } catch {}
        console.warn(
          "No Midtrans token returned from checkout",
          created?.payment
        );
        showToast("Pesanan dibuat tanpa gateway. Lihat detail di Orders.");
        router.replace(`/userpage/orders/${created.order_id}`);
      }
    } catch (e: any) {
      const errData = e?.data || {}; // HttpError structure
      if (errData?.error === "out_of_stock") {
        const baseMsg = errData?.message || "Stok tidak cukup";
        const detail = [] as string[];
        if (errData?.type === "size" && errData?.size_id)
          detail.push(`Size ID ${errData.size_id}`);
        if (errData?.type === "variant" && errData?.variant_id)
          detail.push(`Varian ID ${errData.variant_id}`);
        if (errData?.requested) detail.push(`Diminta: ${errData.requested}`);
        showToast(
          `${baseMsg}${detail.length ? " (" + detail.join(", ") + ")" : ""}`
        );
      } else if (typeof e?.message === "string") {
        showToast(e.message);
      } else {
        showToast("Checkout gagal. Cek stok produk.");
      }
    } finally {
      // Optional fallback removed to avoid redirecting during retry scenarios
    }
  }

  function handleContinueShopping() {
    // langsung kembali ke katalog
    router.push("/transaction/catalog");
  }

  return (
    <main className="min-h-screen flex flex-col bg-gray-50 text-gray-900 font-sans">
      <Navbar />

      {/* grow content; ensure footer sticks to bottom even while loading; widen container and reduce vertical stacking */}
      <section className="flex-1 max-w-[1320px] mx-auto px-6 lg:px-10 pt-20 pb-20">
        {/* Steps header */}
        <div className="mb-8 grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
          <div className="lg:col-span-3 space-y-6">
            <div className="bg-white p-6 shadow-sm border-[0.5px] border-gray-200 rounded-none">
              <div className="flex items-center justify-between mb-4">
                <h1 className="text-xl font-semibold">SHIPPING</h1>
              </div>

              <div className="space-y-6">
                <div className="flex gap-6 items-center text-sm text-gray-600">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-none bg-black text-white flex items-center justify-center text-xs">
                      1
                    </div>
                    <div className="font-semibold">Your details</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-none bg-white border-[0.5px] border-gray-300 text-gray-600 flex items-center justify-center text-xs">
                      2
                    </div>
                    <div>Shipping</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-none bg-white border-[0.5px] border-gray-300 text-gray-600 flex items-center justify-center text-xs">
                      3
                    </div>
                    <div>Payment</div>
                  </div>
                </div>

                {/* Split address and shipping into two columns on large screens */}
                <div className="mt-2 grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Shipping address selection */}
                  <div>
                    <h2 className="text-sm font-semibold uppercase text-gray-700 mb-4">
                      Select Shipping Address
                    </h2>
                    {addrLoading ? (
                      <div className="text-xs text-gray-500">
                        Loading addresses…
                      </div>
                    ) : addrError ? (
                      <div className="text-xs text-red-600">{addrError}</div>
                    ) : addresses.length === 0 ? (
                      <div className="text-xs text-gray-600">
                        You don't have any address yet. Please add one in your
                        profile.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {addresses.map((a) => (
                          <label key={a.id} className="flex items-start gap-3">
                            <input
                              type="radio"
                              name="address"
                              checked={selectedAddrId === a.id}
                              onChange={() => setSelectedAddrId(a.id)}
                            />
                            <div>
                              <div className="font-medium">
                                {a.label || a.name || "Address"}
                              </div>
                              <div className="text-xs text-gray-600">
                                {[
                                  a.line1,
                                  a.line2,
                                  a.city,
                                  a.postal_code,
                                  a.country,
                                ]
                                  .filter(Boolean)
                                  .join(", ")}
                              </div>
                              {a.phone && (
                                <div className="text-xs text-gray-500">
                                  📞 {a.phone}
                                </div>
                              )}
                            </div>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Shipping options and actions */}
                  <div>
                    <h2 className="text-sm font-semibold uppercase text-gray-700 mb-4">
                      Shipping Method
                    </h2>
                    <div className="mt-1 space-y-3">
                      {shippingLoading && (
                        <div className="text-xs text-gray-500">
                          Loading shipping options…
                        </div>
                      )}
                      {shippingError && (
                        <div className="text-xs text-red-600">
                          {shippingError}
                        </div>
                      )}
                      {!shippingLoading &&
                        !shippingError &&
                        shippingOptions.length === 0 && (
                          <div className="text-xs text-gray-500">
                            No shipping options available.
                          </div>
                        )}
                      {!shippingLoading &&
                        !shippingError &&
                        shippingOptions.map((opt) => (
                          <label
                            key={opt.code}
                            className="flex items-start gap-3"
                          >
                            <input
                              type="radio"
                              name="shipping"
                              checked={shippingMethod === opt.code}
                              onChange={() => setShippingMethod(opt.code)}
                              className="w-4 h-4 mt-1"
                            />
                            <div>
                              <div className="font-medium">
                                {opt.name} —{" "}
                                {opt.cost > 0
                                  ? `Rp ${opt.cost.toLocaleString("id-ID")}`
                                  : "FREE"}
                              </div>
                              <div className="text-gray-500 text-xs">
                                ETA {opt.eta_min}-{opt.eta_max} hari kerja
                              </div>
                            </div>
                          </label>
                        ))}
                    </div>

                    <div className="mt-6 flex gap-3">
                      <button
                        onClick={handleContinueShopping}
                        className="flex-1 border border-gray-300 bg-white text-gray-900 py-3 font-semibold rounded-none hover:opacity-95"
                      >
                        CONTINUE SHOPPING
                      </button>
                      <button
                        onClick={handleContinue}
                        className="flex-1 bg-black text-white py-3 font-semibold rounded-none hover:opacity-95"
                      >
                        CONTINUE TO PAYMENT
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Order summary (cart or single item) */}
          <aside className="bg-white p-6 shadow-sm border-[0.5px] border-gray-200 rounded-none lg:self-start">
            <h3 className="text-sm font-semibold mb-4">
              {isBuyNow
                ? "BUY NOW ITEM"
                : `YOUR ORDER (${cart?.items?.length || 0})`}
            </h3>
            {cartLoading ? (
              <div className="text-xs text-gray-500">Loading…</div>
            ) : isBuyNow ? (
              !singleProduct ? (
                <div className="text-xs text-gray-500">Product not found.</div>
              ) : (
                <>
                  <div className="text-xs space-y-3 border-b border-gray-200 border-[0.5px] pb-4 mb-4">
                    <div className="flex gap-4 items-start">
                      <div className="w-20 h-20 bg-gray-100 rounded-none overflow-hidden flex items-center justify-center">
                        <Image
                          src={
                            singleProduct.images?.[0]?.filename
                              ? `/images/${singleProduct.images[0].filename}`
                              : "/images/pfs.jpg"
                          }
                          alt={singleProduct.name}
                          width={80}
                          height={80}
                          className="object-contain"
                        />
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold">
                          {singleProduct.name}
                        </div>
                        <div className="text-gray-500">
                          Quantity: {qtyParam}
                        </div>
                        <div className="mt-2 font-medium">
                          Rp {singleProduct.price?.toLocaleString("id-ID")}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="text-sm space-y-2">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>
                        Rp{" "}
                        {(
                          (singleProduct.price || 0) * (Number(qtyParam) || 1)
                        ).toLocaleString("id-ID")}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Shipping</span>
                      <span>
                        {shippingLoading
                          ? "…"
                          : (() => {
                              const o = shippingOptions.find(
                                (x) => x.code === shippingMethod
                              );
                              if (!o) return "—"; // no option yet
                              return o.cost > 0
                                ? `Rp ${o.cost.toLocaleString("id-ID")}`
                                : "FREE";
                            })()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tax (11%)</span>
                      <span>
                        Rp{" "}
                        {Math.round(
                          ((singleProduct.price || 0) *
                            (Number(qtyParam) || 1) *
                            11) /
                            100
                        ).toLocaleString("id-ID")}
                      </span>
                    </div>
                    {/* Midtrans fee preview based on subtotal+shipping+tax-discount */}
                    <div className="flex justify-between">
                      <span>Midtrans Fee</span>
                      <span>
                        {(() => {
                          const subtotal =
                            (singleProduct.price || 0) *
                            (Number(qtyParam) || 1);
                          const ship =
                            shippingOptions.find(
                              (o) => o.code === shippingMethod
                            )?.cost || 0;
                          const tax = Math.round((subtotal * 11) / 100);
                          const base = subtotal + ship + tax; // discount assumed 0 in Buy Now
                          const fee = calcFee(base);
                          return `Rp ${fee.toLocaleString("id-ID")}`;
                        })()}
                      </span>
                    </div>
                    <div className="flex justify-between font-semibold pt-2 border-t">
                      <span>Grand Total</span>
                      <span>
                        Rp{" "}
                        {(() => {
                          const subtotal =
                            (singleProduct.price || 0) *
                            (Number(qtyParam) || 1);
                          const ship =
                            shippingOptions.find(
                              (o) => o.code === shippingMethod
                            )?.cost || 0;
                          const tax = Math.round((subtotal * 11) / 100);
                          const base = subtotal + ship + tax;
                          const fee = calcFee(base);
                          return (base + fee).toLocaleString("id-ID");
                        })()}
                      </span>
                    </div>
                  </div>
                </>
              )
            ) : !cart || cart.items.length === 0 ? (
              <div className="text-xs text-gray-500">Your cart is empty.</div>
            ) : (
              <>
                <div className="text-xs space-y-3 border-b border-gray-200 border-[0.5px] pb-4 mb-4">
                  {cart.items.map((it) => (
                    <div key={it.id} className="flex gap-4 items-start">
                      <div className="w-20 h-20 bg-gray-100 rounded-none overflow-hidden flex items-center justify-center">
                        <Image
                          src={
                            it.product.image
                              ? `/images/${it.product.image}`
                              : "/images/pfs.jpg"
                          }
                          alt={it.product.name}
                          width={80}
                          height={80}
                          className="object-contain"
                        />
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold">{it.product.name}</div>
                        <div className="text-gray-500">
                          Quantity: {it.quantity}
                        </div>
                        <div className="mt-2 font-medium">
                          Rp {it.unit_price.toLocaleString("id-ID")}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="text-sm space-y-2">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>
                      Rp {cart.summary.subtotal.toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>
                      {shippingLoading
                        ? "…"
                        : (() => {
                            const o = shippingOptions.find(
                              (x) => x.code === shippingMethod
                            );
                            if (!o) return "—";
                            return o.cost > 0
                              ? `Rp ${o.cost.toLocaleString("id-ID")}`
                              : "FREE";
                          })()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Discount</span>
                    <span>
                      - Rp {cart.summary.discount.toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tax (11%)</span>
                    <span>Rp {cart.summary.tax.toLocaleString("id-ID")}</span>
                  </div>
                  {/* Midtrans fee preview */}
                  <div className="flex justify-between">
                    <span>Midtrans Fee</span>
                    <span>
                      {(() => {
                        const ship =
                          shippingOptions.find((o) => o.code === shippingMethod)
                            ?.cost || 0;
                        const base =
                          cart.summary.subtotal +
                          ship -
                          cart.summary.discount +
                          cart.summary.tax;
                        const fee = calcFee(base);
                        return `Rp ${fee.toLocaleString("id-ID")}`;
                      })()}
                    </span>
                  </div>
                  <div className="flex justify-between font-semibold pt-2 border-t">
                    <span>Grand Total</span>
                    <span>
                      {(() => {
                        const ship =
                          shippingOptions.find((o) => o.code === shippingMethod)
                            ?.cost || 0;
                        const base =
                          cart.summary.subtotal +
                          ship -
                          cart.summary.discount +
                          cart.summary.tax;
                        const fee = calcFee(base);
                        return `Rp ${(base + fee).toLocaleString("id-ID")}`;
                      })()}
                    </span>
                  </div>
                </div>
              </>
            )}
          </aside>
        </div>
      </section>

      {/* Toast for stock / checkout errors */}
      {toastOpen && (
        <div className="fixed bottom-6 right-6 z-50 bg-black text-white px-5 py-3 rounded shadow-lg text-sm flex items-center gap-3">
          <span
            className="inline-block w-2.5 h-2.5 rounded-full bg-red-500"
            aria-hidden
          />
          <span className="font-medium">{toastMsg}</span>
          <button
            onClick={() => setToastOpen(false)}
            className="ml-2 text-white/70 hover:text-white"
            aria-label="Close notification"
          >
            ✕
          </button>
        </div>
      )}
      <Footer />
    </main>
  );
}
