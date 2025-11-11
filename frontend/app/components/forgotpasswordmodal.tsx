"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { postJson, setToken } from "@/app/lib/api";

interface ForgotPasswordModalProps {
  isOpen: boolean;
  initialEmail?: string;
  onClose: () => void;
  onSuccess?: (data?: any) => void;
}

export default function ForgotPasswordModal({
  isOpen,
  initialEmail = "",
  onClose,
  onSuccess,
}: ForgotPasswordModalProps) {
  const [step, setStep] = useState<"email" | "otp" | "reset">("email");
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [devOtp, setDevOtp] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep("email");
      setOtp("");
      setPassword("");
      setConfirm("");
      setError(null);
      setInfo(null);
      setDevOtp(null);
      if (initialEmail) setEmail(initialEmail);
    }
  }, [isOpen, initialEmail]);

  async function requestOtp() {
    if (!email) return;
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      const res = await postJson("/api/auth/forgot/request", { email });
      if (res?.dev_otp) setDevOtp(String(res.dev_otp));
      setInfo("OTP sent to your email.");
      setStep("otp");
    } catch (e: any) {
      setError(e.message || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtpAdvance() {
    if (!email) return;
    if (otp.length < 4 && devOtp && devOtp.length >= 4) {
      // Use dev OTP when provided (debug mode)
      setOtp(devOtp);
    }
    if (otp.length < 4) return; // still insufficient
    // Proceed to password step; final submit will verify against backend
    setStep("reset");
  }

  async function submitReset() {
    if (!email || otp.length < 4) return;
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      const res = await postJson("/api/auth/forgot/verify", {
        email,
        code: otp,
        password,
        password_confirmation: confirm,
      });
      if (res?.token) setToken(res.token);
      if (onSuccess) onSuccess(res);
      onClose();
    } catch (e: any) {
      setError(e.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  }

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
            className="fixed top-0 right-0 h-full w-full sm:w-[430px] bg-white z-50 shadow-xl overflow-y-auto text-black"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
          >
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-semibold tracking-wide">
                Forgot Password
              </h2>
              <button onClick={onClose} aria-label="Close">
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-5 text-sm">
              {step === "email" && (
                <>
                  <p className="text-gray-700">
                    Enter your email to receive a verification code.
                  </p>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-black"
                  />
                  <button
                    onClick={requestOtp}
                    disabled={loading || !email}
                    className="w-full bg-black text-white py-2 disabled:opacity-60"
                  >
                    Send Code
                  </button>
                </>
              )}

              {step === "otp" && (
                <>
                  <p className="text-gray-700">
                    Check your email and enter the OTP below.
                  </p>
                  <input
                    value={otp || devOtp || ""}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))
                    }
                    placeholder="6-digit code"
                    className="w-full border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-black"
                  />
                  <div className="flex gap-3">
                    <button
                      onClick={verifyOtpAdvance}
                      disabled={
                        loading ||
                        (otp.length < 4 && !(devOtp && devOtp.length >= 4))
                      }
                      className="flex-1 bg-black text-white py-2 disabled:opacity-60"
                    >
                      Continue
                    </button>
                    <button
                      onClick={requestOtp}
                      disabled={loading}
                      className="px-4 border border-black"
                    >
                      Resend
                    </button>
                  </div>
                </>
              )}

              {step === "reset" && (
                <>
                  <p className="text-gray-700">
                    Enter a new password for your account.
                  </p>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPwd ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        className="w-full border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-black"
                      />
                      <button
                        type="button"
                        aria-label={showPwd ? "Hide password" : "Show password"}
                        onClick={() => setShowPwd((v) => !v)}
                        className="absolute right-3 top-2.5 text-gray-400 hover:text-black text-xs"
                      >
                        {showPwd ? "🙈" : "👁️"}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirm ? "text" : "password"}
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        placeholder="Repeat password"
                        className="w-full border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-black"
                      />
                      <button
                        type="button"
                        aria-label={
                          showConfirm ? "Hide password" : "Show password"
                        }
                        onClick={() => setShowConfirm((v) => !v)}
                        className="absolute right-3 top-2.5 text-gray-400 hover:text-black text-xs"
                      >
                        {showConfirm ? "🙈" : "👁️"}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <button
                      onClick={submitReset}
                      disabled={
                        loading ||
                        otp.length < 4 ||
                        password.length < 8 ||
                        password !== confirm
                      }
                      className="w-full bg-black text-white py-2 disabled:opacity-60"
                    >
                      Reset & Login
                    </button>
                    {password.length > 0 && password.length < 8 && (
                      <p className="text-xs text-gray-500">
                        Password minimal 8 karakter.
                      </p>
                    )}
                    {password.length >= 8 && password !== confirm && (
                      <p className="text-xs text-gray-500">
                        Konfirmasi password belum cocok.
                      </p>
                    )}
                    {otp.length < 4 && (
                      <p className="text-xs text-gray-500">
                        Kode OTP belum tervalidasi.
                      </p>
                    )}
                  </div>
                </>
              )}

              {error && <div className="text-red-600 text-xs">{error}</div>}
              {info && <div className="text-green-600 text-xs">{info}</div>}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
