"use client";

import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "@/app/components/navbar";
import Sidebar from "@/app/components/sidebar";
import Footer from "@/app/components/footer";
import Link from "next/link";
import { getJson, putJson, delJson, getToken } from "@/app/lib/api";
import { useEffect, useState } from "react";

type CartItem = {
  id: number;
  product_id: number;
  variant_id?: number | null;
  size?: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  product: {
    name: string;
    brand: string;
    slug?: string;
    image?: string | null;
  };
};

type CartResponse = {
  session_id?: string;
  items: CartItem[];
  summary: {
    subtotal: number;
    shipping: number;
    tax: number;
    discount: number;
    total: number;
  };
};

export default function CartPage() {
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthed, setIsAuthed] = useState(false);

  async function refreshCart() {
    const res = await getJson<CartResponse>("/api/cart");
    setCart(res);
  }

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await getJson<CartResponse>("/api/cart");
        if (!mounted) return;
        setCart(res);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Determine auth state (simple token presence) + live cart updates
  useEffect(() => {
    function onChanged() {
      getJson<CartResponse>("/api/cart")
        .then(setCart)
        .catch(() => {});
    }
    window.addEventListener("cart:changed", onChanged as any);
    const authChanged = () => setIsAuthed(!!getToken());
    window.addEventListener("auth:changed", authChanged as any);
    setIsAuthed(!!getToken());
    return () => window.removeEventListener("cart:changed", onChanged as any);
  }, []);

  const subtotal = cart?.summary?.subtotal || 0;

  // Toast state for stock messages
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  function showToast(msg: string) {
    setToastMsg(msg);
    setToastOpen(true);
    setTimeout(() => setToastOpen(false), 3600);
  }

  return (
    <main className="bg-black text-white min-h-screen font-sans overflow-x-hidden">
      {/* 🔸 Navbar dan Sidebar */}
      <Navbar />

      {/* 🔹 Konten utama cart */}
      <section className="bg-gray-50 text-black py-36">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Kiri - List Item */}
          <div className="lg:col-span-2 bg-white p-6 shadow-sm rounded-2xl">
            <div className="flex items-center mb-6">
              <Link
                href="/transaction/catalog"
                className="text-sm hover:underline text-gray-700"
              >
                ← Continue Shopping
              </Link>
            </div>

            <h1 className="text-xl font-semibold mb-6">
              YOUR CART ({cart?.items?.length || 0})
            </h1>

            <div className="border border-gray-200 p-4 rounded-xl">
              {loading && (
                <div className="text-sm text-gray-500 p-4">Loading cart…</div>
              )}
              {!loading && cart && cart.items.length === 0 && (
                <div className="text-sm text-gray-500 p-4">
                  Your cart is empty.
                </div>
              )}
              {!loading &&
                cart &&
                cart.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row items-center gap-6 border-b last:border-b-0 py-6"
                  >
                    <Image
                      src={
                        item.product.image
                          ? `/images/${item.product.image}`
                          : "/images/pfs.jpg"
                      }
                      alt={item.product.name}
                      width={150}
                      height={150}
                      className="object-contain bg-white"
                    />
                    <div className="flex-1">
                      <p className="font-semibold text-sm">
                        {item.product.name}
                      </p>
                      <p className="text-sm text-gray-600">
                        {item.size ? `Size: ${item.size}` : ""}
                      </p>

                      <div className="flex items-center gap-3 mt-3 text-sm text-gray-500">
                        <button
                          onClick={async () => {
                            await delJson(`/api/cart/items/${item.id}`);
                            await refreshCart();
                          }}
                          className="hover:underline"
                        >
                          Remove
                        </button>
                        <span>|</span>
                        <button className="hover:underline">
                          Save for later
                        </button>
                      </div>
                    </div>

                    {/* Quantity */}
                    <div className="flex items-center gap-3">
                      <button
                        className="border px-2 py-1 hover:bg-gray-100"
                        onClick={async () => {
                          const newQty = Math.max(0, item.quantity - 1);
                          await putJson(`/api/cart/items/${item.id}`, {
                            quantity: newQty,
                          });
                          await refreshCart();
                        }}
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        className="border px-2 py-1 hover:bg-gray-100"
                        onClick={async () => {
                          try {
                            await putJson(`/api/cart/items/${item.id}`, {
                              quantity: item.quantity + 1,
                            });
                            await refreshCart();
                          } catch (err: any) {
                            const code = err?.data?.error || err?.data?.message;
                            if (code === "stock_exceeded") {
                              const avail = err?.data?.available;
                              const requested = err?.data?.requested;
                              showToast(
                                `Stok terbatas. Maksimal ${avail}. (Diminta ${requested})`
                              );
                            } else if (typeof err?.message === "string") {
                              showToast(err.message);
                            } else {
                              showToast("Gagal menambah kuantitas");
                            }
                          }
                        }}
                      >
                        +
                      </button>
                    </div>

                    {/* Subtotal */}
                    <div className="font-medium">
                      Rp {item.total_price.toLocaleString("id-ID")}
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Kanan - Summary */}
          <div className="bg-white p-6 shadow-sm rounded-2xl h-fit">
            <div className="border-t border-gray-200 pt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>Rp {subtotal.toLocaleString("id-ID")}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>
                  Rp {cart?.summary?.shipping?.toLocaleString("id-ID") || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Tax</span>
                <span>
                  Rp {cart?.summary?.tax?.toLocaleString("id-ID") || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Discount</span>
                <span>
                  - Rp {cart?.summary?.discount?.toLocaleString("id-ID") || 0}
                </span>
              </div>
            </div>

            <div className="mt-4 border-t border-gray-200 pt-4">
              <div className="flex justify-between text-lg font-semibold">
                <span>Estimated Total</span>
                <span>
                  Rp {cart?.summary?.total?.toLocaleString("id-ID") || 0}
                </span>
              </div>
            </div>

            <Link
              href={
                isAuthed
                  ? "/payment/shipment"
                  : "/authentication/login?next=" +
                    encodeURIComponent("/payment/shipment")
              }
              className="block w-full text-center bg-black text-white py-3 mt-6 font-semibold text-sm tracking-wide hover:bg-gray-900 rounded-md"
            >
              {isAuthed ? "CHECKOUT" : "LOGIN TO CHECKOUT"}
            </Link>

            <ul className="mt-6 text-sm text-gray-700 space-y-2">
              <li>🚚 Free shipping for all orders from Rp 3.000.000</li>
              <li>↩️ Free returns up to 30 days</li>
              <li>🔒 Secure Payment</li>
            </ul>

            <div className="mt-6 border-t border-gray-300 pt-4">
              <h3 className="text-sm font-semibold mb-2">NEED HELP?</h3>
              <ul className="space-y-1 text-sm">
                <li>
                  <a
                    href="/pages/contact"
                    className="underline hover:text-black"
                  >
                    Read our FAQ
                  </a>
                </li>
                <li>
                  <a
                    href="/pages/contact"
                    className="underline hover:text-black"
                  >
                    Contact our Customer Care
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Toast popup for cart stock messages */}
      <AnimatePresence>
        {toastOpen && (
          <motion.div
            key="cart-toast"
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 10, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="fixed bottom-6 right-6 z-[70] bg-black text-white px-5 py-3 rounded-lg shadow-xl text-sm md:text-base tracking-wide flex items-center gap-3 ring-1 ring-white/20"
            role="status"
            aria-live="polite"
          >
            <span
              className="inline-block w-2.5 h-2.5 rounded-full bg-yellow-400"
              aria-hidden
            />
            <span className="font-medium">{toastMsg}</span>
            <button
              onClick={() => setToastOpen(false)}
              className="ml-1 text-white/70 hover:text-white"
              aria-label="Close notification"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 🔸 Footer */}
      <Footer />
    </main>
  );
}
