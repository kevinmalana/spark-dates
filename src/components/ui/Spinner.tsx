export default function Spinner({ size = "md", className = "" }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const sizeMap = { sm: "w-5 h-5 border-2", md: "w-8 h-8 border-3", lg: "w-12 h-12 border-4" };
  return (
    <div
      className={`${sizeMap[size]} border-rose-200 border-t-rose-500 rounded-full animate-spin ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}

export function PageSpinner() {
  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center">
      <Spinner size="lg" />
    </main>
  );
}
