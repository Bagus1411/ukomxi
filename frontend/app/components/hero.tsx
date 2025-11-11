"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

const slides = [
  { src: "/videos/helm1.mp4", text: "Engineered for Riders" },
  { src: "/videos/helm2.mp4", text: "Ride with Confidence" },
];

export default function Hero() {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(
      () => setCurrent((prev) => (prev + 1) % slides.length),
      15000
    );
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="relative h-screen w-full overflow-hidden">
      {/* Video background */}
      <AnimatePresence>
        <motion.video
          key={slides[current].src}
          src={slides[current].src}
          autoPlay
          loop
          muted
          className="absolute inset-0 w-full h-full object-cover brightness-[0.7]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.5 }}
        />
      </AnimatePresence>

      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

      {/* Text content (bottom-left for cinematic feel) */}
      <div className="absolute bottom-24 left-10 md:left-24 lg:left-36 text-left max-w-xl">
        <motion.h2
          key={slides[current].text}
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2 }}
          className="text-3xl md:text-5xl lg:text-6xl font-bold tracking-widest uppercase text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]"
          style={{ fontFamily: "sans-serif", letterSpacing: "0.15em" }}
        >
          {slides[current].text}
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 1 }}
          className="mt-4 text-gray-300 text-sm md:text-base tracking-wide font-light"
        >
          Innovation and safety, crafted for riders who demand perfection.
        </motion.p>

        <motion.button
          whileHover={{
            scale: 1.05,
            boxShadow: "0 0 25px rgba(255, 255, 255, 0.3)",
          }}
          whileTap={{ scale: 0.96 }}
          transition={{ duration: 0.3 }}
          className="mt-8 bg-white text-black px-7 py-2.5 rounded-full uppercase tracking-widest text-xs md:text-sm font-semibold hover:bg-black hover:text-white transition-all duration-300"
        >
          <Link href="/transaction/catalog">Explore Collection</Link>
        </motion.button>
      </div>
    </section>
  );
}
