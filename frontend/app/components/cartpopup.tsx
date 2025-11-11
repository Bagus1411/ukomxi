"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getJson, getToken } from "@/app/lib/api";

type Props = {
  isOpen: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
};

type CartItem = {
  id: number;
  product_id: number;
  variant_id?: number | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  size?: string | null;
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

export default function CartPopup({
  isOpen,
  onMouseEnter,
  onMouseLeave,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [isAuthed, setIsAuthed] = useState(false);

  // Fetch cart when opening; also refresh on global cart event
  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!isOpen) return;
      setLoading(true);
      setError(null);
      try {
        const res = await getJson<CartResponse>("/api/cart");
        if (!mounted) return;
        setCart(res);
      } catch (e: any) {
        if (!mounted) return;
        setError(e?.message || "Failed load cart");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    const onChanged = () => load();
    const authChanged = () => setIsAuthed(!!getToken());
    setIsAuthed(!!getToken());
    window.addEventListener("cart:changed", onChanged as any);
    window.addEventListener("auth:changed", authChanged as any);
    return () => {
      mounted = false;
      window.removeEventListener("cart:changed", onChanged as any);
      window.removeEventListener("auth:changed", authChanged as any);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.18 }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className="absolute left-1/2 -translate-x-1/2 mt-3 w-80 bg-white/80 backdrop-blur-sm text-black shadow-2xl rounded-2xl p-4 z-50 border border-white/30"
    >
      <h3 className="font-semibold mb-3 text-xs tracking-widest text-center text-gray-900">
        CART PREVIEW
      </h3>
      {loading && (
        <div className="text-xs text-gray-500 py-4 text-center">Loading…</div>
      )}
      {!loading && error && (
        <div className="text-xs text-red-600 py-4 text-center">{error}</div>
      )}
      {!loading && !error && cart && (
        <div className="space-y-3">
          {cart.items.slice(0, 3).map((it) => {
            const imgSrc = it.product.image
              ? `/images/${it.product.image}`
              : "/images/pfs.jpg";
            return (
              <Link
                key={it.id}
                href={`/products/${it.product.slug || it.product_id}`}
                className="flex items-center gap-3 group"
              >
                <img
                  src={imgSrc}
                  alt={it.product.name}
                  className="w-12 h-12 rounded-md object-contain border bg-white group-hover:scale-105 transition"
                />
                <div className="flex-1">
                  <div className="text-[11px] font-medium text-gray-900 line-clamp-2 group-hover:text-black">
                    {it.product.name}
                  </div>
                  <div className="text-[10px] text-gray-500">
                    Qty: {it.quantity}
                    {it.size ? ` • Size: ${it.size}` : ""}
                  </div>
                </div>
                <div className="font-semibold text-[11px] whitespace-nowrap">
                  Rp {it.total_price.toLocaleString("id-ID")}
                </div>
              </Link>
            );
          })}
          {cart.items.length === 0 && (
            <div className="text-xs text-gray-500 py-4 text-center">
              Cart kosong.
            </div>
          )}

          <div className="border-t pt-3">
            <div className="flex justify-between items-center text-xs font-semibold text-gray-900">
              <span>Subtotal</span>
              <span>Rp {cart.summary.subtotal.toLocaleString("id-ID")}</span>
            </div>
            <div className="text-[10px] text-gray-500 mt-1">
              Estimasi ongkir dihitung saat checkout
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link
              href="/transaction/cart"
              className="py-2 text-center border rounded-full text-[11px] text-gray-800 hover:bg-gray-50 transition"
            >
              View Cart
            </Link>
            <Link
              href={
                isAuthed
                  ? "/payment/shipment"
                  : "/authentication/login?next=" +
                    encodeURIComponent("/payment/shipment")
              }
              className="py-2 text-center bg-black text-white rounded-full text-[11px] hover:bg-gray-800 transition"
            >
              {isAuthed ? "Checkout" : "Login to Checkout"}
            </Link>
          </div>
        </div>
      )}
    </motion.div>
  );
}
