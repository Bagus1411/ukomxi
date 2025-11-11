"use client";

import React, { useState } from "react";
import Image from "next/image";
import Navbar from "@/app/components/navbar";
import Footer from "@/app/components/footer";

export default function ContactPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle"
  );

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    setForm((s) => ({ ...s, [name]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");

    // Simulasi submit (karena kita hanya membangun frontend)
    try {
      await new Promise((r) => setTimeout(r, 800));
      setStatus("sent");
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setStatus("error");
    }
  }

  return (
    <main className="bg-neutral-50 text-gray-900 min-h-screen font-sans overflow-x-hidden">
      <Navbar />

      <section className="py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="rounded-3xl border border-gray-100 bg-white p-10 shadow-lg">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
              {/* LEFT: Hero + Contact Info */}
              <div className="space-y-6">
                <h1 className="text-4xl font-semibold tracking-tight">
                  Contact Us
                </h1>
                <p className="text-gray-600 max-w-xl">
                  Kami siap membantu. Isi formulir di samping atau gunakan
                  detail kontak berikut untuk menghubungi tim kami. Kami
                  berusaha merespons secepat mungkin dengan layanan yang
                  profesional dan elegan.
                </p>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
                    <h4 className="text-sm text-gray-800 font-medium">Email</h4>
                    <p className="text-gray-600 text-sm mt-2">
                      hello@yourdomain.com
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
                    <h4 className="text-sm text-gray-800 font-medium">Phone</h4>
                    <p className="text-gray-600 text-sm mt-2">
                      +62 812 3456 7890
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
                    <h4 className="text-sm text-gray-800 font-medium">
                      Office
                    </h4>
                    <p className="text-gray-600 text-sm mt-2">
                      Jl. Contoh No. 123, Jakarta
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
                    <h4 className="text-sm text-gray-800 font-medium">Hours</h4>
                    <p className="text-gray-600 text-sm mt-2">
                      Mon — Fri, 09:00 — 18:00
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-4">
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                    <Image
                      src="/images/contact-ornament.jpg"
                      alt="ornament"
                      width={80}
                      height={80}
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">
                      Kami menghargai estetika — setiap pesan ditangani dengan
                      teliti. Jika Anda ingin kerja sama, sertakan detail
                      singkat pada pesan.
                    </p>
                  </div>
                </div>
              </div>

              {/* RIGHT: Form */}
              <div>
                <form
                  onSubmit={handleSubmit}
                  className="space-y-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm"
                >
                  <div className="flex flex-col">
                    <label className="text-sm text-gray-700 mb-2">Name</label>
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      required
                      className="bg-white border border-gray-200 rounded-md px-3 py-2 text-gray-900 placeholder-gray-400 outline-none focus:ring-2 focus:ring-yellow-400"
                      placeholder="Your name"
                    />
                  </div>

                  <div className="flex flex-col">
                    <label className="text-sm text-gray-700 mb-2">Email</label>
                    <input
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      required
                      type="email"
                      className="bg-white border border-gray-200 rounded-md px-3 py-2 text-gray-900 placeholder-gray-400 outline-none focus:ring-2 focus:ring-yellow-400"
                      placeholder="you@domain.com"
                    />
                  </div>

                  <div className="flex flex-col">
                    <label className="text-sm text-gray-700 mb-2">
                      Subject
                    </label>
                    <input
                      name="subject"
                      value={form.subject}
                      onChange={handleChange}
                      className="bg-white border border-gray-200 rounded-md px-3 py-2 text-gray-900 placeholder-gray-400 outline-none focus:ring-2 focus:ring-yellow-400"
                      placeholder="Subject (optional)"
                    />
                  </div>

                  <div className="flex flex-col">
                    <label className="text-sm text-gray-700 mb-2">
                      Message
                    </label>
                    <textarea
                      name="message"
                      value={form.message}
                      onChange={handleChange}
                      required
                      rows={6}
                      className="bg-white border border-gray-200 rounded-md px-3 py-2 text-gray-900 placeholder-gray-400 outline-none focus:ring-2 focus:ring-yellow-400"
                      placeholder="Write your message..."
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <button
                      type="submit"
                      disabled={status === "sending"}
                      className="inline-flex items-center gap-2 bg-gray-900 text-white font-semibold px-5 py-2 rounded-md hover:brightness-95 disabled:opacity-60"
                    >
                      {status === "sending" ? "Sending..." : "Send Message"}
                    </button>

                    <div className="text-sm text-gray-600">
                      Or email us at{" "}
                      <span className="text-gray-800">
                        hello@yourdomain.com
                      </span>
                    </div>
                  </div>

                  {/* Status */}
                  {status === "sent" && (
                    <div className="px-4 py-3 rounded-md bg-green-50 text-green-800 text-sm">
                      Thanks — pesan Anda sudah terkirim. Kami akan menghubungi
                      Anda segera.
                    </div>
                  )}
                  {status === "error" && (
                    <div className="px-4 py-3 rounded-md bg-red-50 text-red-700 text-sm">
                      Terjadi kesalahan. Silakan coba lagi.
                    </div>
                  )}
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
