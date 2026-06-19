import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="text-center max-w-sm">
        <div className="text-8xl font-bold text-rose-100 mb-4 select-none">404</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-3">Page not found</h1>
        <p className="text-gray-500 mb-8 leading-relaxed">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="bg-gradient-to-r from-rose-500 to-pink-500 text-white font-semibold py-3 px-6 rounded-2xl inline-block text-center"
          >
            Go home
          </Link>
          <Link
            href="/host/events"
            className="bg-white text-gray-700 font-medium py-3 px-6 rounded-2xl border border-gray-200 inline-block text-center"
          >
            Host dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
