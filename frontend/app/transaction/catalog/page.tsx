"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Navbar from "@/app/components/navbar";
import Footer from "@/app/components/footer";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { getJson, postJson, delJson } from "@/app/lib/api";

type CatalogItem = {
  id: number;
  brand: string;
  series?: string | null;
  color?: string | null;
  name: string;
  slug: string;
  price: number; // IDR integer
  image?: string | null;
  images?: string[];
};

export default function CatalogPage() {
  // Backend-driven items to augment the curated grid
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [brand, setBrand] = useState<string | null>(null);
  const [series, setSeries] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("new");
  const [facetBrands, setFacetBrands] = useState<string[]>([]);
  const [facetSeries, setFacetSeries] = useState<string[]>([]);
  const [facetColors, setFacetColors] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({
    page: 1,
    per_page: 24,
    total: 0,
    last_page: 1,
  });
  const pageSize = 24;

  // Reset when filters change
  useEffect(() => {
    setItems([]);
    setPage(1);
  }, [brand, series, color, q, sort]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const params = new URLSearchParams();
        params.set("type", "helm");
        if (brand && brand !== "All") params.set("brand", brand);
        if (series && series !== "All") params.set("series", series);
        if (color && color !== "All") params.set("color", color);
        if (q.trim()) params.set("q", q.trim());
        const map: Record<string, string> = {
          New: "new",
          "Price: Low to High": "price_asc",
          "Price: High to Low": "price_desc",
          "Name: A - Z": "name_asc",
          "Name: Z - A": "name_desc",
        };
        params.set("sort", map[sort] || "new");
        params.set("page", String(page));
        params.set("per_page", String(pageSize));
        const res = await getJson<{
          items: CatalogItem[];
          meta?: {
            page: number;
            per_page: number;
            total: number;
            last_page: number;
            facets?: {
              brands?: string[];
              series?: string[];
              colors?: string[];
            };
          };
        }>(`/api/catalog?${params.toString()}`);
        if (!mounted) return;
        const list = res.items || [];
        setItems(list);
        if (res.meta) {
          setMeta({
            page: res.meta.page,
            per_page: res.meta.per_page,
            total: res.meta.total,
            last_page: res.meta.last_page,
          });
          const facets = res.meta.facets || {};
          const brandList = facets.brands?.length
            ? facets.brands
            : list.map((i) => i.brand);
          const seriesList = facets.series?.length
            ? facets.series
            : (list.map((i) => i.series).filter(Boolean) as string[]);
          const colorList = facets.colors?.length
            ? facets.colors
            : (list.map((i) => i.color).filter(Boolean) as string[]);
          setFacetBrands(["All", ...Array.from(new Set(brandList)).sort()]);
          setFacetSeries(["All", ...Array.from(new Set(seriesList)).sort()]);
          setFacetColors(["All", ...Array.from(new Set(colorList)).sort()]);
        } else {
          const b = Array.from(
            new Set(list.map((i) => i.brand).filter(Boolean))
          );
          const s = Array.from(
            new Set(list.map((i) => i.series).filter(Boolean))
          ) as string[];
          const c = Array.from(
            new Set(list.map((i) => i.color).filter(Boolean))
          ) as string[];
          setFacetBrands(["All", ...b.sort()]);
          setFacetSeries(["All", ...s.sort()]);
          setFacetColors(["All", ...c.sort()]);
        }
      } catch (e: any) {
        if (!mounted) return;
        setError("Failed to load catalog");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [brand, series, color, q, sort, page, pageSize]);

  const paginationRange = useMemo(() => {
    const totalPages = meta.last_page;
    const windowSize = 7;
    const start = Math.max(1, page - Math.floor(windowSize / 2));
    const end = Math.min(totalPages, start + windowSize - 1);
    const computedStart = Math.max(1, end - windowSize + 1);
    return Array.from(
      { length: end - computedStart + 1 },
      (_, idx) => computedStart + idx
    );
  }, [page, meta.last_page]);

  return (
    <div className="bg-white min-h-screen flex flex-col text-gray-800">
      <Navbar />

      <main className="flex flex-1 max-w-7xl mx-auto w-full py-10 px-6 pt-24 md:px-10 gap-8">
        {/* Sidebar (Sticky Filter) */}
        <aside className="w-[220px] h-fit sticky top-24 space-y-5 self-start">
          <h2 className="text-lg font-semibold text-gray-900 tracking-wide border-b pb-2">
            FILTERS
          </h2>
          <FilterSection
            title="Brand"
            items={facetBrands.length ? facetBrands : ["All"]}
            active={brand || "All"}
            onSelect={(v) => setBrand(v)}
          />
          <FilterSection
            title="Series"
            items={facetSeries.length ? facetSeries : ["All"]}
            active={series || "All"}
            onSelect={(v) => setSeries(v)}
          />
          <FilterSection
            title="Color"
            items={facetColors.length ? facetColors : ["All"]}
            active={color || "All"}
            onSelect={(v) => setColor(v)}
          />
        </aside>

        {/* Catalog Section */}
        <section className="flex-1">
          <div className="flex justify-between items-center mb-10">
            <div>
              {/* Category switch */}
              <div className="inline-flex items-center bg-white border border-gray-300 rounded-full p-1 mb-3">
                <Link
                  href="/transaction/catalog"
                  className="px-4 py-1.5 text-sm rounded-full bg-black text-white"
                >
                  Helm
                </Link>
                <Link
                  href="/transaction/visor"
                  className="px-4 py-1.5 text-sm rounded-full text-gray-700 hover:bg-gray-100"
                >
                  Visor
                </Link>
              </div>
              <h2 className="text-3xl font-bold text-gray-900 tracking-wide uppercase">
                Motorcycle Helmets
              </h2>
            </div>

            {/* Sort Box */}
            <div className="flex items-center gap-3">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search..."
                className="border border-gray-300 text-sm px-3 py-2 rounded"
              />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="border border-gray-400 text-sm text-gray-700 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-gray-600 transition-all"
              >
                <option value="New">New</option>
                <option value="Price: Low to High">Price: Low to High</option>
                <option value="Price: High to Low">Price: High to Low</option>
                <option value="Name: A - Z">Name: A - Z</option>
                <option value="Name: Z - A">Name: Z - A</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {!loading &&
              !error &&
              items.map((p) => (
                <HelmetCard
                  key={`api-${p.id}`}
                  name={`${p.brand} ${p.name}`}
                  price={new Intl.NumberFormat("id-ID", {
                    style: "currency",
                    currency: "IDR",
                    maximumFractionDigits: 0,
                  }).format(p.price)}
                  images={(p.images && p.images.length
                    ? p.images
                    : p.image
                    ? [p.image]
                    : ["sponsored.jpg"]
                  ).map((f) => "/images/" + f)}
                  brand={p.brand}
                  slug={p.slug}
                  productId={p.id}
                />
              ))}
          </div>
          {/* Load more */}
          {!loading && !error && meta.last_page > 1 && (
            <div className="flex justify-center mt-10 gap-2">
              <button
                className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-40"
                disabled={page <= 1}
                onClick={() => setPage((n) => Math.max(1, n - 1))}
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
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              ))}
              <button
                className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-40"
                disabled={page >= meta.last_page}
                onClick={() => setPage((n) => Math.min(meta.last_page, n + 1))}
              >
                Next
              </button>
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}

