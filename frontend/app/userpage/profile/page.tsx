"use client";
import Link from "next/link";
import {
  FiUser,
  FiLogOut,
  FiShoppingBag,
  FiRotateCcw,
  FiMapPin,
  FiCreditCard,
} from "react-icons/fi";
import Navbar from "@/app/components/navbar";
import Footer from "@/app/components/footer";
import { useEffect, useState } from "react";
import { getJson, putJson } from "@/app/lib/api";

type Me = {
  name: string;
  email: string;
  avatar?: string | null;
  phone?: string | null;
  birthdate?: string | null; // ISO date
  created_at?: string;
};

export default function ProfilePage() {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [editing, setEditing] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    getJson<Me>("/api/auth/me")
      .then((data) => {
        if (mounted) setMe(data);
      })
      .catch(() => {
        if (mounted) setMe(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) return null;

  if (!me) {
    return (
      <div className="bg-white min-h-screen flex flex-col pt-16 text-gray-800">
        <Navbar />
        <main className="flex-1 max-w-3xl mx-auto w-full py-12 px-6 text-center">
          <h1 className="text-2xl font-semibold mb-2">Sign in required</h1>
          <p className="text-gray-600 mb-6">
            You need to login to access your profile and orders. You can still
            browse the catalog.
          </p>
          <a
            href="/"
            className="inline-block bg-black text-white px-6 py-2 text-sm tracking-wider hover:bg-gray-900"
          >
            Go to Catalog
          </a>
        </main>
        <Footer />
      </div>
    );
  }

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
              active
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
            />
            {/* Payment Method removed (we'll use Midtrans later) */}
            <div className="border-t border-gray-200 pt-4 mt-4">
              <SidebarItem icon={<FiLogOut />} text="Logout" href="#" danger />
            </div>
          </nav>
        </aside>

        {/* Profile Content */}
        <section className="flex-1 space-y-8 min-h-[650px]">
          {/* Foto Profil */}
          <div className="bg-white shadow-sm border border-gray-200 ring-1 ring-gray-50 hover:ring-gray-100 p-8 flex items-center gap-6 hover:shadow-md transition-shadow duration-300">
            <img
              src={me.avatar || "https://i.pravatar.cc/150?img=11"}
              alt="Profile"
              className="w-28 h-28 rounded-full object-cover border-4 border-gray-100"
            />
            <div>
              <h2 className="text-2xl font-semibold text-gray-900">
                {me.name}
              </h2>
              <p className="text-gray-500 text-sm">{me.email}</p>
              <p className="text-gray-500 text-sm">
                Joined:{" "}
                {me.created_at
                  ? new Date(me.created_at).toLocaleDateString()
                  : "—"}
              </p>
            </div>
          </div>

          {/* Informasi Pribadi */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 ring-1 ring-gray-50 hover:ring-gray-100 p-8 hover:shadow-md transition-shadow duration-300">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-900 tracking-wide">
                Personal Info
              </h3>
              {!editing ? (
                <button
                  onClick={() => {
                    setEditing(true);
                    setError(null);
                  }}
                  className="text-red-600 hover:text-red-800 transition font-medium text-sm"
                >
                  Edit
                </button>
              ) : (
                <button
                  onClick={() => {
                    setEditing(false);
                    setError(null);
                  }}
                  className="text-gray-600 hover:text-gray-800 transition font-medium text-sm"
                >
                  Cancel
                </button>
              )}
            </div>
            {!editing ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-gray-700">
                <InfoItem label="Name" value={me.name || "—"} />
                <InfoItem label="Email" value={me.email || "—"} />
                <InfoItem label="Phone" value={me.phone || "—"} />
                <InfoItem
                  label="Birth Date"
                  value={
                    me.birthdate
                      ? new Date(me.birthdate).toLocaleDateString()
                      : "—"
                  }
                />
                <InfoItem label="Avatar URL" value={me.avatar || "—"} />
              </div>
            ) : (
              <ProfileForm
                me={me}
                saving={saving}
                error={error}
                onSave={async (payload) => {
                  try {
                    setSaving(true);
                    setError(null);
                    const updated = await putJson<Me>(
                      "/api/auth/profile",
                      payload
                    );
                    setMe(updated);
                    setEditing(false);
                  } catch (e: any) {
                    setError(e?.message || "Failed to save profile");
                  } finally {
                    setSaving(false);
                  }
                }}
              />
            )}
          </div>

          {/* Ubah Password (placeholder) */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 ring-1 ring-gray-50 hover:ring-gray-100 p-8 hover:shadow-md transition-shadow duration-300">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900 tracking-wide">
                Change Password
              </h3>
            </div>
            <p className="text-gray-600 mb-5 text-sm leading-relaxed">
              You can update your password anytime to keep your account secure.
            </p>
            <button className="bg-gray-900 text-white px-6 py-2 rounded-full hover:bg-red-600 transition-all duration-300">
              Change Password
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <Footer />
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
      className={`flex items-center w-full gap-3 py-2.5 px-4 rounded-lg transition-all duration-300 group relative overflow-hidden ${
        active
          ? "bg-gray-900 text-white font-medium"
          : danger
          ? "text-red-600 hover:bg-red-50"
          : "text-gray-700 hover:text-gray-900 hover:bg-gray-50"
      }`}
    >
      <span className="text-lg">{icon}</span>
      <span className="font-medium text-sm tracking-wide">{text}</span>

      {/* Garis animasi di bawah saat hover */}
      {!active && !danger && (
        <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-gray-900 transition-all duration-300 group-hover:w-full"></span>
      )}
    </Link>
  );
}

/* ---- InfoItem Component ---- */
function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-1">
        {label}
      </p>
      <p className="text-base font-medium text-gray-800">{value}</p>
    </div>
  );
}

