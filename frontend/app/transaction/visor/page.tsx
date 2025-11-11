"use client";
import { useEffect, useRef, useState } from "react";
import Navbar from "@/app/components/navbar";
import Footer from "@/app/components/footer";
import Link from "next/link";
import Image from "next/image";
import { getJson } from "@/app/lib/api";

type CatalogItem = {
  id: number;
  brand: string;
  series?: string | null;
  color?: string | null;
  name: string;
  slug: string;
  price: number;
  image?: string | null;
  images?: string[];
};

export default function VisorCatalogPage() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("new");
  const [brand, setBrand] = useState<string | null>(null);
  const [series, setSeries] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [facetBrands, setFacetBrands] = useState<string[]>([]);
  const [facetSeries, setFacetSeries] = useState<string[]>([]);
  const [facetColors, setFacetColors] = useState<string[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const params = new URLSearchParams();
        params.set("type", "visor");
        if (q.trim()) params.set("q", q.trim());
        if (brand && brand !== "All") params.set("brand", brand);
        if (series && series !== "All") params.set("series", series);
        if (color && color !== "All") params.set("color", color);
        const map: Record<string, string> = {
          New: "new",
          "Price: Low to High": "price_asc",
          "Price: High to Low": "price_desc",
          "Name: A - Z": "name_asc",
          "Name: Z - A": "name_desc",
        };
        params.set("sort", map[sort] || "new");
        const res = await getJson<{ items: CatalogItem[] }>(
          `/api/catalog?${params.toString()}`
        );
        if (!mounted) return;
        const list = res.items || [];
        setItems(list);
        const b = Array.from(
          new Set(list.map((i: CatalogItem) => i.brand).filter(Boolean))
        );
        const s = Array.from(
          new Set(list.map((i: CatalogItem) => i.series).filter(Boolean))
        ) as string[];
        const c = Array.from(
          new Set(list.map((i: CatalogItem) => i.color).filter(Boolean))
        ) as string[];
        setFacetBrands(["All", ...b.sort()]);
        setFacetSeries(["All", ...s.sort()]);
        setFacetColors(["All", ...c.sort()]);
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
  }, [q, sort, brand, series, color]);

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
                  className="px-4 py-1.5 text-sm rounded-full text-gray-700 hover:bg-gray-100"
                >
                  Helm
                </Link>
                <Link
                  href="/transaction/visor"
                  className="px-4 py-1.5 text-sm rounded-full bg-black text-white"
                >
                  Visor
                </Link>
              </div>
              <h2 className="text-3xl font-bold text-gray-900 tracking-wide uppercase">
                Visors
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
            {items.map((p) => (
              <VisorCard
                key={p.id}
                name={`${p.brand} ${p.name}`}
                price={new Intl.NumberFormat("id-ID", {
                  style: "currency",
                  currency: "IDR",
                  maximumFractionDigits: 0,
                }).format(p.price)}
                image={
                  p.images && p.images.length
                    ? "/images/" + p.images[0]
                    : p.image
                    ? "/images/" + p.image
                    : "/images/sponsored.jpg"
                }
                href={
                  p.slug
                    ? `/products/${p.slug}?img=${encodeURIComponent(
                        p.images && p.images.length
                          ? p.images[0]
                          : p.image || ""
                      )}`
                    : "/transaction/visor/product"
                }
              />
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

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

function VisorCard({
  name,
  price,
  image,
  href,
}: {
  name: string;
  price: string;
  image: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="relative bg-white border-gray-300 border-[0.5px] overflow-hidden group transition-all duration-300 hover:shadow-sm"
    >
      <div className="relative w-full h-[280px] overflow-hidden flex items-center justify-center">
        <Image
          src={image}
          alt={name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-contain"
          priority
        />
      </div>

      <div className="p-5 text-center">
        <h3 className="font-semibold text-gray-900 text-base line-clamp-2 min-h-[40px]">
          {name}
        </h3>
        <p className="text-gray-500 text-sm mt-1">{price}</p>
      </div>
    </Link>
  );
}
