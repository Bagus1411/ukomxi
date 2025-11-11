"use client";
import Navbar from "@/app/components/navbar";
import Footer from "@/app/components/footer";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const visors = [
  // Generic
  {
    id: 1,
    name: "Visor Tinted 80%",
    price: 129,
    img: "/images/visortinted80.webp",
    type: "Tinted",
  },
  {
    id: 2,
    name: "Visor Smoke 50%",
    price: 119,
    img: "/images/visorsmoke50.webp",
    type: "Smoke",
  },
  {
    id: 3,
    name: "Visor Iridium Gold",
    price: 149,
    img: "/images/visorgold.webp",
    type: "Iridium",
  },
  {
    id: 4,
    name: "Visor Iridium Silver",
    price: 149,
    img: "/images/visorsilver.webp",
    type: "Iridium",
  },

  // Pista GP RR
  {
    id: 5,
    name: "Pista GP RR Visor Tinted",
    price: 149,
    img: "/images/pistagprrtinted.webp",
    type: "Tinted",
  },
  {
    id: 6,
    name: "Pista GP RR Iridium Gold",
    price: 169,
    img: "/images/pistagprriridiumgold.webp",
    type: "Iridium",
  },
  {
    id: 7,
    name: "Pista GP RR Iridium Blue",
    price: 169,
    img: "/images/pistagprriridiumblue.webp",
    type: "Iridium",
  },

  // K3
  {
    id: 8,
    name: "K3 Visor Tinted 80%",
    price: 99,
    img: "/images/k3tinted80.webp",
    type: "Tinted",
  },
  {
    id: 9,
    name: "K3 Visor Smoke 80%",
    price: 99,
    img: "/images/k3smoke80.webp",
    type: "Smoke",
  },
  {
    id: 10,
    name: "K3 Iridium Gold",
    price: 129,
    img: "/images/k3iridiumgold.webp",
    type: "Iridium",
  },
  {
    id: 11,
    name: "K3 Iridium Silver",
    price: 129,
    img: "/images/k3iridiumsilver.webp",
    type: "Iridium",
  },
  {
    id: 12,
    name: "K3 Iridium Blue",
    price: 129,
    img: "/images/k3iridiumblue.webp",
    type: "Iridium",
  },

  // K6 / K6S
  {
    id: 13,
    name: "K6 Visor Tinted 80%",
    price: 119,
    img: "/images/k6tinted80.webp",
    type: "Tinted",
  },
  {
    id: 14,
    name: "K6 Iridium Gold",
    price: 139,
    img: "/images/k6iridiumgold.webp",
    type: "Iridium",
  },
  {
    id: 15,
    name: "K6 Iridium Blue",
    price: 139,
    img: "/images/k6iridiumblue.webp",
    type: "Iridium",
  },
  {
    id: 16,
    name: "K6 Iridium Silver",
    price: 139,
    img: "/images/k6siridiumsilver.webp",
    type: "Iridium",
  },

  // AX9
  {
    id: 17,
    name: "AX9 Visor Tinted 80%",
    price: 109,
    img: "/images/ax9tinted80.webp",
    type: "Tinted",
  },
  {
    id: 18,
    name: "AX9 Iridium Silver",
    price: 129,
    img: "/images/ax9iridiumsilver.webp",
    type: "Iridium",
  },

  // Sport Modular
  {
    id: 19,
    name: "Sport Modular Clear",
    price: 119,
    img: "/images/sportmodularclear.webp",
    type: "Clear",
  },
  {
    id: 20,
    name: "Sport Modular Tinted",
    price: 129,
    img: "/images/sportmodulartinted.webp",
    type: "Tinted",
  },
  {
    id: 21,
    name: "Sport Modular Iridium Gold",
    price: 149,
    img: "/images/sportmodulariridiumgold.webp",
    type: "Iridium",
  },

  // Tour Modular
  {
    id: 22,
    name: "Tour Modular Clear",
    price: 119,
    img: "/images/tourmodularclear.webp",
    type: "Clear",
  },
  {
    id: 23,
    name: "Tour Modular Smoke",
    price: 129,
    img: "/images/tourmodularsmoke.webp",
    type: "Smoke",
  },
  {
    id: 24,
    name: "Tour Modular Smoke 50%",
    price: 129,
    img: "/images/tourmodularsmoke50.webp",
    type: "Smoke",
  },
  {
    id: 25,
    name: "Tour Modular Iridium Gold",
    price: 149,
    img: "/images/tourmodulariridiumgold.webp",
    type: "Iridium",
  },
  {
    id: 26,
    name: "Tour Modular Iridium Silver",
    price: 149,
    img: "/images/tourmodulariridiumsilver.webp",
    type: "Iridium",
  },
];

