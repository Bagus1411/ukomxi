"use client";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, ShoppingCart, Search, User, LogOut } from "lucide-react";
import Link from "next/link";
import Sidebar from "./sidebar";
import LoginModal from "./loginmodal";
import CartPopup from "./cartpopup";
import ProfilePopup from "./profilepopup";
import { getToken, clearToken, getJson, postJson } from "@/app/lib/api";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchMode, setSearchMode] = useState(false);
  const [hoverCart, setHoverCart] = useState(false);
  const [hoverUser, setHoverUser] = useState(false);
  const [isLoginModalOpen, setLoginModalOpen] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [cartCount, setCartCount] = useState<number>(0);

  // Auth state
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [user, setUser] = useState<{
    username: string;
    email: string;
    photo: string;
  } | null>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Bootstrap auth state and react to auth changes (login/logout)
  useEffect(() => {
    let mounted = true;
    const loadMe = async () => {
      if (!getToken()) {
        if (mounted) {
          setIsLoggedIn(false);
          setUser(null);
        }
        return;
      }
      try {
        const me: any = await getJson("/api/auth/me");
        if (!mounted) return;
        setIsLoggedIn(true);
        setUser({
          username: me?.name || me?.username || "User",
          email: me?.email || "",
          photo: me?.avatar || "https://i.pravatar.cc/150?img=12",
        });
      } catch (err: any) {
        // Only log the user out when the server explicitly says unauthorized
        if (err && (err.status === 401 || err.status === 403)) {
          clearToken();
          if (mounted) {
            setIsLoggedIn(false);
            setUser(null);
          }
        }
        // For network timeouts or server errors, keep the token and silently ignore
      }
    };
    loadMe();
    const onAuthChanged = () => loadMe();
    window.addEventListener("auth:changed", onAuthChanged);
    return () => {
      mounted = false;
      window.removeEventListener("auth:changed", onAuthChanged);
    };
  }, []);

  // timers to avoid popup flicker when moving cursor between button and popup
  const cartTimerRef = useRef<number | null>(null);
  const userTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (cartTimerRef.current) window.clearTimeout(cartTimerRef.current);
      if (userTimerRef.current) window.clearTimeout(userTimerRef.current);
    };
  }, []);

  // Load cart count; refresh on cart changes
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res: any = await getJson("/api/cart");
        if (!mounted) return;
        setCartCount(
          res?.items?.reduce(
            (n: number, it: any) => n + (it.quantity || 0),
            0
          ) || 0
        );
      } catch {}
    };
    load();
    const onChanged = () => load();
    window.addEventListener("cart:changed", onChanged as any);
    return () => {
      mounted = false;
      window.removeEventListener("cart:changed", onChanged as any);
    };
  }, []);

  const handleUserClick = () => {
    if (!isLoggedIn) setLoginModalOpen(true);
  };

  const handleLogout = async () => {
    try {
      await postJson("/api/auth/logout", {});
    } catch {}
    clearToken();
    setIsLoggedIn(false);
    setUser(null);
    setHoverUser(false);
    // Broadcast auth change (already done in clearToken) + show toast
    try {
      window.dispatchEvent(
        new CustomEvent("auth:toast", { detail: { type: "logout" } })
      );
    } catch {}
  };

  const handleCartEnter = () => {
    if (cartTimerRef.current) {
      window.clearTimeout(cartTimerRef.current);
      cartTimerRef.current = null;
    }
    setHoverCart(true);
  };

  const handleCartLeave = () => {
    if (cartTimerRef.current) window.clearTimeout(cartTimerRef.current);
    cartTimerRef.current = window.setTimeout(() => setHoverCart(false), 180);
  };

  const handleUserEnter = () => {
    if (userTimerRef.current) {
      window.clearTimeout(userTimerRef.current);
      userTimerRef.current = null;
    }
    setHoverUser(true);
  };

  const handleUserLeave = () => {
    if (userTimerRef.current) window.clearTimeout(userTimerRef.current);
    userTimerRef.current = window.setTimeout(() => setHoverUser(false), 180);
  };

  return (
    <>
      {/* Navbar */}
      <nav
        className={`fixed top-0 left-0 w-full z-50 transition-all duration-500 ${
          scrolled ? "bg-white shadow-lg text-black" : "bg-black text-white"
        }`}
      >
        <div className="max-w-7xl mx-auto flex justify-between items-center px-6 py-4 relative">
          {/* Kiri: Menu */}
          {!searchMode && (
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open Menu"
              className="hover:opacity-70 transition-opacity duration-300"
            >
              <Menu size={28} />
            </button>
          )}

          {/* Tengah: Logo / Search */}
          <motion.div
            layout
            className="flex-1 flex justify-center items-center"
          >
            {!searchMode ? (
              <motion.h1
                layoutId="logo"
                whileHover={{ scale: 1.05 }}
                className="text-2xl font-bold uppercase tracking-widest ml-16 select-none"
              >
                HelmLux
              </motion.h1>
            ) : (
              <motion.div
                key="searchbar"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="w-full max-w-md flex items-center bg-gray-100 text-black rounded-full px-4 py-2"
              >
                <Search size={20} className="mr-2 text-gray-500" />
                <input
                  type="text"
                  placeholder="Search products..."
                  className="bg-transparent flex-1 outline-none text-sm"
                  autoFocus
                />
                <button
                  onClick={() => setSearchMode(false)}
                  aria-label="Close Search"
                  className="ml-2 hover:opacity-60"
                >
                  <X size={22} />
                </button>
              </motion.div>
            )}
          </motion.div>

          {/* Kanan: Icon Section */}
          {!searchMode && (
            <div className="flex items-center gap-5 relative">
              {/* Search */}
              <button
                aria-label="Search"
                onClick={() => setSearchMode(true)}
                className="hover:opacity-70 transition-opacity duration-300"
              >
                <Search size={24} />
              </button>

              {/* Cart */}
              <div
                className="relative"
                onMouseEnter={handleCartEnter}
                onMouseLeave={handleCartLeave}
              >
                <button
                  aria-label="Cart"
                  className="hover:opacity-70 transition-opacity duration-300 relative"
                >
                  <ShoppingCart size={26} />
                  <span className="absolute -top-2 -right-2 bg-red-600 text-white text-xs font-semibold rounded-full px-1.5 min-w-[22px] text-center">
                    {cartCount}
                  </span>
                </button>

                {/* Hover Popup Cart (componentized) */}
                <CartPopup
                  isOpen={hoverCart}
                  onMouseEnter={handleCartEnter}
                  onMouseLeave={handleCartLeave}
                />
              </div>

              {/* User */}
              <div
                className="relative"
                onMouseEnter={() => isLoggedIn && handleUserEnter()}
                onMouseLeave={() => isLoggedIn && handleUserLeave()}
              >
                <button
                  onClick={handleUserClick}
                  aria-label="User"
                  className="hover:opacity-70 transition"
                >
                  <User size={26} />
                </button>

                {/* Popup User (componentized) */}
                <ProfilePopup
                  isOpen={isLoggedIn && hoverUser}
                  user={user}
                  onLogout={handleLogout}
                  onMouseEnter={handleUserEnter}
                  onMouseLeave={handleUserLeave}
                />
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Sidebar */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Modal Login */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setLoginModalOpen(false)}
      />
      <AuthToastAnchor />
    </>
  );
}

