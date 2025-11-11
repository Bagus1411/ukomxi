"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import RegisterDrawer from "./registerdrawer";
// Use absolute import to ensure TypeScript resolver picks up the file even if relative path caching fails
import ForgotPasswordModal from "@/app/components/forgotpasswordmodal";
import OtpModal from "./otpmodal";
import { getJson, postJson, setToken } from "@/app/lib/api";
import { getCaptchaToken, renderRecaptchaCheckbox } from "@/app/lib/captcha";
import { loadGoogleScript } from "@/app/lib/google";

interface LoginDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LoginDrawer({ isOpen, onClose }: LoginDrawerProps) {
  const router = useRouter();
  const search = useSearchParams();
  const nextPath = search?.get("next") || "/";
  const [showRegister, setShowRegister] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [googleOtpOpen, setGoogleOtpOpen] = useState(false);
  const [email, setEmail] = useState<string>("");
  const [googleEmail, setGoogleEmail] = useState<string>("");
  const [loginDevOtp, setLoginDevOtp] = useState<string>("");
  const [googleDevOtp, setGoogleDevOtp] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [forgotOpen, setForgotOpen] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  const handleCreateAccount = () => {
    onClose(); // tutup login dulu
    setTimeout(() => setShowRegister(true), 300); // buka register dengan delay biar smooth
  };

