"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { LogOut, CreditCard, MapPin, Package } from "lucide-react";

type Props = {
  isOpen: boolean;
  user: { username: string; email: string; photo: string } | null;
  onLogout: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
};

export default function ProfilePopup({
  isOpen,
  user,
  onLogout,
  onMouseEnter,
  onMouseLeave,
}: Props) {
  if (!isOpen || !user) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className="absolute right-0 mt-3 w-72 bg-white/85 backdrop-blur-sm text-black shadow-2xl rounded-2xl p-5 border border-white/30 z-50"
    >
      <div className="flex items-center gap-4 pb-4 border-b">
        <img
          src={user.photo}
          alt="Profile"
          className="w-12 h-12 rounded-full object-cover border"
        />
        <div>
          <p className="font-semibold text-gray-900 text-sm">{user.username}</p>
          <p className="text-gray-500 text-xs">{user.email}</p>
        </div>
      </div>

      <div className="pt-4">
        <div className="grid grid-cols-3 gap-3 text-center">
          <Link
            href="/userpage/orders"
            className="text-xs text-gray-700 hover:text-black"
          >
            <div className="mx-auto w-10 h-10 flex items-center justify-center rounded-full bg-gray-100">
              <Package size={16} />
            </div>
            <div className="mt-2">Orders</div>
          </Link>

          <Link
            href="/userpage/address"
            className="text-xs text-gray-700 hover:text-black"
          >
            <div className="mx-auto w-10 h-10 flex items-center justify-center rounded-full bg-gray-100">
              <MapPin size={16} />
            </div>
            <div className="mt-2">Addresses</div>
          </Link>

          <Link
            href="/userpage/payment"
            className="text-xs text-gray-700 hover:text-black"
          >
            <div className="mx-auto w-10 h-10 flex items-center justify-center rounded-full bg-gray-100">
              <CreditCard size={16} />
            </div>
            <div className="mt-2">Payment</div>
          </Link>
        </div>

        <div className="mt-4">
          <Link
            href="/userpage/profile"
            className="block w-full text-sm text-gray-700 hover:text-black transition text-center py-2 rounded-md"
          >
            Manage Account
          </Link>

          <button
            onClick={onLogout}
            className="mt-2 w-full bg-black text-white text-sm py-2 rounded-full hover:bg-red-600 transition flex items-center justify-center gap-2"
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </div>
    </motion.div>
  );
}
