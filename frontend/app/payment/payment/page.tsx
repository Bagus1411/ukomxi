"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/app/components/navbar";
import Footer from "@/app/components/footer";

export default function PaymentPage() {
  const [method, setMethod] = useState("card");
  const [saveCard, setSaveCard] = useState(false);

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <Navbar />

      <section className="max-w-5xl mx-auto px-6 pt-24 pb-16">
        <div className="bg-white p-6 shadow-sm border-[0.5px] border-gray-200 rounded-none">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-lg font-semibold">Payment</h1>
            <Link href="/payment/shipment" className="text-sm text-gray-600">
              Back to shipping
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="payment"
                      checked={method === "card"}
                      onChange={() => setMethod("card")}
                      className="w-4 h-4"
                    />
                    <span className="text-sm font-medium">
                      Credit / Debit Card
                    </span>
                  </label>
                </div>
                <div className="text-xs text-gray-500">
                  Secure payments • PCI compliant
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <input
                  placeholder="Name on card"
                  className="w-full border-[0.5px] border-gray-300 px-3 py-2 rounded-none text-sm outline-none"
                />
                <input
                  placeholder="Card number"
                  className="w-full border-[0.5px] border-gray-300 px-3 py-2 rounded-none text-sm outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="MM/YY"
                    className="w-full border-[0.5px] border-gray-300 px-3 py-2 rounded-none text-sm outline-none"
                  />
                  <input
                    placeholder="CVC"
                    className="w-full border-[0.5px] border-gray-300 px-3 py-2 rounded-none text-sm outline-none"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm mt-2">
                  <input
                    type="checkbox"
                    checked={saveCard}
                    onChange={() => setSaveCard((s) => !s)}
                    className="w-4 h-4"
                  />
                  <span>Save card for faster checkout</span>
                </label>
              </div>

              <div className="pt-3 border-t" />

              <label className="flex items-center gap-3 mt-2">
                <input
                  type="radio"
                  name="payment"
                  checked={method === "paypal"}
                  onChange={() => setMethod("paypal")}
                  className="w-4 h-4"
                />
                <span className="text-sm font-medium">PayPal</span>
              </label>

              <div className="mt-6 flex gap-3">
                <Link
                  href="/payment/shipment"
                  className="px-4 py-2 border-[0.5px] border-gray-300 rounded-none text-sm"
                >
                  Back
                </Link>
                <button className="px-4 py-2 bg-[#ffc439] text-black rounded-none text-sm">
                  Pay (dummy)
                </button>
              </div>
            </div>

            <aside className="bg-gray-50 p-4 border-[0.5px] border-gray-200 rounded-none">
              <div className="text-sm mb-3 font-medium">Order summary</div>
              <div className="text-xs text-gray-600 mb-4">Subtotal</div>
              <div className="flex justify-between items-center mb-2">
                <div className="text-sm">Items</div>
                <div className="text-sm font-semibold">$1,729.00</div>
              </div>
              <div className="flex justify-between items-center mb-2">
                <div className="text-sm">Shipping</div>
                <div className="text-sm">FREE</div>
              </div>
              <div className="pt-2 border-t mt-2">
                <div className="flex justify-between items-center font-semibold">
                  <div>Total</div>
                  <div>$1,729.00</div>
                </div>
              </div>
              <div className="text-xs text-gray-500 mt-3">
                By completing payment you agree to our terms and return policy.
              </div>
            </aside>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
