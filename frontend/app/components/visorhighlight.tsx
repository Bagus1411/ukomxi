"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { useState, useEffect } from "react";
import { getJson } from "@/app/lib/api";

interface VisorItem {
  id: number;
  name: string;
  brand?: string | null;
  slug?: string;
  image?: string | null;
  images?: string[];
}

export default function VisorShowcase() {
  const [hovered, setHovered] = useState<number | null>(null);
  const [visors, setVisors] = useState<VisorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        // Fetch top visor items (accessories) from catalog API
        const res = await getJson<{ items: VisorItem[] }>(
          `/api/catalog?type=visor&per_page=4`
        );
        if (!mounted) return;
        setVisors((res.items || []).slice(0, 4));
      } catch (e: any) {
        if (!mounted) return;
        setError(e?.message || "Failed to load visor collection");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <section className="mt-20 mb-24">
      <div className="max-w-6xl mx-auto text-center mb-8 px-4">
        <h3 className="text-3xl md:text-4xl font-bold mb-2">
          Visor Collection
        </h3>
        <p className="text-gray-400 mb-6">
          Upgrade your ride with precision-crafted visors.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 px-4 md:px-0 max-w-6xl mx-auto">
        {!loading &&
          !error &&
          visors.map((visor, index) => {
            const img = visor.image
              ? "/images/" + visor.image
              : visor.images && visor.images.length
              ? "/images/" + visor.images[0]
              : "/images/sponsored.jpg";
            return (
              <motion.div
                key={visor.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                onMouseEnter={() => setHovered(visor.id)}
                onMouseLeave={() => setHovered(null)}
                className="relative bg-white rounded-2xl overflow-hidden shadow-md border border-gray-200 cursor-pointer transition-all duration-500 hover:shadow-xl hover:-translate-y-1"
              >
                <div className="flex items-center justify-center h-64 bg-white">
                  <motion.img
                    src={img}
                    alt={visor.name}
                    className={`w-full h-full object-contain transition-transform duration-500 ${
                      hovered === visor.id ? "scale-105" : ""
                    }`}
                  />
                </div>
                <div className="p-4 text-center bg-white">
                  <h4 className="text-sm font-semibold mb-1 tracking-tight text-gray-900">
                    {visor.name}
                  </h4>
                  {/* Hide price for landing cleanliness */}
                </div>
                <motion.div
                  className="absolute bottom-0 left-0 h-1 bg-black"
                  initial={{ width: 0 }}
                  animate={{ width: hovered === visor.id ? "100%" : 0 }}
                  transition={{ duration: 0.3 }}
                />
              </motion.div>
            );
          })}
        {error && (
          <div className="col-span-4 text-center text-red-600">{error}</div>
        )}
        {!loading && !error && visors.length === 0 && (
          <div className="col-span-4 text-center text-gray-500">
            No visor collection.
          </div>
        )}
      </div>

      {/* CTA */}
      <div className="mt-10 flex justify-center">
        <Link
          href="/transaction/catalog?category=visors"
          className="inline-block bg-white text-black px-8 py-3 rounded-full font-semibold uppercase tracking-widest hover:bg-gray-200 transition"
        >
          View All Visors →
        </Link>
      </div>
    </section>
  );
}
