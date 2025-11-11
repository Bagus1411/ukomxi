"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { getJson } from "@/app/lib/api";

type CatalogItem = {
  id: number;
  name: string;
  slug: string;
  brand?: string | null;
  images?: string[]; // filenames from backend
  image?: string | null; // primary filename
};

// -------------------
// Struktur CARD
// -------------------
function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl shadow-md hover:shadow-xl border border-gray-100 overflow-hidden transition-all duration-300">
      {children}
    </div>
  );
}

function CardHeader({ children }: { children: React.ReactNode }) {
  return <div className="p-4 border-b border-gray-100">{children}</div>;
}

function CardContent({ children }: { children: React.ReactNode }) {
  return <div className="p-4">{children}</div>;
}

function CardFooter({ children }: { children: React.ReactNode }) {
  return <div className="p-4 border-t border-gray-100">{children}</div>;
}

// -------------------
// Komponen utama
// -------------------
export default function ProductHighlight() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        // Pull top helmets from backend catalog
        const res = await getJson<{ items: CatalogItem[] }>(
          "/api/catalog?type=helm&per_page=3"
        );
        if (!mounted) return;
        setItems((res.items || []).slice(0, 3));
      } catch (e: any) {
        if (!mounted) return;
        setError(e?.message || "Failed to load featured helmets");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div>
      {/* Title section */}
      <div className="max-w-6xl mx-auto text-center mb-8">
        <h3 className="text-3xl md:text-4xl font-bold mb-2">
          Featured Helmets
        </h3>
        <p className="text-gray-400 mb-6">
          Premium craftsmanship for the modern rider.
        </p>
      </div>

      {/* Product grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 px-4 md:px-0 max-w-6xl mx-auto">
        {!loading &&
          !error &&
          items.map((p, index) => {
            const imgs = (
              p.images && p.images.length ? p.images : p.image ? [p.image] : []
            ).map((f) => "/images/" + f);
            return (
              <ProductCard
                key={p.id}
                product={{ id: p.id, name: p.name, variants: imgs }}
                index={index}
              />
            );
          })}
        {!loading && !error && items.length === 0 && (
          <div className="col-span-3 text-center text-gray-500">
            No featured helmets.
          </div>
        )}
        {error && (
          <div className="col-span-3 text-center text-red-600">{error}</div>
        )}
      </div>

      {/* All Helmets CTA */}
      <div className="mt-8 flex justify-center">
        <Link
          href="/transaction/catalog"
          className="inline-block bg-white text-black px-8 py-3 rounded-full font-semibold uppercase tracking-widest hover:bg-gray-200 transition"
        >
          All Helmets →
        </Link>
      </div>
    </div>
  );
}

// -------------------
// Komponen Card per Produk
// -------------------
function ProductCard({ product, index }: { product: any; index: number }) {
  const [mainImage, setMainImage] = useState(product.variants[0]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.15 }}
    >
      <Card>
        {/* HEADER */}
        <CardHeader>
          <div className="relative flex items-center justify-center h-72">
            <div className="absolute top-0 left-0 w-full h-8 "></div>
            <img
              src={mainImage}
              alt={product.name}
              className="w-full h-full object-contain transition-transform duration-500 hover:scale-105"
            />
          </div>
        </CardHeader>

        {/* CONTENT */}
        <CardContent>
          <div className="flex justify-center gap-3">
            {product.variants.map((v: string, i: number) => (
              <button
                key={i}
                onClick={() => setMainImage(v)}
                className={`w-14 h-14 rounded-md overflow-hidden border transition-all duration-200 ${
                  mainImage === v
                    ? "border-red-600 scale-105"
                    : "border-gray-200"
                }`}
              >
                <img
                  src={v}
                  alt={`variant-${i}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </CardContent>

        {/* FOOTER */}
        <CardFooter>
          <div className="text-center text-black">
            <h4 className="text-lg font-semibold mb-1">{product.name}</h4>
            {/* Price intentionally hidden on landing for a cleaner look */}
          </div>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