/* ---------------- Filter Section ---------------- */
function FilterSection({
  title,
  items,
  active,
  onSelect,
}: {
  title: string;
  items: string[];
  active?: string;
  onSelect?: (v: string) => void;
}) {
  return (
    <div>
      <h3 className="font-semibold text-gray-900 mb-3 tracking-wide text-sm">
        {title}
      </h3>
      <ul className="space-y-2">
        {items.map((item, idx) => (
          <li
            key={idx}
            onClick={() => onSelect?.(item)}
            className={`transition-colors cursor-pointer text-xs font-medium relative group ${
              active === item ? "text-black" : "text-gray-500 hover:text-black"
            }`}
          >
            {item}
            <span className="absolute left-0 bottom-0 w-0 h-[1px] bg-black transition-all duration-300 group-hover:w-full"></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------- Helmet Card ---------------- */
function HelmetCard({
  name,
  price,
  images,
  brand,
  slug,
  productId,
}: {
  name: string;
  price: string;
  images: string[];
  brand: string;
  slug?: string;
  productId?: number;
}) {
  const [index, setIndex] = useState(0);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const hoverTimer = useRef<number | null>(null);
  const isShoei = brand.toLowerCase() === "shoei";
  const enableAutoSlide = images.length > 1 && !isShoei; // Only non-Shoei (e.g., AGV angles)

  const nextImage = () => setIndex((prev) => (prev + 1) % images.length);
  const prevImage = () =>
    setIndex((prev) => (prev - 1 + images.length) % images.length);

  // Auto-slide while hovering for items with multiple images (smooth but subtle)
  function handleMouseEnter() {
    if (!enableAutoSlide) return;
    if (hoverTimer.current) return;
    hoverTimer.current = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % images.length);
    }, 1400);
  }

  function handleMouseLeave() {
    if (hoverTimer.current) {
      window.clearInterval(hoverTimer.current);
      hoverTimer.current = null;
    }
    // reset ke gambar pertama agar konsisten
    setIndex(0);
  }

  async function toggleWishlist(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!productId) return;
    try {
      if (isWishlisted) {
        await delJson(`/api/wishlist/${productId}`);
        setIsWishlisted(false);
      } else {
        await postJson(`/api/wishlist`, { product_id: productId });
        setIsWishlisted(true);
      }
    } catch {
      // unauthorized or other error; ignore minimal handling
    }
  }

  return (
    <Link
      href={
        slug
          ? `/products/${slug}?img=${encodeURIComponent(
              (images[index] || "").replace("/images/", "")
            )}`
          : "/transaction/product"
      }
      className={`relative bg-white border-gray-300 border-[0.5px] overflow-hidden group transition-all duration-300 hover:shadow-sm ${
        isShoei ? "scale-[0.95]" : ""
      }`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="relative w-full h-[280px] overflow-hidden flex items-center justify-center">
        {productId && (
          <button
            onClick={toggleWishlist}
            className={`absolute right-2 top-2 z-10 px-2 py-1 text-sm border bg-white/80 backdrop-blur rounded ${
              isWishlisted ? "border-red-500 text-red-600" : "border-gray-300"
            }`}
            aria-label={
              isWishlisted ? "Remove from wishlist" : "Add to wishlist"
            }
          >
            ❤
          </button>
        )}
        <AnimatePresence mode="wait">
          <motion.div
            key={images[index]}
            initial={{ opacity: 0, scale: 0.98, x: 8 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.98, x: -8 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="absolute inset-0 flex items-center justify-center"
          >
            <Image
              src={images[index]}
              alt={name}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-contain"
              priority={index === 0}
              unoptimized
            />
          </motion.div>
        </AnimatePresence>

        {/* Tombol slide muncul saat hover (khusus yang multi-images) */}
        {enableAutoSlide && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                prevImage();
              }}
              className="absolute left-2 top-1/2 -translate-y-1/2 text-3xl text-gray-700 opacity-0 group-hover:opacity-100 transition-all"
              aria-label="Previous image"
            >
              <FiChevronLeft />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                nextImage();
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-3xl text-gray-700 opacity-0 group-hover:opacity-100 transition-all"
              aria-label="Next image"
            >
              <FiChevronRight />
            </button>

            {/* dots */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
              {images.map((_, i) => (
                <span
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full ${
                    i === index ? "bg-black" : "bg-gray-300"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Shoei variants: small thumbnails below the main image */}
      {isShoei && images.length > 1 && (
        <div className="px-5 pt-3">
          <div className="flex items-center justify-center gap-2">
            {images.map((img, i) => (
              <button
                key={img}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setIndex(i);
                }}
                className={`relative w-12 h-12 border ${
                  i === index ? "border-black" : "border-gray-300"
                } rounded-sm overflow-hidden`}
                aria-label={`Variant ${i + 1}`}
              >
                <Image
                  src={img}
                  alt={`${name} variant ${i + 1}`}
                  fill
                  sizes="48px"
                  className="object-cover"
                  unoptimized
                />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="p-5 text-center">
        <h3 className="font-semibold text-gray-900 text-base line-clamp-2 min-h-[40px]">
          {name}
        </h3>
        <p className="text-gray-500 text-sm mt-1">{price}</p>
      </div>
    </Link>
  );
}
