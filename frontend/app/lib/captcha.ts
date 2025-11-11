declare global {
  interface Window {
    grecaptcha?: any;
  }
}

let recaptchaV3Loaded = false;
let recaptchaV3Loading: Promise<void> | null = null;
let recaptchaV2Loaded = false;
let recaptchaV2Loading: Promise<void> | null = null;

export function getCaptchaSiteKey(): string | null {
  const fromEnv = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || "";
  if (fromEnv && fromEnv.trim().length > 0) return fromEnv;
  return null;
}

// Load reCAPTCHA v3 script (invisible, score-based)
export function loadRecaptcha(siteKey: string): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (recaptchaV3Loaded && window.grecaptcha) return Promise.resolve();
  if (recaptchaV3Loading) return recaptchaV3Loading;
  recaptchaV3Loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(
      siteKey
    )}`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      recaptchaV3Loaded = true;
      resolve();
    };
    script.onerror = () => reject(new Error("Failed to load reCAPTCHA"));
    document.head.appendChild(script);
  });
  return recaptchaV3Loading;
}

export async function getCaptchaToken(
  siteKey: string,
  action: string
): Promise<string | null> {
  try {
    await loadRecaptcha(siteKey);
    if (!window.grecaptcha?.execute) return null;
    const token = await window.grecaptcha.execute(siteKey, { action });
    return typeof token === "string" && token.length > 0 ? token : null;
  } catch {
    return null;
  }
}

// Load reCAPTCHA v2 (visible checkbox)
export function loadRecaptchaV2(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (recaptchaV2Loaded && window.grecaptcha) return Promise.resolve();
  if (recaptchaV2Loading) return recaptchaV2Loading;
  recaptchaV2Loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://www.google.com/recaptcha/api.js"; // will auto-init render API
    script.async = true;
    script.defer = true;
    script.onload = () => {
      recaptchaV2Loaded = true;
      resolve();
    };
    script.onerror = () => reject(new Error("Failed to load reCAPTCHA v2"));
    document.head.appendChild(script);
  });
  return recaptchaV2Loading;
}

// Render a reCAPTCHA v2 checkbox widget inside a container element
export async function renderRecaptchaCheckbox(
  container: HTMLElement,
  siteKey: string,
  onChange: (token: string | null) => void
): Promise<number | null> {
  await loadRecaptchaV2();
  if (!window.grecaptcha?.render) return null;
  // Clear container before re-rendering to avoid duplicates
  container.innerHTML = "";
  const widgetId = window.grecaptcha.render(container, {
    sitekey: siteKey,
    callback: (token: string) => onChange(token || null),
    "expired-callback": () => onChange(null),
    "error-callback": () => onChange(null),
  });
  return widgetId;
}
