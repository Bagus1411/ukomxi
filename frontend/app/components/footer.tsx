// components/Footer.tsx
"use client";

import Image from "next/image";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-black text-gray-400 text-sm border-t border-neutral-800 px-6 md:px-12 py-12">
      {/* Bagian Atas: Link Informasi */}
      <div className="flex flex-col md:flex-row justify-center md:justify-center gap-6 md:gap-12 text-center md:text-left">
        <Link href="#" className="hover:text-white transition-colors">
          Terms of Use
        </Link>
        <Link href="#" className="hover:text-white transition-colors">
          Privacy Policy
        </Link>
        <Link href="#" className="hover:text-white transition-colors">
          Cookies Information
        </Link>
        <Link href="#" className="hover:text-white transition-colors">
          Contact
        </Link>
      </div>

      {/* Garis Pembatas */}
      <div className="border-t border-neutral-800 my-8" />

      {/* Bagian Tengah: Logo Sosial Media */}
      <div className="flex justify-center gap-8 mb-8">
        <Link href="https://instagram.com" target="_blank">
          <Image
            src="/images/instagram.svg"
            alt="Instagram"
            width={24}
            height={24}
            className="opacity-70 hover:opacity-100 transition-opacity"
          />
        </Link>
        <Link href="https://twitter.com" target="_blank">
          <Image
            src="/images/Twitter.svg"
            alt="Twitter"
            width={24}
            height={24}
            className="opacity-70 hover:opacity-100 transition-opacity"
          />
        </Link>
        <Link href="https://youtube.com" target="_blank">
          <Image
            src="/images/youtube.svg"
            alt="YouTube"
            width={24}
            height={24}
            className="opacity-70 hover:opacity-100 transition-opacity"
          />
        </Link>
        <Link href="https://facebook.com" target="_blank">
          <Image
            src="/images/facebook.svg"
            alt="Facebook"
            width={24}
            height={24}
            style={{ height: "auto", width: "auto" }}
            className="opacity-70 hover:opacity-100 transition-opacity"
          />
        </Link>
      </div>

      {/* Garis Pembatas */}
      <div className="border-t border-neutral-800 my-8" />

      {/* Bagian Bawah: Copyright */}
      <div className="text-center text-xs text-neutral-500">
        <p>
          © {new Date().getFullYear()}{" "}
          <span className="text-white">HelmLux</span>. All Rights Reserved.
        </p>
        <p className="mt-1">
          Designed for excellence — Inspired by Asagus elegance.
        </p>
      </div>
    </footer>
  );
}
