"use client";

import ErrorBoundary from "@/components/ErrorBoundary";

export default function ChatError({ children }: { children: React.ReactNode }) {
  return <ErrorBoundary>{children}</ErrorBoundary>;
}
