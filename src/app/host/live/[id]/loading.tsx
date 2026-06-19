export default function Loading() {
  return (
    <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-lg text-center animate-pulse">
        <div className="mb-8">
          <div className="h-7 w-48 bg-gray-200 rounded-xl mx-auto mb-2"></div>
          <div className="h-4 w-24 bg-gray-100 rounded-xl mx-auto"></div>
        </div>
        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm mb-6">
          <div className="h-5 w-24 bg-gray-100 rounded-full mx-auto mb-4"></div>
          <div className="h-28 w-48 bg-gray-100 rounded-xl mx-auto mb-4"></div>
          <div className="h-4 w-40 bg-gray-100 rounded-xl mx-auto"></div>
        </div>
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm h-20"></div>
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm h-20"></div>
        </div>
      </div>
    </main>
  );
}
