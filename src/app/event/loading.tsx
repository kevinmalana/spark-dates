export default function EventLoading() {
  return (
    <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm text-center">
        <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-100 mb-6 animate-pulse">
          Loading...
        </div>
        <div className="text-7xl font-bold font-mono mb-8 text-gray-200 animate-pulse">0:00</div>
        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm mb-8">
          <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-2xl animate-pulse"></div>
          <div className="h-8 bg-gray-100 rounded-lg w-32 mx-auto mb-2 animate-pulse"></div>
          <div className="h-4 bg-gray-100 rounded-lg w-20 mx-auto animate-pulse"></div>
        </div>
      </div>
    </main>
  );
}
