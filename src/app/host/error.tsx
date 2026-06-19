"use client";

import ErrorBoundary from "@/components/ErrorBoundary";

export default function HostError({ children }: { children: React.ReactNode }) {
  return <ErrorBoundary>{children}</ErrorBoundary>;
}
