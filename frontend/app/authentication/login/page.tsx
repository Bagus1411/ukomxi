"use client";

import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/app/components/navbar";
import Footer from "@/app/components/footer";
import LoginDrawer from "@/app/components/loginmodal";
import { useEffect, useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const search = useSearchParams();
  const nextPath = search?.get("next") || "/";
  const [open, setOpen] = useState(true);

  useEffect(() => {
    // Open on mount; if user closes, go back to previous or home
    setOpen(true);
  }, []);

  return (
    <main className="min-h-screen bg-black text-white">
      <Navbar />
      <div className="pt-24 pb-12 max-w-5xl mx-auto px-4">
        <h1 className="sr-only">Login</h1>
        <p className="text-sm text-gray-300">Please sign in to continue.</p>
      </div>
      <Footer />
      <LoginDrawer
        isOpen={open}
        onClose={() => {
          // If closed without logging in, navigate back to landing
          try {
            router.push("/");
          } catch {}
          setOpen(false);
        }}
      />
    </main>
  );
}
