declare global {
  interface Window {
    google?: any;
  }
}

export function loadGoogleScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") return resolve();
    if (window.google && window.google.accounts && window.google.accounts.id)
      return resolve();
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google script"));
    document.head.appendChild(script);
  });
}

export async function getGoogleIdToken(clientId: string): Promise<string> {
  await loadGoogleScript();
  return new Promise((resolve, reject) => {
    if (!window.google?.accounts?.id) {
      reject(new Error("Google GSI not available"));
      return;
    }
    try {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response: any) => {
          const cred = response?.credential;
          if (!cred) {
            reject(new Error("No credential returned"));
            return;
          }
          resolve(cred);
        },
        ux_mode: "popup",
      });
      // Prompt the chooser (FedCM / One Tap handled by GSI). No extra UI injected by us.
      window.google.accounts.id.prompt();
    } catch (e) {
      reject(e);
    }
  });
}
