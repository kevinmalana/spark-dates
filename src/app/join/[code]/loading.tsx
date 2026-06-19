export default function Loading() {
  return (
    <main className="min-h-screen gradient-hero flex items-center justify-center px-4">
      <div className="text-center">
        <div className="w-12 h-12 mx-auto mb-4 border-4 border-rose-200 border-t-rose-500 rounded-full animate-spin"></div>
        <p className="text-gray-500">Loading event...</p>
      </div>
    </main>
  );
}
