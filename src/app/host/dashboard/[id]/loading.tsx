export default function Loading() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="max-w-2xl mx-auto animate-pulse">
        <div className="text-center mb-8">
          <div className="h-6 w-28 bg-gray-200 rounded-full mx-auto mb-4"></div>
          <div className="h-8 w-64 bg-gray-200 rounded-xl mx-auto mb-2"></div>
          <div className="h-4 w-48 bg-gray-100 rounded-xl mx-auto"></div>
        </div>
        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm mb-6">
          <div className="h-6 w-40 bg-gray-200 rounded-xl mb-5"></div>
          <div className="w-48 h-48 bg-gray-100 rounded-2xl mx-auto mb-5"></div>
          <div className="h-10 w-32 bg-gray-100 rounded-xl mx-auto"></div>
        </div>
        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm mb-6">
          <div className="h-6 w-32 bg-gray-200 rounded-xl mb-5"></div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-gray-50 rounded-xl"></div>
            ))}
          </div>
        </div>
        <div className="h-14 bg-gray-200 rounded-2xl"></div>
      </div>
    </main>
  );
}
