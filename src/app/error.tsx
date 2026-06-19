"use client";

import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-white text-gray-900 min-h-screen flex items-center justify-center">
        <div className="text-center max-w-sm px-4">
          <div className="text-6xl mb-6">😵</div>
          <h1 className="text-2xl font-bold mb-3">Something went wrong</h1>
          <p className="text-gray-500 mb-6">{error.message || "An unexpected error occurred."}</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={reset}
              className="bg-gradient-to-r from-rose-500 to-pink-500 text-white font-semibold py-3 px-6 rounded-2xl"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="bg-white text-gray-700 font-medium py-3 px-6 rounded-2xl border border-gray-200"
            >
              Go Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