  const envGoogleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
  const [serverGoogleClientId, setServerGoogleClientId] = useState<string>("");
  const [captchaSiteKey, setCaptchaSiteKey] = useState<string>("");
  const [captchaMode, setCaptchaMode] = useState<string>("v3");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const captchaWidgetIdRef = useRef<number | null>(null);
  const captchaContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Fetch google client id from backend if not provided via env
    getJson<{
      google_client_id?: string;
      captcha_site_key?: string;
      captcha_mode?: string;
    }>("/api/auth/config")
      .then((cfg) => {
        if (!envGoogleClientId && cfg?.google_client_id)
          setServerGoogleClientId(cfg.google_client_id);
        if (cfg?.captcha_site_key) setCaptchaSiteKey(cfg.captcha_site_key);
        if (cfg?.captcha_mode) setCaptchaMode(cfg.captcha_mode);
      })
      .catch(() => {});
  }, [envGoogleClientId]);

  const googleClientId = envGoogleClientId || serverGoogleClientId;

  useEffect(() => {
    async function setupGsi() {
      if (!isOpen || !googleClientId || !googleBtnRef.current) return;
      await loadGoogleScript();
      const onCredential = async (response: any) => {
        const idToken = response?.credential;
        if (!idToken) return;
        try {
          let captcha_token: string | null = null;
          if (captchaSiteKey) {
            if (captchaMode === "v2_checkbox") {
              captcha_token = captchaToken; // require user-solved token
              if (!captcha_token) return; // block until solved
            } else {
              captcha_token = await getCaptchaToken(
                captchaSiteKey,
                "google_login"
              );
            }
          }
          const data = await postJson(`/api/auth/google/idtoken`, {
            id_token: idToken,
            ...(captcha_token ? { captcha_token } : {}),
          });
          if (data?.status === "otp_sent" && data?.email) {
            setGoogleEmail(data.email);
            if (data?.dev_otp) setGoogleDevOtp(String(data.dev_otp));
            setGoogleOtpOpen(true);
          } else if (data && data.token) {
            setToken(data.token);
            onClose();
          }
        } catch (e) {
          console.error(e);
        }
      };
      try {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: onCredential,
          ux_mode: "popup",
        });
        googleBtnRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: "outline",
          size: "large",
          text: "signin_with",
          width: 320,
        } as any);
      } catch (e) {
        console.error(e);
      }
    }
    setupGsi();
  }, [isOpen, googleClientId, captchaMode, captchaToken, captchaSiteKey]);

  // Render visible captcha when open (v2 checkbox mode)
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

  async function handleLogin() {
    setLoginError(null);
    if (!email || !password) {
      setLoginError("Email dan password wajib diisi.");
      return;
    }
    if (captchaSiteKey && captchaMode === "v2_checkbox" && !captchaToken) {
      setLoginError("Silakan selesaikan CAPTCHA terlebih dahulu.");
      return;
    }
    setLoginLoading(true);
    try {
      let captcha_token: string | null = null;
      if (captchaSiteKey) {
        if (captchaMode === "v2_checkbox") {
          captcha_token = captchaToken;
        } else {
          captcha_token = await getCaptchaToken(captchaSiteKey, "login");
        }
      }
      const data = await postJson(`/api/auth/login`, {
        email,
        password,
        ...(captcha_token ? { captcha_token } : {}),
      });
      // Server sends OTP; open verify modal without auto requesting again
      if (data?.dev_otp) setLoginDevOtp(String(data.dev_otp));
      setOtpOpen(true);
    } catch (e: any) {
      setLoginError(
        e?.message ||
          "Login gagal. Periksa email/password atau gunakan Forgot Password."
      );
      // Reset checkbox so user can solve again for a fresh token
      try {
        if (
          captchaMode === "v2_checkbox" &&
          captchaWidgetIdRef.current != null
        ) {
          (window as any).grecaptcha?.reset(captchaWidgetIdRef.current);
          setCaptchaToken(null);
        }
      } catch {}
    } finally {
      setLoginLoading(false);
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

            {/* Panel kanan */}
            <motion.div
              className="fixed top-0 right-0 h-full w-full sm:w-[430px] bg-white z-50 shadow-xl overflow-y-auto"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
            >
              {/* Header */}
              <div className="flex justify-between items-center p-6 border-b">
                <h2 className="text-xl font-semibold tracking-wide text-black">
                  LOGIN
                </h2>
                <button onClick={onClose}>
                  <X size={24} />
                </button>
              </div>

              {/* Form */}
              <div className="p-6 space-y-5">
                <p className="text-sm text-gray-900">
                  If you are already registered, please login.
                </p>

                <div>
                  <label className="block text-sm font-medium mb-1 text-black">
                    Email *
                  </label>
                  <input
                    type="email"
                    placeholder="Input Email"
                    className="w-full border border-gray-300 px-3 py-2 text-sm text-black focus:outline-none focus:ring-1 focus:ring-black"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1 text-black">
                    Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showPwd ? "text" : "password"}
                      placeholder="Input Password"
                      className="w-full border border-gray-300 px-3 py-2 text-sm text-black focus:outline-none focus:ring-1 focus:ring-black"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      aria-label={showPwd ? "Hide password" : "Show password"}
                      onClick={() => setShowPwd((v) => !v)}
                      className="absolute right-3 top-2.5 text-gray-400 hover:text-black cursor-pointer text-xs"
                    >
                      {showPwd ? "🙈" : "👁️"}
                    </button>
                  </div>
                </div>

                <div className="flex justify-between items-center text-sm">
                  <label className="flex items-center space-x-2">
                    <input type="checkbox" className="accent-black" />
                    <span className="text-black">Remember me</span>
                  </label>
                  <button
                    className="text-gray-700 hover:text-black underline"
                    onClick={() => {
                      onClose();
                      setTimeout(() => setForgotOpen(true), 250);
                    }}
                  >
                    Forgot password?
                  </button>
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
                  className="w-full bg-black text-white py-2 text-sm tracking-wider hover:bg-gray-900 transition disabled:opacity-60"
                  disabled={
                    loginLoading ||
                    (!!captchaSiteKey &&
                      captchaMode === "v2_checkbox" &&
                      !captchaToken)
                  }
                  onClick={handleLogin}
                >
                  {loginLoading ? "Processing…" : "LOGIN"}
                </button>
                {loginError && (
                  <p className="text-xs text-red-600 mt-1">{loginError}</p>
                )}
                {/* Divider with small 'or' */}
                <div className="relative my-5 text-center">
                  <hr className="border-gray-300" />
                  <span className="absolute left-1/2 -translate-x-1/2 -top-3 bg-white px-2 text-xs text-gray-500">
                    or
                  </span>
                </div>

                {/* Google Sign-In (official button) */}
                {googleClientId ? (
                  <div ref={googleBtnRef} className="flex justify-center" />
                ) : (
                  <div className="w-full border border-gray-300 py-2 text-sm text-center text-gray-500">
                    Loading Google Sign-In…
                  </div>
                )}

                <hr className="my-6 border-black" />

                <div className="text-black">
                  <p className="text-sm font-semibold mb-3">
                    Not registered yet?{" "}
                    <span className="font-normal">
                      Create an account and get exclusive benefits.
                    </span>
                  </p>
                  <ul className="text-sm text-black mb-4 space-y-1">
                    <li>• Access to exclusive offers and special events</li>
                    <li>• Faster Checkout</li>
                    <li>• Birthday Treats</li>
                    <li>• Order History Tracking</li>
                  </ul>

                  <button
                    onClick={handleCreateAccount}
                    className="w-full border border-black py-2 text-sm font-medium tracking-wider hover:bg-black hover:text-white transition"
                  >
                    CREATE YOUR ACCOUNT
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ✅ Render Register Drawer */}
      <RegisterDrawer
        isOpen={showRegister}
        onClose={() => setShowRegister(false)}
      />

      {/* Forgot Password Modal */}
      <ForgotPasswordModal
        isOpen={forgotOpen}
        initialEmail={email || ""}
        onClose={() => setForgotOpen(false)}
        onSuccess={(data: any) => {
          if (data && data.token) setToken(data.token);
          try {
            router.push(nextPath || "/");
          } catch {}
          setForgotOpen(false);
        }}
      />

      {/* OTP Modal */}
      <OtpModal
        isOpen={otpOpen}
        email={email || null}
        requestUrl="/api/auth/login/request" // not used because autoRequest=false, but keep for Resend
        verifyUrl="/api/auth/login/verify"
        autoRequest={false}
        initialCode={loginDevOtp || undefined}
        onClose={() => setOtpOpen(false)}
        onVerified={(data) => {
          // persist token if provided
          if (data && data.token) setToken(data.token);
          try {
            router.push(nextPath || "/");
          } catch {}
          onClose();
        }}
      />

      {/* Google OTP Modal */}
      <OtpModal
        isOpen={googleOtpOpen}
        email={googleEmail || null}
        requestUrl="/api/auth/google/request"
        verifyUrl="/api/auth/google/verify"
        autoRequest={false}
        initialCode={googleDevOtp || undefined}
        onClose={() => setGoogleOtpOpen(false)}
        onVerified={(data) => {
          if (data && data.token) setToken(data.token);
          try {
            router.push(nextPath || "/");
          } catch {}
          onClose();
        }}
      />
    </>
  );
}
