import Spinner from "@/components/ui/Spinner";

export default function ResultsLoading() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-3xl animate-pulse" />
          <div className="h-8 w-48 bg-gray-100 rounded mx-auto mb-2 animate-pulse" />
          <div className="h-4 w-32 bg-gray-100 rounded mx-auto animate-pulse" />
        </div>
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm text-center">
              <div className="h-8 w-12 bg-gray-100 rounded mx-auto mb-2 animate-pulse" />
              <div className="h-3 w-16 bg-gray-100 rounded mx-auto animate-pulse" />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-center">
          <Spinner size="md" />
        </div>
      </div>
    </main>
  );
}