// Small toast component anchored below user icon (top-right under navbar user icon)
function AuthToastAnchor() {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [kind, setKind] = useState<"login" | "logout" | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    function onAuthChanged(e: any) {
      const token = getToken();
      if (token) {
        setMsg("Login berhasil");
        setKind("login");
        setOpen(true);
      }
    }
    function onAuthToast(e: any) {
      const type = e?.detail?.type;
      if (type === "logout") {
        setMsg("Logout berhasil");
        setKind("logout");
        setOpen(true);
      }
    }
    window.addEventListener("auth:changed", onAuthChanged as any);
    window.addEventListener("auth:toast", onAuthToast as any);
    return () => {
      window.removeEventListener("auth:changed", onAuthChanged as any);
      window.removeEventListener("auth:toast", onAuthToast as any);
    };
  }, []);

  useEffect(() => {
    if (open) {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setOpen(false), 3200);
    }
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -10, opacity: 0 }}
          transition={{ type: "spring", stiffness: 420, damping: 30 }}
          className={`fixed top-20 right-8 z-[70] text-white px-5 py-3 rounded-lg shadow-2xl text-sm md:text-base tracking-wide flex items-center gap-3 ring-1 ${
            kind === "logout"
              ? "bg-red-600 ring-red-300"
              : "bg-green-600 ring-green-300"
          }`}
          role="status"
          aria-live="polite"
        >
          <span
            className={`inline-block w-2.5 h-2.5 rounded-full ${
              kind === "logout" ? "bg-red-200" : "bg-green-200"
            }`}
            aria-hidden
          />
          <span className="font-semibold">{msg}</span>
          <button
            onClick={() => setOpen(false)}
            className="ml-1 text-white/80 hover:text-white"
            aria-label="Close notification"
          >
            ✕
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