export default function VisorProductPage() {
  const product = visors[0];
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelTitle, setPanelTitle] = useState<string>("");
  const [panelContent, setPanelContent] = useState<React.ReactNode>(null);

  const sections: { title: string; content: React.ReactNode }[] = [
    {
      title: "Material and Care",
      content: (
        <div className="space-y-3 text-sm text-gray-700">
          <div>
            <div className="font-semibold mb-1">Product Material</div>
            <p>General</p>
          </div>
          <div>
            <div className="font-semibold mb-1">Visor</div>
            <ul className="list-disc ml-5 space-y-1">
              <li>190° horizontal field of view</li>
              <li>85° vertical field of view</li>
              <li>Anti-scratch</li>
              <li>
                Daytime use only US; race use elsewhere (Smoke visor only)
              </li>
              <li>High impact protection (up to 5mm thick)</li>
              <li>Max Pinlock ready</li>
              <li>Max Pinlock not included</li>
              <li>Racetrack daytime use only</li>
              <li>Tear-off ready</li>
              <li>UV protective</li>
            </ul>
          </div>
          <div>
            <div className="font-semibold mb-1">Materials</div>
            <p>100% Polycarbonate</p>
          </div>
        </div>
      ),
    },
    {
      title: "Shipping and Returns",
      content: (
        <div className="text-sm text-gray-700 space-y-2">
          <p>Free returns up to 15 days. Free shipping on orders over $200.</p>
          <p>Items must be unused and in original packaging to qualify.</p>
        </div>
      ),
    },
    {
      title: "Consumer Care",
      content: (
        <div className="text-sm text-gray-700 space-y-2">
          <p>
            Need help? Our support team can assist with compatibility and care.
          </p>
          <p>Email support@example.com or visit the Contact page.</p>
        </div>
      ),
    },
    {
      title: "Warranty",
      content: (
        <div className="text-sm text-gray-700 space-y-2">
          <p>2-year limited warranty against manufacturing defects.</p>
          <p>Proof of purchase required.</p>
        </div>
      ),
    },
  ];

  const recommendations = visors.filter((v) => v.id !== product.id).slice(0, 4);

  return (
    <main className="bg-white text-gray-900 min-h-screen font-sans">
      <Navbar />

      <section className="w-full px-0 pt-20 pb-16">
        <div className="max-w-7xl mx-auto px-6">
          {/* Back to catalog */}
          <div className="mb-4">
            <Link
              href="/transaction/visor"
              className="inline-flex items-center text-sm text-gray-600 hover:text-black underline"
            >
              ← Back to Catalog
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-6 gap-6">
            {/* Left: single image */}
            <div className="lg:col-span-3">
              <div className="w-full bg-white p-10 rounded-none overflow-visible border border-gray-200">
                <div className="relative w-full h-[560px] lg:h-[680px] flex items-center justify-center">
                  <Image
                    src={product.img}
                    alt={product.name}
                    width={1000}
                    height={680}
                    className="object-contain"
                  />
                </div>
              </div>
            </div>

            {/* Right: info */}
            <aside className="lg:col-span-3">
              <div className="sticky top-20">
                <div className="bg-white border border-gray-200 p-10 rounded-none lg:rounded-xl w-full shadow-md">
                  <div className="text-sm text-gray-500 tracking-wide">
                    HOME | ACCESSORIES | VISOR
                  </div>
                  <div className="flex items-start justify-between mt-2">
                    <h1 className="text-2xl font-bold leading-tight max-w-full">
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
                    <div className="text-xl font-semibold">
                      ${product.price.toLocaleString()}
                    </div>
                    <span className="text-xs text-gray-500">
                      Type: {product.type}
                    </span>
                  </div>

                  {/* No size selection; simple add to cart */}
                  <div className="mt-6">
                    <button className="w-full border border-black py-4 text-sm font-medium">
                      ADD TO CART
                    </button>
                  </div>

                  {/* Stacked description headings (open popup on the right) */}
                  <div className="mt-6 border-t pt-4">
                    <div className="flex flex-col divide-y">
                      {sections.map((s, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            setPanelTitle(s.title);
                            setPanelContent(s.content);
                            setPanelOpen(true);
                          }}
                          className="flex items-center justify-between py-3 text-left hover:bg-gray-50"
                        >
                          <span className="text-base">{s.title}</span>
                          <span className="text-gray-400">▸</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Recommendations */}
      <section className="max-w-7xl mx-auto px-6 pb-16">
        <h3 className="text-lg font-semibold mb-4 uppercase text-center">
          You may also like
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-6xl mx-auto">
          {recommendations.map((v) => (
            <div
              key={v.id}
              className="border rounded-lg overflow-hidden bg-white"
            >
              <div className="w-full h-44 bg-white flex items-center justify-center">
                <Image
                  src={v.img}
                  alt={v.name}
                  width={360}
                  height={200}
                  className="object-contain max-h-full"
                />
              </div>
              <div className="p-3">
                <div className="text-sm font-semibold">{v.name}</div>
                <div className="text-xs text-gray-500">${v.price}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Footer />

      {/* Right-side description panel */}
      <AnimatePresence>
        {panelOpen && (
          <motion.aside
            initial={{ x: 520, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 520, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed top-0 right-0 h-full w-[520px] z-50 bg-white shadow-2xl border-l border-gray-200 p-6 overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-semibold">{panelTitle}</h3>
              <button
                onClick={() => setPanelOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-gray-100 text-gray-600"
                aria-label="Close description"
              >
                ✕
              </button>
            </div>

            <div className="mt-4">{panelContent}</div>
          </motion.aside>
        )}
      </AnimatePresence>
    </main>
  );
}
