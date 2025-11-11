"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Star } from "lucide-react";
import Navbar from "@/app/components/navbar";
import Footer from "@/app/components/footer";
import Link from "next/link";
import { getJson, postJson, getToken } from "@/app/lib/api";
import { useSearchParams, useRouter } from "next/navigation";

type ApiImage = { filename: string; sort_order: number; is_primary: boolean };
type ApiVariant = {
  id: number;
  name: string;
  sku?: string | null;
  price?: number | null;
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
  images: ApiImage[];
  variants: (ApiVariant & { images?: ApiImage[] })[];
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
  const slug = search.get("slug") || "agv-pista-gp-rr-carbon"; // assumption: slug passed via query; fallback to a popular product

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
    // Optionally pick a variant if needed later; not required for sizes table design
    const variant = undefined;
    setAdding(true);
    try {
      await postJson("/api/cart/items", {
        product_id: product.id,
        variant_id: null,
        size_id: sizeId,
        quantity: 1,
      });
    } catch (err: any) {
      console.error(err);
    } finally {
      setAdding(false);
    }
  }

  const [isAuthed, setIsAuthed] = useState(false);
  useEffect(() => {
    setIsAuthed(!!getToken());
    function onAuthChanged() {
      setIsAuthed(!!getToken());
    }
    window.addEventListener("auth:changed", onAuthChanged as any);
    return () =>
      window.removeEventListener("auth:changed", onAuthChanged as any);
  }, []);

  return (
    <main className="bg-white text-gray-900 min-h-screen font-sans">
      <Navbar />

      <section className="w-full px-0 pt-20 pb-16">
        <div className="max-w-7xl mx-auto px-6">
          {/* Back to catalog */}
          <div className="mb-4">
            <Link
              href="/transaction/catalog"
              className="inline-flex items-center text-sm text-gray-600 hover:text-black underline"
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
            <div className="grid grid-cols-1 lg:grid-cols-6 gap-6">
              {/* Left column: large image + thumbnails (spans 3 cols on lg) */}
              <div className="lg:col-span-3">
                <div className="w-full bg-white p-6 lg:p-10 rounded-none overflow-visible">
                  {/* larger hero with subtle transition */}
                  <div className="relative w-full h-[720px] lg:h-[820px] flex items-center justify-center lg:justify-center p-4 lg:pl-8 lg:pr-0 overflow-visible">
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
                </div>

                {/* Thumbnails disembunyikan untuk menyamai referensi (hanya hero utama). */}
              </div>

              {/* Right column: sticky info panel (wider) */}
              <aside className="lg:col-span-3">
                <div className="sticky top-16">
                  <div className="bg-white border border-gray-200 p-8 lg:p-10 rounded-md w-full shadow-sm">
                    <div className="text-sm text-gray-500 tracking-wide">
                      HOME | FULL-FACE | {product.series || product.brand}
                    </div>
                    <div className="flex items-start justify-between mt-2">
                      <h1 className="text-2xl font-bold leading-tight max-w-full uppercase">
                        {product.name}
                      </h1>
                      <button
                        className="text-gray-400 ml-3 text-lg"
                        aria-label="bookmark"
                      >
                        🔖
                      </button>
                    </div>
                    <div className="flex items-center gap-4 mt-2">
                      <div className="text-xl font-semibold">
                        Rp {product.price.toLocaleString("id-ID")}
                      </div>
                      <div className="flex items-center gap-2">
                        <StarRating
                          value={Math.round(product.rating?.avg ?? 0)}
                          size={14}
                        />
                        <button
                          onClick={() => {
                            setDescTitle("Reviews");
                            setDescContent(
                              <div className="text-sm text-gray-700">
                                Write a review (placeholder).
                              </div>
                            );
                            setDescOpen(true);
                          }}
                          className="text-xs text-gray-600 underline"
                        >
                          Write a review
                        </button>
                      </div>
                    </div>
                    {/* deskripsi singkat + tombol Read More */}
                    <div className="text-sm text-gray-700 mt-2">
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
                            className="ml-2 underline text-gray-600 text-xs"
                          >
                            Read More
                          </button>
                        )}
                    </div>

                    <div className="mt-5">
                      <div className="text-sm font-medium mb-3 flex items-center gap-3">
                        <span className="tracking-wide uppercase text-[11px] font-semibold">
                          Select Size
                        </span>
                        <button
                          onClick={() => setShowSizeGuide(true)}
                          className="text-xs text-gray-500 underline hover:text-black"
                        >
                          Size Guide
                        </button>
                      </div>
                      <div className="flex gap-3 flex-wrap">
                        {(product.sizes && product.sizes.length > 0
                          ? product.sizes.map((s) => s.name)
                          : ["XS", "S", "M", "L", "XL", "XXL"]
                        ).map((s) => (
                          <button
                            key={s}
                            onMouseEnter={() => setHoveredSize(s)}
                            onMouseLeave={() => setHoveredSize(null)}
                            onClick={() => setSelectedSize(s)}
                            className={`w-12 h-12 border text-sm flex items-center justify-center transition-colors ${
                              selectedSize === s
                                ? "border-black bg-black/5"
                                : hoveredSize === s
                                ? "border-gray-400"
                                : "border-gray-300"
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>

                      <div className="mt-4 space-y-2">
                        <button
                          onClick={() => {
                            if (!isAuthed) {
                              router.push(
                                "/authentication/login?next=" +
                                  encodeURIComponent(window.location.pathname)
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
                          className="w-full border border-gray-400 py-4 text-xs tracking-wider font-semibold disabled:bg-white disabled:text-gray-500 disabled:cursor-not-allowed"
                        >
                          {!isAuthed
                            ? "LOGIN REQUIRED"
                            : selectedSize || !product.sizes?.length
                            ? "ADD TO CART"
                            : "SELECT SIZE"}
                        </button>
                        <button
                          onClick={() => {
                            if (!isAuthed) {
                              router.push(
                                "/authentication/login?next=" +
                                  encodeURIComponent("/payment/shipment")
                              );
                              return;
                            }
                            router.push("/payment/shipment");
                          }}
                          disabled={
                            !isAuthed ||
                            (!!product.sizes?.length && !selectedSize)
                          }
                          className="w-full py-3 text-xs tracking-wider font-semibold text-center disabled:bg-gray-300 disabled:text-gray-600 bg-red-600 text-white"
                        >
                          {!isAuthed ? "LOGIN TO BUY" : "BUY NOW"}
                        </button>
                      </div>
                    </div>
                    {/* Stacked headings open right-side popup like AGV */}
                    <div className="mt-6 border-t pt-4">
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
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>
      </section>

      {/* Keep page lean like the reference; recommendations can be added later */}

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

function StarRating({ value, size = 12 }: { value: number; size?: number }) {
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
