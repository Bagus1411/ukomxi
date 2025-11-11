"use client";
import { useSearchParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { postJson } from "@/app/lib/api";
import Navbar from "@/app/components/navbar";
import Footer from "@/app/components/footer";

export default function PaymentProcessPage() {
  const params = useSearchParams();
  const router = useRouter();
  const orderId = params.get("order_id");
  const token = params.get("token");
  const redirect = params.get("redirect");

  useEffect(() => {
    async function updateStatus(status: "pending" | "paid") {
      if (!orderId) return;
      try {
        await postJson(`/api/orders/${orderId}/payment-status`, { status });
      } catch (e) {
        // ignore - status update is best effort
      }
    }

    // If we received a hosted redirect URL, navigate immediately
    if (redirect && !token) {
      window.location.href = redirect;
      return;
    }
    // If no token and we have orderId, simulate payment (dev fallback)
    if (!token && orderId) {
      (async () => {
        try {
          await postJson(`/api/payments/simulate/${orderId}`, {});
          await updateStatus("paid");
          router.replace(`/userpage/orders?paid=1&order=${orderId}`);
        } catch (e) {
          // leave a hint
        }
      })();
      return;
    }
    // Load Midtrans Snap script dynamically
    const scriptId = "midtrans-snap";
    if (!document.getElementById(scriptId)) {
      const s = document.createElement("script");
      s.id = scriptId;
      s.src = "https://app.sandbox.midtrans.com/snap/snap.js";
      s.setAttribute(
        "data-client-key",
        process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || ""
      );
      s.onload = () => {
        if ((window as any).snap && token) {
          (window as any).snap.pay(token, {
            onSuccess: function () {
              updateStatus("paid");
              router.replace(`/userpage/orders?paid=1&order=${orderId}`);
            },
            onPending: function () {
              updateStatus("pending");
              router.replace(`/userpage/orders?pending=1&order=${orderId}`);
            },
            onError: function () {
              updateStatus("pending");
              router.replace(`/userpage/orders?error=1&order=${orderId}`);
            },
            onClose: function () {
              updateStatus("pending");
            },
          });
        }
      };
      document.body.appendChild(s);
    } else {
      if ((window as any).snap && token) {
        (window as any).snap.pay(token, {
          onSuccess: function () {
            updateStatus("paid");
            router.replace(`/userpage/orders?paid=1&order=${orderId}`);
          },
          onPending: function () {
            updateStatus("pending");
            router.replace(`/userpage/orders?pending=1&order=${orderId}`);
          },
          onError: function () {
            updateStatus("pending");
            router.replace(`/userpage/orders?error=1&order=${orderId}`);
          },
          onClose: function () {
            updateStatus("pending");
          },
        });
      }
    }
  }, [token, orderId, router, redirect]);

  return (
    <main className="min-h-screen bg-white text-gray-800">
      <Navbar />
      <div className="pt-24 max-w-xl mx-auto px-6">
        <h1 className="text-xl font-semibold mb-4">Processing Payment</h1>
        {!token ? (
          <p className="text-red-600 text-sm">Missing payment token.</p>
        ) : (
          <p className="text-sm text-gray-600">
            Opening secure payment window…
          </p>
        )}
        <p className="mt-6 text-xs text-gray-500">
          If the payment popup does not appear, ensure popup blockers are
          disabled and refresh this page.
        </p>
      </div>
      <Footer />
    </main>
  );
}