function ProfileForm({
  me,
  saving,
  error,
  onSave,
}: {
  me: Me;
  saving: boolean;
  error: string | null;
  onSave: (payload: Partial<Me>) => Promise<void>;
}) {
  const [name, setName] = useState(me.name || "");
  const [phone, setPhone] = useState(me.phone || "");
  const [birthdate, setBirthdate] = useState(
    me.birthdate ? me.birthdate.substring(0, 10) : ""
  );
  const [avatar, setAvatar] = useState(me.avatar || "");

  return (
    <form
      className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-gray-700"
      onSubmit={async (e) => {
        e.preventDefault();
        await onSave({
          name,
          phone,
          birthdate: birthdate || undefined,
          avatar,
        });
      }}
    >
      <div className="sm:col-span-2">
        <label className="block text-xs uppercase tracking-wide text-gray-500 font-semibold mb-1">
          Full Name
        </label>
        <input
          type="text"
          className="w-full border border-gray-300 px-3 py-2"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div>
        <label className="block text-xs uppercase tracking-wide text-gray-500 font-semibold mb-1">
          Phone
        </label>
        <input
          type="tel"
          className="w-full border border-gray-300 px-3 py-2"
          value={phone || ""}
          onChange={(e) => setPhone(e.target.value)}
        />
      </div>
      <div>
        <label className="block text-xs uppercase tracking-wide text-gray-500 font-semibold mb-1">
          Birth Date
        </label>
        <input
          type="date"
          className="w-full border border-gray-300 px-3 py-2"
          value={birthdate}
          onChange={(e) => setBirthdate(e.target.value)}
        />
      </div>
      <div className="sm:col-span-2">
        <label className="block text-xs uppercase tracking-wide text-gray-500 font-semibold mb-1">
          Avatar URL
        </label>
        <input
          type="url"
          className="w-full border border-gray-300 px-3 py-2"
          value={avatar || ""}
          onChange={(e) => setAvatar(e.target.value)}
        />
      </div>
      {error && (
        <div className="sm:col-span-2 text-sm text-red-600">{error}</div>
      )}
      <div className="sm:col-span-2">
        <button
          type="submit"
          className="bg-black text-white px-6 py-2 disabled:opacity-50"
          disabled={saving}
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
