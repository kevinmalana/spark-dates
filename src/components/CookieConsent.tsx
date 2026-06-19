"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem("sparkdates_cookie_consent");
    if (!consent) setVisible(true);
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4">
      <div className="max-w-2xl mx-auto bg-white border border-gray-200 rounded-2xl shadow-xl p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="flex-1">
          <p className="text-gray-700 text-sm leading-relaxed">
            We use essential cookies to keep you logged in and remember your preferences. No tracking or advertising cookies.
            {" "}<Link href="/privacy" className="text-rose-500 hover:underline font-medium">Privacy Policy</Link>
          </p>
        </div>
        <button
          onClick={() => {
            localStorage.setItem("sparkdates_cookie_consent", "accepted");
            setVisible(false);
          }}
          className="bg-gradient-to-r from-rose-500 to-pink-500 text-white font-semibold py-2.5 px-6 rounded-xl text-sm whitespace-nowrap active:scale-95 transition-all"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
