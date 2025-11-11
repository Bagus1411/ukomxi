"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Star } from "lucide-react";
import Navbar from "@/app/components/navbar";
import Footer from "@/app/components/footer";
import Link from "next/link";
import { getJson, postJson } from "@/app/lib/api";
import { useAuth, requireAuthRedirect } from "@/app/lib/useAuth";
import { useSearchParams, useRouter, useParams } from "next/navigation";

type ApiImage = { filename: string; sort_order: number; is_primary: boolean };
type ApiVariant = {
  id: number;
  name: string;
  sku?: string | null;
  price: number;
  compare_at_price?: number;
  stock?: number;
  low_stock?: boolean;
  images?: ApiImage[];
};
type ApiSize = { id: number; name: string; stock: number; available: boolean };
type ApiProduct = {
  id: number;
  brand?: string | null;
  series?: string | null;
  color?: string | null;
  name: string;
  slug: string;
  description?: string | null;
  price: number;
  sold?: number;
  images: ApiImage[];
  variants: ApiVariant[];
  sizes?: ApiSize[];
  rating?: { avg: number; count: number };
  related?: {
    id: number;
    brand?: string;
    name: string;
    slug: string;
    price: number;
    image?: string | null;
  }[];
};

export default function ProductPage() {
  const router = useRouter();
  const search = useSearchParams();
  // Prefer dynamic route param; fallback to search param (legacy links) then a popular product
  const params = useParams() as { slug?: string };
  const slug = params?.slug || search.get("slug") || "agv-pista-gp-rr-carbon";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [product, setProduct] = useState<ApiProduct | null>(null);
  const [mainIndex, setMainIndex] = useState(0);
  const [descOpen, setDescOpen] = useState(false);
  const [descTitle, setDescTitle] = useState<string>("");
  const [descContent, setDescContent] = useState<React.ReactNode>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [preloaded, setPreloaded] = useState<Record<string, boolean>>({});
  const mountedRef = useRef(true);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [hoveredSize, setHoveredSize] = useState<string | null>(null);
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string>("");
  const [visorItems, setVisorItems] = useState<any[]>([]);
  const [visorError, setVisorError] = useState<string | null>(null);
  const [visorLoading, setVisorLoading] = useState(false);

  // Auth state needed for action handlers; declare before handlers use it
  const { isAuthed } = useAuth();

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    getJson<ApiProduct>(`/api/products/${slug}`)
      .then((data) => {
        if (!mounted) return;
        setProduct(data);
        // Sort product-level images by sort_order
        setMainIndex(0);
      })
      .catch((e) => {
        if (!mounted) return;
        setError(
          typeof e === "string" ? e : e?.message || "Failed to load product"
        );
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [slug]);

  const images = useMemo(() => {
    if (!product) return [] as string[];
    return (product.images || [])
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((i) => `/images/${i.filename}`);
  }, [product]);

  // Preload first few images to avoid black flicker between transitions
  useEffect(() => {
    mountedRef.current = true;
    const toLoad = images.slice(0, 4);
    toLoad.forEach((src) => {
      if (preloaded[src]) return;
      const img = new window.Image();
      img.onload = () => {
        if (!mountedRef.current) return;
        setPreloaded((m) => ({ ...m, [src]: true }));
      };
      img.src = src;
    });
    return () => {
      mountedRef.current = false;
    };
  }, [images]);

  async function onAddToCart() {
    if (!product) return;
    if (!selectedSize && product.sizes && product.sizes.length > 0) return;

    const sizeId =
      product.sizes?.find((s) => s.name === selectedSize)?.id ?? null;
    // choose first variant if variants exist and only one has stock > 0
    const variant = product.variants?.find((v) => (v.stock ?? 0) > 0) ?? null;
    setAdding(true);
    try {
      const payload: any = {
        product_id: product.id,
        variant_id: variant?.id ?? null,
        size_id: sizeId,
        quantity: 1,
      };
      const res = await postJson("/api/cart/items", payload);
      // When backend signals insufficient stock
      if ((res as any)?.message === "Insufficient stock") {
        setToastMsg(`Stok tidak cukup. Tersedia: ${(res as any)?.available}`);
      } else {
        setToastMsg(
          `${product.name} ${
            selectedSize ? `(${selectedSize})` : ""
          } ditambahkan ke cart`
        );
      }
      try {
        window.dispatchEvent(new CustomEvent("cart:changed"));
      } catch {}
      setToastOpen(true);
      setTimeout(() => setToastOpen(false), 3600);
    } catch (err: any) {
      const msg =
        typeof err?.message === "string"
          ? err.message
          : "Gagal menambahkan ke cart";
      setToastMsg(msg);
      setToastOpen(true);
      setTimeout(() => setToastOpen(false), 3600);
    } finally {
      setAdding(false);
    }
  }

  async function onBuyNow() {
    if (!product) return;
    if (!isAuthed) {
      router.push(
        requireAuthRedirect(`/products/${product.slug}`) ||
          "/authentication/login"
      );
      return;
    }
    if (!selectedSize && product.sizes && product.sizes.length > 0) return;
    const sizeId =
      product.sizes?.find((s) => s.name === selectedSize)?.id ?? null;
    const variant = product.variants?.find((v) => (v.stock ?? 0) > 0) ?? null;
    const qp = new URLSearchParams();
    qp.set("source", "buynow");
    qp.set("slug", product.slug);
    qp.set("product_id", String(product.id));
    if (sizeId) qp.set("size_id", String(sizeId));
    if (variant) qp.set("variant_id", String(variant.id));
    qp.set("qty", "1");
    router.push(`/payment/shipment?${qp.toString()}`);
  }

  // Load compatible visor items (accessories) when product changes
  useEffect(() => {
    setVisorError(null);
    setVisorItems([]);
    if (!product) return;
    setVisorLoading(true);
    getJson<{ items: any[] }>(`/api/catalog?type=visor&per_page=8`)
      .then((data) => setVisorItems(data.items || []))
      .catch((e) => setVisorError(e?.message || "Failed load visor"))
      .finally(() => setVisorLoading(false));
  }, [product]);

  const sizesDetailed: ApiSize[] | null = product?.sizes || null;
  const sizeButtons = useMemo(() => {
    if (!sizesDetailed || sizesDetailed.length === 0)
      return ["XS", "S", "M", "L", "XL", "XXL"].map(
        (name) =>
          ({
            id: name,
            name,
            stock: 1,
            available: true,
          } as any)
      );
    return sizesDetailed;
  }, [sizesDetailed]);

  return (
    <main className="bg-white text-gray-900 min-h-screen font-sans flex flex-col">
      <Navbar />

      <section className="w-full px-0 pt-14 pb-12 lg:pb-20 flex-1">
        <div className="max-w-[1320px] mx-auto px-5 lg:px-8">
          {/* Back to catalog moved slightly downward */}
          <div className="mt-6 mb-6">
            <Link
              href="/transaction/catalog"
              className="inline-flex items-center text-[11px] tracking-wide text-gray-600 hover:text-black underline"
            >
              ← Back to Catalog
            </Link>
          </div>
          {loading && (
            <div className="py-24 text-center text-gray-500">
              Loading product…
            </div>
          )}
          {error && (
            <div className="py-24 text-center text-red-600">{error}</div>
          )}
          {!loading && !error && product && (
            <div className="grid grid-cols-1 lg:grid-cols-6 gap-8">
              {/* Left column: large image + thumbnails (spans 3 cols on lg) */}
              <div className="lg:col-span-3">
                <div className="w-full bg-white p-4 lg:p-8 rounded-none overflow-visible">
                  {/* larger hero with subtle transition */}
                  <div className="relative w-full h-[660px] lg:h-[820px] flex items-center justify-center lg:justify-center p-2 lg:pl-6 lg:pr-0 overflow-visible">
                    <AnimatePresence mode="popLayout">
                      <motion.div
                        key={images[mainIndex]}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        {imageErrors[images[mainIndex]] ? (
                          <img
                            src={images[mainIndex]}
                            alt={product.name}
                            className="object-contain max-h-full max-w-[110%] transform lg:-translate-x-6"
                            width={1200}
                            height={820}
                            loading="eager"
                          />
                        ) : (
                          <Image
                            src={images[mainIndex]}
                            alt={product.name}
                            width={1200}
                            height={820}
                            className="object-contain max-h-full max-w-[110%] transform lg:-translate-x-6"
                            priority={mainIndex === 0}
                            placeholder="blur"
                            blurDataURL="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0nMTAwJyBoZWlnaHQ9JzgwJyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnPjxyZWN0IHdpZHRoPScxMDAlJyBoZWlnaHQ9JzEwMCUnIGZpbGw9JyNlZWUnLz48L3N2Zz4="
                            unoptimized
                            onError={() =>
                              setImageErrors((m) => ({
                                ...m,
                                [images[mainIndex]]: true,
                              }))
                            }
                          />
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                  {/* 4 image thumbnail grid (match related product card sizing) */}
                  {images.length > 1 && (
                    <div className="mt-10 grid grid-cols-2 gap-4">
                      {images.slice(0, 4).map((src, i) => (
                        <button
                          key={src + i}
                          onClick={() => setMainIndex(i)}
                          aria-label={`Image ${i + 1}`}
                          className={`group border border-gray-200 hover:border-black transition p-3 flex flex-col relative ${
                            mainIndex === i ? "border-black shadow-sm" : ""
                          }`}
                        >
                          <div className="aspect-square w-full mb-2 flex items-center justify-center bg-white overflow-hidden">
                            <Image
                              src={src}
                              alt={`${product.name} view ${i + 1}`}
                              width={400}
                              height={400}
                              className="object-contain group-hover:scale-105 transition duration-300"
                            />
                          </div>
                          {mainIndex === i && (
                            <span className="absolute top-2 left-2 bg-black text-white text-[10px] px-2 py-0.5 rounded-full tracking-wide">
                              ACTIVE
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Thumbnails disembunyikan untuk menyamai referensi (hanya hero utama). */}
              </div>

              {/* Right column: sticky info panel (wider) */}
              <aside className="lg:col-span-3">
                <div className="sticky top-16">
                  <div className="bg-white border border-gray-200 p-6 lg:p-8 rounded-md w-full shadow-sm">
                    <div className="text-[11px] text-gray-500 tracking-wide">
                      HOME / FULL-FACE / {product.series || product.brand}
                    </div>
                    <div className="flex items-start justify-between mt-3">
                      <h1 className="text-3xl font-bold leading-tight max-w-full uppercase tracking-tight">
                        {product.name}
                      </h1>
                      <button
                        className="text-gray-400 ml-3 text-lg"
                        aria-label="bookmark"
                      >
                        🔖
                      </button>
                    </div>
                    <div className="flex items-center gap-4 mt-3">
                      <div className="text-2xl font-semibold tracking-tight flex items-baseline gap-3">
                        <span>Rp {product.price.toLocaleString("id-ID")}</span>
                        {product.variants?.some(
                          (v) => (v.compare_at_price ?? 0) > v.price
                        ) && (
                          <span className="text-sm line-through text-gray-400">
                            Rp{" "}
                            {product.variants
                              .filter(
                                (v) => (v.compare_at_price ?? 0) > v.price
                              )
                              .sort(
                                (a, b) =>
                                  (b.compare_at_price ?? 0) -
                                  (a.compare_at_price ?? 0)
                              )[0]
                              .compare_at_price?.toLocaleString("id-ID")}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <StarRating
                          value={Math.round(product.rating?.avg ?? 0)}
                          size={16}
                        />
                        <span className="text-xs text-gray-700 font-medium">
                          {(product.rating?.avg ?? 0).toFixed(1)}
                        </span>
                        <span className="text-gray-300">•</span>
                        <span className="text-xs text-gray-700 font-medium">
                          Terjual{" "}
                          {Number(product.sold ?? 0).toLocaleString("id-ID")}
                        </span>
                        <button
                          onClick={() => {
                            setDescTitle("Reviews");
                            setDescContent(
                              <ReviewsPanel slug={product.slug} />
                            );
                            setDescOpen(true);
                          }}
                          className="text-[11px] text-gray-600 underline"
                        >
                          Review
                        </button>
                      </div>
                    </div>
                    {/* deskripsi singkat + tombol Read More */}
                    <div className="text-[13px] leading-relaxed text-gray-700 mt-3">
                      <span>{product.description?.slice(0, 110) || ""}</span>
                      {product.description &&
                        product.description.length > 110 && (
                          <button
                            onClick={() => {
                              setDescTitle("Product Description");
                              setDescContent(
                                <div className="text-sm text-gray-700">
                                  {product.description}
                                </div>
                              );
                              setDescOpen(true);
                            }}
                            className="ml-2 underline text-gray-600 text-[11px]"
                          >
                            Read More
                          </button>
                        )}
                    </div>

                    <div className="mt-5">
                      <div className="text-sm font-medium mb-4 flex items-center gap-3">
                        <span className="tracking-wide uppercase text-[11px] font-semibold">
                          Select Size
                        </span>
                        <button
                          onClick={() => setShowSizeGuide(true)}
                          className="text-[11px] text-gray-500 underline hover:text-black"
                        >
                          Size Guide
                        </button>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        {sizeButtons.map((s) => {
                          const isSelected = selectedSize === s.name;
                          const disabled = !s.available;
                          const isHover = hoveredSize === s.name;
                          return (
                            <button
                              key={s.id ?? s.name}
                              onMouseEnter={() => setHoveredSize(s.name)}
                              onMouseLeave={() => setHoveredSize(null)}
                              onClick={() =>
                                !disabled && setSelectedSize(s.name)
                              }
                              disabled={disabled}
                              aria-disabled={disabled}
                              aria-label={`${s.name} ${
                                disabled ? "(Out of Stock)" : "(In Stock)"
                              }`}
                              className={`relative w-12 h-14 border text-xs font-medium flex flex-col items-center justify-between py-1 transition-all duration-150 tracking-wide uppercase select-none ${
                                disabled
                                  ? "border-gray-200 text-gray-300 cursor-not-allowed opacity-40"
                                  : isSelected
                                  ? "border-black bg-black/5 shadow-sm"
                                  : isHover
                                  ? "border-gray-400"
                                  : "border-gray-300"
                              }`}
                            >
                              <span className="mt-0.5">{s.name}</span>
                              {/* divider line and stock count */}
                              <span className="w-10 border-t border-gray-200" />
                              <span className="text-[9px] leading-none mb-0.5 text-gray-600">
                                {typeof s.stock === "number" ? s.stock : "-"}
                              </span>
                              {disabled && (
                                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-red-600">
                                  OUT
                                </span>
                              )}
                              {!disabled &&
                                typeof s.stock === "number" &&
                                s.stock <= 2 && (
                                  <span className="absolute -bottom-1 left-1 right-1 text-[9px] text-red-600 font-semibold">
                                    LOW
                                  </span>
                                )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-4 space-y-2">
                        <button
                          onClick={() => {
                            if (!isAuthed) {
                              router.push(
                                requireAuthRedirect(window.location.pathname) ||
                                  "/authentication/login"
                              );
                              return;
                            }
                            onAddToCart();
                          }}
                          disabled={
                            !isAuthed ||
                            adding ||
                            (!!product.sizes?.length && !selectedSize)
                          }
                          className="w-full border border-gray-400 py-4 text-[11px] tracking-widest font-semibold disabled:bg-white disabled:text-gray-500 disabled:cursor-not-allowed hover:border-black hover:shadow-sm transition"
                        >
                          {!isAuthed
                            ? "LOGIN REQUIRED"
                            : adding
                            ? "ADDING…"
                            : selectedSize || !product.sizes?.length
                            ? "ADD TO CART"
                            : "SELECT SIZE"}
                        </button>
                        <button
                          onClick={onBuyNow}
                          disabled={
                            !isAuthed ||
                            (!!product.sizes?.length && !selectedSize)
                          }
                          className="w-full py-3 text-[11px] tracking-widest font-semibold text-center disabled:bg-gray-300 disabled:text-gray-600 bg-red-600 text-white hover:bg-red-700 transition"
                        >
                          {!isAuthed ? "LOGIN TO BUY" : "BUY NOW"}
                        </button>
                      </div>
                    </div>
                    {/* Stacked headings open right-side popup like AGV */}
                    <div className="mt-8 border-t pt-4">
                      <div className="flex flex-col divide-y">
                        {[
                          {
                            title: "Product Description",
                            content: (
                              <div className="text-sm text-gray-700 space-y-3">
                                <p>{product.description}</p>
                                <p>
                                  Lightweight carbon fibre shell, aerodynamic
                                  spoiler, and optimized venting. Designed for
                                  track performance and everyday durability.
                                </p>
                              </div>
                            ),
                          },
                          {
                            title: "Material and Care",
                            content: (
                              <div className="text-sm text-gray-700">
                                Carbon fiber shell, premium interior,
                                moisture-wicking lining. Clean with mild soap
                                and microfiber cloth.
                              </div>
                            ),
                          },
                          {
                            title: "Shipping and Returns",
                            content: (
                              <div className="text-sm text-gray-700">
                                Free shipping over $200. Returns accepted within
                                30 days in original condition.
                              </div>
                            ),
                          },
                          {
                            title: "Consumer Care",
                            content: (
                              <div className="text-sm text-gray-700">
                                Questions? Our support team is ready to help
                                with fit, sizing, and accessories.
                              </div>
                            ),
                          },
                          {
                            title: "Warranty",
                            content: (
                              <div className="text-sm text-gray-700">
                                2-year limited warranty against manufacturing
                                defects.
                              </div>
                            ),
                          },
                          {
                            title: "Manuals and safety instructions",
                            content: (
                              <div className="text-sm text-gray-700">
                                Refer to the included manual for proper fitment
                                and safety information.
                              </div>
                            ),
                          },
                        ].map((sec, i) => (
                          <button
                            key={i}
                            onClick={() => {
                              setDescTitle(sec.title);
                              setDescContent(sec.content);
                              setDescOpen(true);
                            }}
                            className="flex items-center justify-between py-3 text-left hover:bg-gray-50"
                          >
                            <span className="text-base">{sec.title}</span>
                            <span className="text-gray-400">▸</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    {/* Related products */}
                    {product.related && product.related.length > 0 && (
                      <div className="mt-10 border-t pt-6">
                        <h3 className="text-sm font-semibold tracking-widest mb-4">
                          RELATED PRODUCTS
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                          {product.related.slice(0, 4).map((r) => (
                            <Link
                              key={r.id}
                              href={`/products/${r.slug}`}
                              className="group border border-gray-200 hover:border-black transition p-3 flex flex-col"
                            >
                              <div className="aspect-square w-full mb-2 flex items-center justify-center bg-white overflow-hidden">
                                <Image
                                  src={`/images/${r.image}`}
                                  alt={r.name}
                                  width={400}
                                  height={400}
                                  className="object-contain group-hover:scale-105 transition duration-300"
                                />
                              </div>
                              <div className="text-[11px] tracking-wide text-gray-600 line-clamp-2 group-hover:text-black">
                                {r.name}
                              </div>
                              <div className="text-xs font-semibold mt-1">
                                Rp {r.price.toLocaleString("id-ID")}
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                    {/* (Moved visor section to full-width bar below) */}
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>
        {/* Full width compatible visors bar */}
        {!loading && !error && visorLoading && (
          <div className="mt-16 text-center text-sm text-gray-500">
            Loading compatible visors…
          </div>
        )}
        {!loading && !error && !visorLoading && visorItems.length > 0 && (
          <div className="mt-16">
            <h3 className="text-sm font-semibold tracking-widest mb-5 border-t pt-6 text-center">
              COMPATIBLE VISORS
            </h3>
            <div className="w-fit mx-auto">
              <div
                className="grid grid-cols-2 md:grid-cols-4 gap-4"
                role="list"
              >
                {visorItems.slice(0, 4).map((v) => (
                  <Link
                    role="listitem"
                    key={v.id}
                    href={`/products/${v.slug}`}
                    className="group min-w-[180px] w-[180px] border border-gray-200 hover:border-black transition p-3 flex flex-col bg-white"
                  >
                    <div className="aspect-square w-full mb-2 flex items-center justify-center overflow-hidden">
                      <Image
                        src={`/images/${v.image}`}
                        alt={v.name}
                        width={300}
                        height={300}
                        className="object-contain group-hover:scale-105 transition duration-300"
                      />
                    </div>
                    <div className="text-[11px] tracking-wide text-gray-600 line-clamp-2 group-hover:text-black">
                      {v.name}
                    </div>
                    <div className="text-xs font-semibold mt-1">
                      Rp {v.price.toLocaleString("id-ID")}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
        {!loading && !error && visorError && (
          <div className="mt-16 text-center text-xs text-red-500">
            {visorError}
          </div>
        )}
      </section>

      {/* Toast popup for cart actions */}
      <AnimatePresence>
        {toastOpen && (
          <motion.div
            key="cart-toast"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
            className="fixed bottom-6 right-6 z-50 bg-black text-white px-5 py-4 rounded-md shadow-xl text-xs tracking-wide flex items-center gap-3"
            role="status"
            aria-live="polite"
          >
            <span>🛒</span>
            <span>{toastMsg}</span>
            <button
              onClick={() => setToastOpen(false)}
              className="ml-2 text-gray-300 hover:text-white"
              aria-label="Close notification"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />

      {/* Right-side description panel */}
      <AnimatePresence>
        {descOpen && (
          <motion.aside
            key="desc-panel"
            initial={{ x: 520, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 520, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed top-0 right-0 h-full w-[520px] z-50 bg-white shadow-2xl border-l border-gray-200 p-6 overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-semibold">{descTitle}</h3>
              <button
                onClick={() => setDescOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-gray-100 text-gray-600"
                aria-label="Close description"
              >
                ✕
              </button>
            </div>
            <div className="mt-4">{descContent}</div>
          </motion.aside>
        )}
        {showSizeGuide && (
          <motion.aside
            key="size-guide"
            initial={{ x: 520, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 520, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed top-0 right-0 h-full w-[660px] z-50 bg-white shadow-2xl border-l border-gray-200 p-8 overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold tracking-wide">SIZE GUIDE</h2>
              <button
                onClick={() => setShowSizeGuide(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-gray-100 text-gray-600"
                aria-label="Close size guide"
              >
                ✕
              </button>
            </div>
            <SizeGuide />
          </motion.aside>
        )}
      </AnimatePresence>
    </main>
  );
}

type ReviewItem = {
  id: number;
  rating: number;
  comment: string;
  user: { name: string; avatar?: string | null };
  created_at?: string;
};

function ReviewsPanel({ slug }: { slug: string }) {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [writeOpen, setWriteOpen] = useState(false);
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>("");
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const { isAuthed } = useAuth();
  const router = useRouter();
  const [statusLoading, setStatusLoading] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [hasReview, setHasReview] = useState(false);
  const [existingReview, setExistingReview] = useState<{
    id: number;
    rating: number;
    comment: string;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    getJson<{ items: ReviewItem[] }>(`/api/products/${slug}/reviews`)
      .then((res) => {
        if (!mounted) return;
        setItems(res.items || []);
      })
      .catch((e) => {
        if (!mounted) return;
        setError(
          typeof e === "string" ? e : e?.message || "Gagal memuat review"
        );
      })
      .finally(() => mounted && setLoading(false));
    // Fetch purchase status (eligibility) if authed
    (async () => {
      if (!isAuthed) return;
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
        // Prefill local rating/comment if already reviewed
        if (ps.review) {
          setRating(ps.review.rating);
          setComment(ps.review.comment || "");
        }
      } catch {
        // silent; keep defaults
      } finally {
        if (mounted) setStatusLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [slug, isAuthed]);

  function Stars({ value }: { value: number }) {
    return <StarRating value={value} size={12} />;
  }

  function formatDate(iso?: string) {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      return d.toLocaleDateString("id-ID", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return "";
    }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    setPostError(null);
    setPosting(true);
    try {
      const res = await postJson<ReviewItem>(`/api/products/${slug}/reviews`, {
        rating,
        comment: comment?.trim() || null,
      });
      // Replace existing review if editing to avoid duplicate keys
      setItems((prev) => {
        const idx = prev.findIndex((r) => r.id === res.id);
        if (idx !== -1) {
          const copy = [...prev];
          copy[idx] = res;
          return copy;
        }
        return [res, ...prev];
      });
      setHasReview(true);
      setExistingReview({
        id: res.id,
        rating: res.rating,
        comment: res.comment || "",
      });
      setWriteOpen(false);
      setComment("");
      setRating(5);
    } catch (err: any) {
      let msg = err?.message || "Gagal menyimpan review";
      try {
        const parsed = JSON.parse(msg);
        if (parsed?.message) msg = parsed.message;
      } catch {}
      setPostError(msg);
    } finally {
      setPosting(false);
    }
  }

  return (
    <div>
      {loading && <div className="text-sm text-gray-500">Memuat review…</div>}
      {error && <div className="text-sm text-red-600">{error}</div>}
      {!loading && !error && (
        <div className="space-y-4">
          {items.length === 0 ? (
            <div className="text-sm text-gray-600">
              Belum ada review untuk produk ini.
            </div>
          ) : (
            <ul className="divide-y border rounded-md">
              {items.map((r) => (
                <li key={r.id} className="p-4 flex gap-3">
                  <div className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                    {r.user?.avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={r.user.avatar}
                        alt={r.user.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] text-gray-600">
                        {r.user?.name?.slice(0, 1) || "U"}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">
                        {r.user?.name || "User"}
                      </span>
                      <span className="text-[11px] text-gray-500">
                        {formatDate(r.created_at)}
                      </span>
                    </div>
                    <div className="mt-1">
                      <Stars value={r.rating} />
                    </div>
                    {r.comment && (
                      <p className="mt-2 text-sm text-gray-800 whitespace-pre-line">
                        {r.comment}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-2">
            {isAuthed && statusLoading && (
              <div className="text-[11px] text-gray-500">
                Memeriksa status pembelian…
              </div>
            )}
            <button
              onClick={() => {
                if (!isAuthed) {
                  router.push(
                    requireAuthRedirect(window.location.pathname) ||
                      "/authentication/login"
                  );
                  return;
                }
                if (!canReview) return; // cannot open if not eligible
                // Prefill edit mode if existing review
                if (existingReview) {
                  setRating(existingReview.rating);
                  setComment(existingReview.comment || "");
                }
                setWriteOpen(true);
              }}
              disabled={!isAuthed || !canReview}
              className="w-full border border-gray-300 hover:border-black transition py-3 text-[12px] font-semibold tracking-wide disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {!isAuthed
                ? "Login to write a review"
                : hasReview
                ? "Edit your review"
                : "Write a review"}
            </button>
            {isAuthed && !canReview && !statusLoading && (
              <p className="mt-2 text-[10px] text-gray-500">
                Review hanya bisa setelah pembayaran berhasil dikonfirmasi.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Write review modal */}
      <AnimatePresence>
        {writeOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/30 flex items-center justify-center p-4"
            aria-modal="true"
            role="dialog"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className="w-full max-w-md bg-white rounded-md shadow-xl border border-gray-200 p-5"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-base font-semibold">
                  {hasReview ? "Edit your review" : "Write a review"}
                </h4>
                <button
                  onClick={() => setWriteOpen(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-gray-100 text-gray-600"
                  aria-label="Close write review"
                >
                  ✕
                </button>
              </div>
              <form onSubmit={submitReview} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Rating
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <button
                        type="button"
                        key={i}
                        onClick={() => setRating(i)}
                        className={`w-7 h-7 rounded-full ${
                          i <= rating ? "bg-black" : "bg-gray-300"
                        }`}
                        aria-label={`Set rating ${i}`}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Comment (optional)
                  </label>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={4}
                    className="w-full border border-gray-300 rounded-sm p-2 text-sm focus:outline-none focus:ring-1 focus:ring-black"
                    placeholder={
                      hasReview
                        ? "Perbarui review kamu…"
                        : "Tulis pengalamanmu dengan produk ini…"
                    }
                  />
                </div>
                {postError && (
                  <div className="text-xs text-red-600">{postError}</div>
                )}
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setWriteOpen(false)}
                    className="px-4 py-2 text-[12px] border border-gray-300 hover:border-black"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={posting}
                    className="px-4 py-2 text-[12px] bg-black text-white hover:bg-gray-900 disabled:opacity-60"
                  >
                    {posting ? "Menyimpan…" : "Kirim Review"}
                  </button>
                </div>
              </form>
              <p className="mt-3 text-[10px] text-gray-500">
                {canReview
                  ? "Satu user hanya satu review. Kamu bisa mengedit review yang sudah ada."
                  : "Hanya setelah order berstatus PAID kamu bisa menulis review."}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StarRating({ value, size = 14 }: { value: number; size?: number }) {
  const v = Math.max(0, Math.min(5, Math.round(value || 0)));
  return (
    <div className="flex items-center gap-0.5" aria-label={`Rating ${v} of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          className={i <= v ? "text-yellow-500" : "text-gray-300"}
          strokeWidth={1.8}
          fill={i <= v ? "currentColor" : "none"}
        />
      ))}
    </div>
  );
}

function SizeGuide() {
  const [useCm, setUseCm] = useState(true);
  type Row = { size: string; head: string };
  type Table = { title: string; cols: string[]; rows: Row[] };
  const tables: Table[] = [
    {
      title: "PISTA GP RR - K7 - K6 S - K3 - K1 S - AX9 (E2206) - X101",
      cols: ["XS", "S", "M", "L", "XL", "XXL"],
      rows: [
        { size: "HEAD CIRCUM.", head: "53-54|55-56|57-58|59-60|61-62|63-64" },
      ],
    },
    {
      title: "K6 - K6 S",
      cols: ["XS", "S", "MS", "ML", "L", "XL", "XXL"],
      rows: [
        {
          size: "HEAD CIRCUM.",
          head: "53-54|55-56|57-58|59-60|60-61|61-62|63-64",
        },
      ],
    },
    {
      title: "AX9 (E2205)",
      cols: ["XXS", "XS", "S", "MS", "ML", "L", "XL"],
      rows: [
        {
          size: "HEAD CIRCUM.",
          head: "51-52|53-54|55-56|57-58|58-59|59-60|61-62",
        },
      ],
    },
    {
      title: "X3000 - X70",
      cols: ["XS", "S", "MS", "ML", "L", "XL", "XXL"],
      rows: [
        { size: "HEAD CIRCUM.", head: "53-54|55|56|57-58|59|60-61|62-63" },
      ],
    },
  ];

  function convertRange(range: string): string {
    if (useCm) return range; // input already cm
    // convert each number to inches (approx) with one decimal
    return range
      .split("-")
      .map((n) => {
        const val = parseFloat(n);
        if (Number.isNaN(val)) return n;
        return (val / 2.54).toFixed(1);
      })
      .join("-");
  }

  function buildCells(head: string, cols: string[]): string[] {
    const parts = head.split("|");
    return parts.map((p) => convertRange(p));
  }

  return (
    <div>
      <div className="mb-4">
        <span className="text-xs font-semibold mr-3">Measurements in:</span>
        <div className="inline-flex items-center gap-2 text-xs">
          <button
            onClick={() => setUseCm(true)}
            className={`px-2 py-1 border ${
              useCm ? "bg-black text-white" : "bg-white"
            }`}
          >
            cm
          </button>
          <button
            onClick={() => setUseCm(false)}
            className={`px-2 py-1 border ${
              !useCm ? "bg-black text-white" : "bg-white"
            }`}
          >
            in
          </button>
        </div>
      </div>
      {tables.map((t, ti) => (
        <div key={ti} className="mb-8">
          <h4 className="text-sm font-bold tracking-wide mb-3">{t.title}</h4>
          <div className="border w-full overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-200">
                  <th className="p-2 text-left">SIZE</th>
                  {t.cols.map((c) => (
                    <th key={c} className="p-2 font-semibold">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.rows.map((r, ri) => {
                  const cells = buildCells(r.head, t.cols);
                  return (
                    <tr key={ri} className="border-t">
                      <td className="p-2 font-semibold">{r.size}</td>
                      {cells.map((c, ci) => (
                        <td key={ci} className="p-2 text-center">
                          {c}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      <div className="mt-10 text-sm">
        <h5 className="font-semibold mb-2 tracking-wide">
          HOW TO TAKE MEASUREMENTS?
        </h5>
        <p className="text-gray-600 leading-relaxed">
          Head circumference is measured by placing a flexible tape above the
          ears and across the forehead at the widest point. Choose the size
          whose range contains your measurement. If between sizes, select the
          snugger fit for racing use or the looser for touring.
        </p>
      </div>
    </div>
  );
}

function Accordion({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b">
      <button
        className="w-full flex items-center justify-between text-base py-3"
        onClick={() => setOpen((o) => !o)}
      >
        <span>{title}</span>
        <span
          className={`text-gray-400 transition-transform ${
            open ? "rotate-90" : ""
          }`}
        >
          ▸
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden pb-3"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
