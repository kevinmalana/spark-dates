import Spinner from "@/components/ui/Spinner";

export default function ChatLoading() {
  return (
    <main className="min-h-screen bg-gray-50 flex flex-col">
      <div className="bg-white border-b border-gray-100 px-4 py-4">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <div className="w-10 h-10 bg-gray-100 rounded-xl animate-pulse" />
          <div>
            <div className="h-4 w-24 bg-gray-100 rounded animate-pulse mb-1" />
            <div className="h-3 w-16 bg-gray-100 rounded animate-pulse" />
          </div>
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    </main>
  );
}
