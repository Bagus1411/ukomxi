"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import OtpModal from "./otpmodal";
import { postJson, setToken, getJson } from "@/app/lib/api";
import { getCaptchaToken, renderRecaptchaCheckbox } from "@/app/lib/captcha";

interface RegisterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function RegisterDrawer({
  isOpen,
  onClose,
}: RegisterDrawerProps) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [email, setEmail] = useState<string>("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [registerDevOtp, setRegisterDevOtp] = useState<string>("");
  const [phoneOtpOpen, setPhoneOtpOpen] = useState(false);
  const [phoneDevOtp, setPhoneDevOtp] = useState<string>("");
  const [captchaSiteKey, setCaptchaSiteKey] = useState<string>("");
  const [captchaMode, setCaptchaMode] = useState<string>("v3");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const captchaWidgetIdRef = useRef<number | null>(null);
  const captchaContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    getJson<{ captcha_site_key?: string; captcha_mode?: string }>(
      "/api/auth/config"
    )
      .then((cfg) => {
        if (cfg?.captcha_site_key) setCaptchaSiteKey(cfg.captcha_site_key);
        if (cfg?.captcha_mode) setCaptchaMode(cfg.captcha_mode);
      })
      .catch(() => {});
  }, []);

  // Render v2 checkbox when mode demands it
  useEffect(() => {
    if (!isOpen) return;
    if (captchaMode !== "v2_checkbox") return;
    if (!captchaSiteKey) return;
    if (!captchaContainerRef.current) return;
    renderRecaptchaCheckbox(
      captchaContainerRef.current,
      captchaSiteKey,
      (tok) => {
        setCaptchaToken(tok);
      }
    ).then((id) => {
      captchaWidgetIdRef.current = id ?? null;
    });
  }, [isOpen, captchaMode, captchaSiteKey]);

  async function handleRegister() {
    try {
      if (captchaSiteKey && captchaMode === "v2_checkbox" && !captchaToken) {
        return; // require captcha solved before action
      }
      let captcha_token: string | null = null;
      if (captchaSiteKey) {
        if (captchaMode === "v2_checkbox") {
          captcha_token = captchaToken;
        } else {
          captcha_token = await getCaptchaToken(captchaSiteKey, "register");
        }
      }
      const data = await postJson(`/api/auth/register`, {
        name: `${firstName} ${lastName}`.trim(),
        email,
        phone,
        birthdate,
        password,
        password_confirmation: confirm,
        ...(captcha_token ? { captcha_token } : {}),
      });
      if ((data as any)?.dev_otp)
        setRegisterDevOtp(String((data as any).dev_otp));
      setOtpOpen(true);
    } catch (e) {
      console.error(e);
      // Reset checkbox on failure for a fresh token
      try {
        if (
          captchaMode === "v2_checkbox" &&
          captchaWidgetIdRef.current != null
        ) {
          (window as any).grecaptcha?.reset(captchaWidgetIdRef.current);
          setCaptchaToken(null);
        }
      } catch {}
    }
  }

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Overlay */}
            <motion.div
              className="fixed inset-0 bg-black/50 z-40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />

            {/* Drawer */}
            <motion.div
              className="fixed top-0 right-0 h-full w-full sm:w-[450px] bg-white z-50 shadow-xl text-black overflow-y-auto"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
            >
              {/* Header */}
              <div className="flex justify-between items-center p-6 border-b">
                <h2 className="text-xl font-semibold tracking-wide">
                  CREATE YOUR ACCOUNT
                </h2>
                <button onClick={onClose}>
                  <X size={24} />
                </button>
              </div>

              {/* Form */}
              <div className="p-6 space-y-5 text-sm">
                <p className="text-gray-900 mb-4">
                  <strong>
                    Enjoy a more personalized purchase experience.
                  </strong>
                </p>

                <div>
                  <label className="block font-medium mb-1">First Name *</label>
                  <input
                    type="text"
                    placeholder="Insert First Name"
                    className="w-full border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-black"
                    value={firstName}
                    onChange={(e) => {
                      // Hanya huruf dan spasi (unicode) untuk nama depan
                      const v = e.target.value.replace(/[^\p{L}\s]/gu, "");
                      setFirstName(v);
                    }}
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">Last Name *</label>
                  <input
                    type="text"
                    placeholder="Insert Last name"
                    className="w-full border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-black"
                    value={lastName}
                    onChange={(e) => {
                      // Hanya huruf dan spasi untuk nama belakang
                      const v = e.target.value.replace(/[^\p{L}\s]/gu, "");
                      setLastName(v);
                    }}
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">Phone *</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    pattern="^[0-9]+$"
                    placeholder="Example: 9234567890"
                    className="w-full border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-black"
                    value={phone}
                    onChange={(e) => {
                      // Hanya angka untuk nomor telepon
                      const v = e.target.value.replace(/[^0-9]/g, "");
                      setPhone(v);
                    }}
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">Birth date *</label>
                  <input
                    type="date"
                    className="w-full border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-black"
                    value={birthdate}
                    onChange={(e) => setBirthdate(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">Email *</label>
                  <input
                    type="email"
                    placeholder="Ex:Sigma@gmail.com"
                    className="w-full border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-black"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">
                    Confirm Email *
                  </label>
                  <input
                    type="email"
                    className="w-full border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">Password *</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      className="w-full border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-black"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <span
                      className="absolute right-3 top-2.5 cursor-pointer text-gray-400"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      👁️
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block font-medium mb-1">
                    Confirm Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirm ? "text" : "password"}
                      className="w-full border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-black"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                    />
                    <span
                      className="absolute right-3 top-2.5 cursor-pointer text-gray-400"
                      onClick={() => setShowConfirm(!showConfirm)}
                    >
                      👁️
                    </span>
                  </div>
                </div>

                {/* Checkbox Privacy Policy */}
                <div className="pt-4 border-t">
                  <label className="flex items-start space-x-2 text-gray-700 text-xs sm:text-sm">
                    <input type="checkbox" className="mt-1 accent-black" />
                    <span>
                      I confirm that I am over 18 years old and I have read and
                      accept the{" "}
                      <a href="#" className="underline hover:text-black">
                        Privacy Policy
                      </a>{" "}
                      and{" "}
                      <a href="#" className="underline hover:text-black">
                        Terms of Service
                      </a>
                      .
                    </span>
                  </label>

                  <label className="flex items-start space-x-2 mt-3 text-gray-700 text-xs sm:text-sm">
                    <input type="checkbox" className="mt-1 accent-black" />
                    <span>
                      I agree to receive marketing communications and special
                      offers from this store.
                    </span>
                  </label>
                </div>

                {captchaSiteKey && captchaMode === "v2_checkbox" && (
                  <div className="mb-4">
                    <div
                      ref={captchaContainerRef}
                      className="flex justify-center"
                    />
                  </div>
                )}
                <button
                  className="w-full bg-black text-white py-2 mt-6 text-sm tracking-wider hover:bg-gray-900 transition"
                  onClick={handleRegister}
                  disabled={
                    !!captchaSiteKey &&
                    captchaMode === "v2_checkbox" &&
                    !captchaToken
                  }
                >
                  CREATE ACCOUNT
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* OTP Modal */}
      <OtpModal
        isOpen={otpOpen}
        email={email || null}
        requestUrl="/api/auth/register/request"
        verifyUrl="/api/auth/register/verify"
        autoRequest={false}
        initialCode={registerDevOtp || undefined}
        onClose={() => setOtpOpen(false)}
        onVerified={(data) => {
          // If backend requires phone verification next, open phone OTP modal
          if (data?.status === "phone_otp_required") {
            if (data?.dev_otp) setPhoneDevOtp(String(data.dev_otp));
            setPhoneOtpOpen(true);
            return;
          }
          // Otherwise, handle token and close
          if (data && data.token) setToken(data.token);
          try {
            router.push("/");
          } catch {}
          onClose();
        }}
      />

      {/* Phone OTP Modal (after email verified) */}
      <OtpModal
        isOpen={phoneOtpOpen}
        email={email || null}
        requestUrl="/api/auth/phone/request"
        verifyUrl="/api/auth/phone/verify"
        autoRequest={true}
        initialCode={phoneDevOtp || undefined}
        extraBody={{ phone }}
        onClose={() => setPhoneOtpOpen(false)}
        onVerified={(data) => {
          if (data && data.token) setToken(data.token);
          try {
            router.push("/");
          } catch {}
          onClose();
        }}
      />
    </>
  );
}
