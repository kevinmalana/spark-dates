"use client";

import Link from "next/link";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="text-center max-w-sm">
        <div className="text-5xl mb-4">⚠️</div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Dashboard Error</h2>
        <p className="text-gray-500 mb-6 text-sm">{error.message || "Failed to load dashboard."}</p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => reset()}
            className="bg-gradient-to-r from-rose-500 to-pink-500 text-white font-semibold py-2.5 px-6 rounded-2xl active:scale-95 shadow-rose-200 shadow-lg"
          >
            Try again
          </button>
          <Link
            href="/host/events"
            className="bg-white border border-gray-200 text-gray-700 font-medium py-2.5 px-6 rounded-2xl hover:bg-gray-50 inline-block"
          >
            My Events
          </Link>
        </div>
      </div>
    </main>
  );
}
