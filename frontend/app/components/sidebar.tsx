"use client";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const [shopOpen, setShopOpen] = useState(false);

  // animasi untuk setiap item menu
  const itemVariants = {
    hidden: { opacity: 0, x: -10 },
    visible: (i: number) => ({
      opacity: 1,
      x: 0,
      transition: { delay: i * 0.05 },
    }),
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black z-40"
            onClick={onClose}
          />

          {/* Sidebar */}
          <motion.aside
            initial={{ x: -300 }}
            animate={{ x: 0 }}
            exit={{ x: -300 }}
            transition={{ type: "spring", stiffness: 100, damping: 18 }}
            className="fixed top-0 left-0 w-64 h-full bg-white z-50 shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold tracking-wide text-gray-900">
                Menu
              </h2>
              <button onClick={onClose} aria-label="Close Menu">
                <X size={24} className="hover:opacity-60 transition" />
              </button>
            </div>

            {/* Menu List */}
            <motion.nav
              className="flex-1 overflow-y-auto px-6 py-6 space-y-5 text-gray-800 font-medium"
              initial="hidden"
              animate="visible"
            >
              {["Home", "Shop", "Contact"].map((menu, i) => (
                <motion.div key={menu} custom={i} variants={itemVariants}>
                  {menu === "Shop" ? (
                    <div>
                      <button
                        onClick={() => setShopOpen(!shopOpen)}
                        className="flex items-center justify-between w-full relative group"
                      >
                        <Link
                          href="/transaction/catalog"
                          className="text-lg tracking-wide"
                        >
                          Shop
                        </Link>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${
                            shopOpen ? "rotate-180" : ""
                          }`}
                        />
                        {/* Garis bawah animasi */}
                        <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-red-500 transition-all duration-300 group-hover:w-full"></span>
                      </button>

                      <AnimatePresence>
                        {shopOpen && (
                          <motion.div
                            initial={{ opacity: 0, y: -5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                            transition={{ duration: 0.2 }}
                            className="flex flex-col pl-4 mt-3 space-y-3 text-sm text-gray-600"
                          >
                            <Link
                              href="/transaction/catalog"
                              className="relative group hover:text-black transition"
                            >
                              Helm
                              <span className="absolute bottom-0 left-0 w-0 h-[1px] bg-gray-400 transition-all duration-300 group-hover:w-full"></span>
                            </Link>
                            <Link
                              href="/transaction/visor"
                              className="relative group hover:text-black transition"
                            >
                              Visor
                              <span className="absolute bottom-0 left-0 w-0 h-[1px] bg-gray-400 transition-all duration-300 group-hover:w-full"></span>
                            </Link>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ) : (
                    <Link
                      href={menu === "Home" ? "/" : "/pages/contact"}
                      className="relative text-lg tracking-wide group"
                    >
                      {menu}
                      <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-red-500 transition-all duration-300 group-hover:w-full"></span>
                    </Link>
                  )}
                </motion.div>
              ))}
            </motion.nav>

            {/* Footer */}
            <div className="border-t p-6 text-sm text-gray-400 space-y-3">
              <div className="flex items-center justify-between">
                <span>© {new Date().getFullYear()} HelmLux</span>
                <div className="flex gap-3 text-gray-500">
                  <a href="#" className="hover:text-black transition">
                    <i className="fab fa-instagram"></i>
                  </a>
                  <a href="#" className="hover:text-black transition">
                    <i className="fab fa-facebook"></i>
                  </a>
                  <a href="#" className="hover:text-black transition">
                    <i className="fab fa-x-twitter"></i>
                  </a>
                </div>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
