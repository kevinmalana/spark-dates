export default function HostLoading() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="max-w-2xl mx-auto">
        {/* Header skeleton */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-2xl animate-pulse"></div>
          <div className="h-8 bg-gray-100 rounded-lg w-48 mx-auto mb-2 animate-pulse"></div>
          <div className="h-4 bg-gray-100 rounded-lg w-64 mx-auto animate-pulse"></div>
        </div>

        {/* Card skeleton */}
        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm mb-6">
          <div className="h-6 bg-gray-100 rounded-lg w-40 mb-4 animate-pulse"></div>
          <div className="bg-gray-50 rounded-xl h-48 animate-pulse mb-4"></div>
          <div className="h-12 bg-gray-100 rounded-xl animate-pulse"></div>
        </div>

        {/* List skeleton */}
        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm">
          <div className="h-6 bg-gray-100 rounded-lg w-32 mb-4 animate-pulse"></div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 bg-gray-50 rounded-xl animate-pulse"></div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
