"use client";

import { motion } from "framer-motion";
import Image from "next/image";

export default function AboutSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-white to-gray-50 py-32 pb-48">
      {/* Accent background */}
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-red-600 via-transparent to-transparent pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 items-center gap-16">
        {/* Left Side - Text */}
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center lg:text-left"
        >
          <h2 className="text-5xl md:text-6xl font-extrabold tracking-tight text-gray-900">
            About Us
          </h2>

          <div className="w-24 h-1 bg-red-600 mt-6 mb-8 rounded-full mx-auto lg:mx-0"></div>

          <p className="text-gray-600 text-lg md:text-xl leading-relaxed max-w-lg mx-auto lg:mx-0">
            We are an exclusive helmet store that offers a combination of{" "}
            <span className="font-semibold text-gray-900">
              technology, safety, and lifestyle.
            </span>
            Each helmet is designed with premium materials and modern aesthetics
            to provide a safe yet stylish riding experience.
          </p>

          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="mt-12"
          >
          </motion.div>
        </motion.div>

        {/* Right Side - Images */}
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="relative flex justify-center lg:justify-end"
        >
          {/* First Image */}
          <div className="relative w-64 h-64 md:w-80 md:h-80 rounded-2xl overflow-hidden shadow-2xl border border-gray-200">
            <Image
              src="/images/about1.jpg"
              alt="Racing Helmet"
              fill
              className="object-cover hover:scale-105 transition-transform duration-700"
            />
          </div>

          {/* Second Image (overlayed slightly) */}
          <div className="absolute bottom-0 -left-10 w-48 h-48 md:w-64 md:h-64 rounded-2xl overflow-hidden shadow-2xl border border-gray-200 hidden sm:block">
            <Image
              src="/images/about2.jpg"
              alt="Sport Helmet"
              fill
              className="object-cover hover:scale-105 transition-transform duration-700"
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
