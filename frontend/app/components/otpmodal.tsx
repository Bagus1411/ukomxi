"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { postJson } from "@/app/lib/api";

export default function OtpModal({
  isOpen,
  email,
  onClose,
  onVerified,
  requestUrl,
  verifyUrl,
  autoRequest = true,
  extraBody,
  initialCode,
}: {
  isOpen: boolean;
  email: string | null;
  onClose: () => void;
  onVerified: (result?: any) => void;
  requestUrl?: string;
  verifyUrl?: string;
  autoRequest?: boolean;
  extraBody?: Record<string, any>;
  initialCode?: string;
}) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function requestOtp() {
    if (!email) return;
    setLoading(true);
    setError(null);
    try {
      await postJson(requestUrl || "/api/otp/request", {
        email,
        ...(extraBody || {}),
      });
      setInfo("OTP has been sent to your email");
    } catch (e: any) {
      setError(e.message || "Failed to request OTP");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp() {
    if (!email || code.length < 4) return;
    setLoading(true);
    setError(null);
    try {
      const data = await postJson(verifyUrl || "/api/otp/verify", {
        email,
        code,
        ...(extraBody || {}),
      });
      onVerified(data);
      onClose();
    } catch (e: any) {
      setError(e.message || "Verification failed");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isOpen && email) {
      if (initialCode && initialCode.length >= 4) {
        setCode(initialCode);
      } else if (autoRequest) {
        requestOtp();
      }
    } else {
      setCode("");
      setError(null);
      setInfo(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, email]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/50 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed top-0 right-0 h-full w-full sm:w-[420px] bg-white z-50 shadow-xl text-black"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
          >
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="text-lg font-semibold">Enter OTP</h3>
              <button onClick={onClose} aria-label="Close">
                <X size={22} />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <p>
                We sent a verification code to{" "}
                <span className="font-medium">{email}</span>. Please enter it to
                continue.
              </p>
              <input
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))
                }
                placeholder="6-digit code"
                className="w-full border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-black"
              />
              {error && <div className="text-red-600 text-xs">{error}</div>}
              {info && <div className="text-green-600 text-xs">{info}</div>}
              <div className="flex gap-3">
                <button
                  onClick={verifyOtp}
                  disabled={loading || code.length < 4}
                  className="flex-1 bg-black text-white py-2 disabled:opacity-60"
                >
                  Verify
                </button>
                <button
                  onClick={requestOtp}
                  disabled={loading}
                  className="px-4 border border-black"
                >
                  Resend
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
