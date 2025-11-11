"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FiUser,
  FiShoppingBag,
  FiRotateCcw,
  FiMapPin,
  FiLogOut,
} from "react-icons/fi";
import Navbar from "@/app/components/navbar";
import Footer from "@/app/components/footer";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { getJson, postJson, putJson, delJson } from "@/app/lib/api";

type Address = {
  id: number;
  label?: string | null;
  name?: string | null;
  phone?: string | null;
  line1: string;
  line2?: string | null;
  city: string;
  province?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
  is_default?: boolean;
};

export default function AddressPage() {
  const [showAddModal, setShowAddModal] = useState(false);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const list = await getJson<Address[]>("/api/addresses");
        if (!mounted) return;
        setAddresses(list);
      } catch (e: any) {
        if (!mounted) return;
        setError("Failed to load addresses. Please login.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const [province, setProvince] = useState<string>("");
  const [cities, setCities] = useState<string[]>([]);
  const [provinces, setProvinces] = useState<string[]>([]);
  const [editing, setEditing] = useState<Address | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Address | null>(null);

  const refreshAddresses = async () => {
    try {
      const list = await getJson<Address[]>("/api/addresses");
      setAddresses(list);
    } catch (e: any) {
      // keep previous list; surface error
      setError(e instanceof Error ? e.message : "Failed to refresh addresses");
    }
  };

  // Load provinces on mount
  useEffect(() => {
    (async () => {
      try {
        const list = await getJson<any>("/api/locations/provinces");
        // Support either raw array or object shape { provinces: [] }
        const provs = Array.isArray(list) ? list : list?.provinces;
        if (Array.isArray(provs)) setProvinces(provs);
      } catch (_) {
        setProvinces([]);
      }
    })();
  }, []);

  // Load cities when province changes
  useEffect(() => {
    if (!province) {
      setCities([]);
      return;
    }
    (async () => {
      try {
        const list = await getJson<any>(
          `/api/locations/provinces/${encodeURIComponent(province)}/cities`
        );
        const cts = Array.isArray(list) ? list : list?.cities;
        if (Array.isArray(cts)) setCities(cts);
        else setCities([]);
      } catch (_) {
        setCities([]);
      }
    })();
  }, [province]);

  const handleAddAddress = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const formData = new FormData(formEl);
    const label = (formData.get("title") || "").toString().trim();
    const firstName = (formData.get("firstName") || "").toString().trim();
    const lastName = (formData.get("lastName") || "").toString().trim();
    // Street lines removed from new design; using city + label only
    const postal_code = (formData.get("zip") || "").toString().trim();
    const city = (formData.get("city") || "").toString().trim();
    // province selected from controlled state, but also read for safety if we name field
    const provinceValue = (formData.get("province") || province || "")
      .toString()
      .trim();
    const country = (formData.get("country") || "").toString().trim();
    const phone = (formData.get("phone") || "").toString().trim();

    const name = label || `${firstName} ${lastName}`.trim() || "Address";

    try {
      const created = await postJson<Address>("/api/addresses", {
        label,
        name,
        phone,
        line1: label, // fallback store label as line1 for compatibility
        line2: null,
        city,
        province: provinceValue || null,
        state: null, // legacy field no longer used
        postal_code: postal_code || null,
        country: country || "ID",
        is_default: false,
      });
      setAddresses((prev) => [created, ...prev]);
      // Reset the form safely before closing the modal to avoid null refs
      try {
        formEl?.reset();
      } catch {}
      setShowAddModal(false);
      setProvince("");
      setCities([]);
      setError(null);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to save address");
      }
    }
  };

  const handleUpdateAddress = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;
    const formEl = e.currentTarget;
    const formData = new FormData(formEl);
    const label = (formData.get("title") || "").toString().trim();
    const postal_code = (formData.get("zip") || "").toString().trim();
    const city = (formData.get("city") || "").toString().trim();
    const provinceValue = (formData.get("province") || province || "")
      .toString()
      .trim();
    const country = (formData.get("country") || "").toString().trim();
    const phone = (formData.get("phone") || "").toString().trim();

    try {
      const updated = await putJson<Address>(`/api/addresses/${editing.id}`, {
        label,
        name: label || editing.name,
        phone,
        line1: label || editing.line1,
        line2: null,
        city,
        province: provinceValue || null,
        state: null,
        postal_code: postal_code || null,
        country: country || "ID",
        is_default: editing.is_default || false,
      });
      setAddresses((prev) =>
        prev.map((a) => (a.id === updated.id ? { ...a, ...updated } : a))
      );
      try {
        formEl?.reset();
      } catch {}
      setEditing(null);
      setError(null);
      // optional full refresh to avoid stale ordering
      refreshAddresses();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update address");
    }
  };

  return (
    <div className="bg-white min-h-screen flex flex-col pt-16 text-gray-800">
      {/* Navbar */}
      <Navbar />

      {/* Container */}
      <main className="flex flex-1 max-w-7xl mx-auto w-full py-10 px-6 md:px-10 gap-10">
        {/* Sidebar */}
        <aside className="w-1/4 bg-white shadow-sm border border-gray-200 p-6 h-[650px] flex-shrink-0">
          <nav className="space-y-2">
            <SidebarItem
              icon={<FiUser />}
              text="Profile"
              href="/userpage/profile"
            />
            <SidebarItem
              icon={<FiShoppingBag />}
              text="My Orders"
              href="/userpage/orders"
            />
            <SidebarItem
              icon={<FiMapPin />}
              text="My Address"
              href="/userpage/address"
              active
            />
            {/* Payment Method removed (Midtrans to be integrated later) */}
            <div className="border-t border-gray-200 pt-4 mt-4">
              <SidebarItem icon={<FiLogOut />} text="Logout" href="#" danger />
            </div>
          </nav>
        </aside>

        {/* Address Content */}
        <section className="flex-1 space-y-8 min-h-[650px]">
          <div className="bg-white shadow-sm border border-gray-200 p-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-semibold text-gray-900">
                Add New Address
              </h2>
              <button
                onClick={() => setShowAddModal(true)}
                className="bg-black text-white px-5 py-2 hover:bg-gray-800 transition"
              >
                + Add Address
              </button>
            </div>

            <h3 className="text-lg font-medium text-gray-700 mb-4">
              Saved Addresses
            </h3>

            {loading ? (
              <p className="text-gray-500 text-sm">Loading addresses…</p>
            ) : error ? (
              <p className="text-red-600 text-sm">{error}</p>
            ) : addresses.length === 0 ? (
              <p className="text-gray-500 text-sm">
                You don’t have any address yet.
              </p>
            ) : (
              <div className="grid md:grid-cols-2 gap-6">
                {addresses.map((address) => (
                  <motion.div
                    key={address.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border border-gray-200 p-5 hover:shadow-md transition"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h4 className="text-lg font-semibold text-gray-900 mb-2">
                          {address.label || address.name || "Address"}
                        </h4>
                        <p className="text-gray-600 text-sm mb-1">
                          {[
                            address.line1,
                            address.line2,
                            address.city,
                            address.province || address.state,
                            address.postal_code,
                            address.country,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                        <p className="text-gray-500 text-sm">
                          📞 {address.phone || "—"}
                        </p>
                      </div>
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={async () => {
                            // Open edit drawer with prefilled data
                            setEditing(address);
                            setProvince(
                              address.province || address.state || ""
                            );
                          }}
                          className="text-xs px-3 py-1 border border-gray-300 hover:bg-gray-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setConfirmDelete(address)}
                          className="text-xs px-3 py-1 border border-red-300 text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <Footer />

      {/* Drawer Add Address */}
      <AnimatePresence>
        {showAddModal && (
          <>
            {/* Overlay */}
            <motion.div
              className="fixed inset-0 bg-black/50 z-40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
            />

            {/* Panel kanan */}
            <motion.div
              className="fixed top-0 right-0 h-full w-full sm:w-[430px] bg-white z-50 shadow-xl overflow-y-auto"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
            >
              {/* Header */}
              <div className="flex justify-between items-center p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold tracking-wide text-black">
                  ADD NEW ADDRESS
                </h2>
                <button onClick={() => setShowAddModal(false)}>
                  <X size={24} />
                </button>
              </div>

              {/* Form */}
              <div className="p-6 space-y-5 text-black">
                <form onSubmit={handleAddAddress} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Address Title *
                    </label>
                    <input
                      type="text"
                      name="title"
                      placeholder="e.g. Home, Office"
                      required
                      className="w-full border border-black px-3 py-2 text-sm text-black focus:outline-none focus:ring-1 focus:ring-black"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        First Name *
                      </label>
                      <input
                        type="text"
                        name="firstName"
                        required
                        className="w-full border border-black px-3 py-2 text-sm text-black focus:outline-none focus:ring-1 focus:ring-black"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Last Name *
                      </label>
                      <input
                        type="text"
                        name="lastName"
                        required
                        className="w-full border border-black px-3 py-2 text-sm text-black focus:outline-none focus:ring-1 focus:ring-black"
                      />
                    </div>
                  </div>

                  {/* Address lines removed */}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        ZIP Code *
                      </label>
                      <input
                        type="text"
                        name="zip"
                        required
                        className="w-full border border-black px-3 py-2 text-sm text-black focus:outline-none focus:ring-1 focus:ring-black"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Province *
                      </label>
                      <select
                        name="province"
                        value={province}
                        onChange={(e) => setProvince(e.target.value)}
                        required
                        className="w-full border border-black px-3 py-2 text-sm text-black bg-white focus:outline-none focus:ring-1 focus:ring-black"
                      >
                        <option value="">Select province</option>
                        {provinces.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        City *
                      </label>
                      <select
                        name="city"
                        required
                        disabled={!province}
                        className="w-full border border-black px-3 py-2 text-sm text-black bg-white focus:outline-none focus:ring-1 focus:ring-black disabled:bg-gray-100 disabled:text-gray-400"
                      >
                        <option value="">
                          {province ? "Select city" : "Select province first"}
                        </option>
                        {cities.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Country *
                      </label>
                      <select
                        name="country"
                        required
                        className="w-full border border-black px-3 py-2 text-sm text-black bg-white focus:outline-none focus:ring-1 focus:ring-black"
                      >
                        <option value="ID">Indonesia</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      required
                      placeholder="0812-xxxx-xxxx"
                      className="w-full border border-black px-3 py-2 text-sm text-black focus:outline-none focus:ring-1 focus:ring-black"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-black text-white py-2 text-sm tracking-wider hover:bg-gray-900 transition"
                  >
                    SAVE
                  </button>
                </form>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Drawer Edit Address */}
      <AnimatePresence>
        {editing && (
          <>
            {/* Overlay */}
            <motion.div
              className="fixed inset-0 bg-black/50 z-40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditing(null)}
            />

            {/* Panel kanan */}
            <motion.div
              className="fixed top-0 right-0 h-full w-full sm:w-[430px] bg-white z-50 shadow-xl overflow-y-auto"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
            >
              {/* Header */}
              <div className="flex justify-between items-center p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold tracking-wide text-black">
                  EDIT ADDRESS
                </h2>
                <button onClick={() => setEditing(null)}>
                  <X size={24} />
                </button>
              </div>

              {/* Form */}
              <div className="p-6 space-y-5 text-black">
                <form onSubmit={handleUpdateAddress} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Address Title *
                    </label>
                    <input
                      type="text"
                      name="title"
                      defaultValue={editing?.label || editing?.name || ""}
                      required
                      className="w-full border border-black px-3 py-2 text-sm text-black focus:outline-none focus:ring-1 focus:ring-black"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        ZIP Code *
                      </label>
                      <input
                        type="text"
                        name="zip"
                        defaultValue={editing?.postal_code || ""}
                        required
                        className="w-full border border-black px-3 py-2 text-sm text-black focus:outline-none focus:ring-1 focus:ring-black"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Province *
                      </label>
                      <select
                        name="province"
                        value={province}
                        onChange={(e) => setProvince(e.target.value)}
                        required
                        className="w-full border border-black px-3 py-2 text-sm text-black bg-white focus:outline-none focus:ring-1 focus:ring-black"
                      >
                        <option value="">Select province</option>
                        {provinces.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        City *
                      </label>
                      <select
                        name="city"
                        defaultValue={editing?.city || ""}
                        required
                        disabled={!province}
                        className="w-full border border-black px-3 py-2 text-sm text-black bg-white focus:outline-none focus:ring-1 focus:ring-black disabled:bg-gray-100 disabled:text-gray-400"
                      >
                        <option value="">
                          {province ? "Select city" : "Select province first"}
                        </option>
                        {cities.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Country *
                      </label>
                      <select
                        name="country"
                        defaultValue={editing?.country || "ID"}
                        required
                        className="w-full border border-black px-3 py-2 text-sm text-black bg-white focus:outline-none focus:ring-1 focus:ring-black"
                      >
                        <option value="ID">Indonesia</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      defaultValue={editing?.phone || ""}
                      required
                      placeholder="0812-xxxx-xxxx"
                      className="w-full border border-black px-3 py-2 text-sm text-black focus:outline-none focus:ring-1 focus:ring-black"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-black text-white py-2 text-sm tracking-wider hover:bg-gray-900 transition"
                  >
                    UPDATE
                  </button>
                </form>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Delete confirmation modal */}
      <AnimatePresence>
        {confirmDelete && (
          <>
            <motion.div
              className="fixed inset-0 bg-black/50 z-40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmDelete(null)}
            />
            <motion.div
              className="fixed inset-0 z-50 flex items-center justify-center p-6"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
            >
              <div className="bg-white w-full max-w-sm p-6 shadow-xl">
                <h3 className="text-lg font-semibold mb-2">Delete address?</h3>
                <p className="text-sm text-gray-600 mb-4">
                  This action cannot be undone.
                </p>
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setConfirmDelete(null)}
                    className="px-4 py-2 text-sm border border-gray-300 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await delJson(`/api/addresses/${confirmDelete.id}`);
                        // Remove locally then refetch authoritative list
                        setAddresses((prev) =>
                          prev.filter((a) => a.id !== confirmDelete.id)
                        );
                        refreshAddresses();
                      } catch {}
                      setConfirmDelete(null);
                    }}
                    className="px-4 py-2 text-sm bg-red-600 text-white hover:bg-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---- SidebarItem Component ---- */
function SidebarItem({
  icon,
  text,
  href,
  active = false,
  danger = false,
}: {
  icon: React.ReactNode;
  text: string;
  href: string;
  active?: boolean;
  danger?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center w-full gap-3 py-2.5 px-4 transition-all duration-300 group relative overflow-hidden ${
        active
          ? "bg-gray-900 text-white font-medium"
          : danger
          ? "text-red-600 hover:bg-red-50"
          : "text-gray-700 hover:text-gray-900 hover:bg-gray-50"
      }`}
    >
      <span className="text-lg">{icon}</span>
      <span className="font-medium text-sm tracking-wide">{text}</span>
    </Link>
  );
}
