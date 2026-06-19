"use client";

import { ReactNode } from "react";
import { Button, Input, Card } from "@/components/ui";

interface AuthFormProps {
  icon: ReactNode;
  title: string;
  subtitle: string;
  error?: string;
  loading?: boolean;
  children: ReactNode;
  onSubmit: (e: React.FormEvent) => void;
  footer?: ReactNode;
}

export default function AuthForm({ icon, title, subtitle, error, loading, children, onSubmit, footer }: AuthFormProps) {
  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 bg-rose-50 rounded-2xl flex items-center justify-center">{icon}</div>
          <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
          <p className="text-gray-500 mt-2">{subtitle}</p>
        </div>

        <Card>
          <form onSubmit={onSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl">
                <p className="text-rose-600 text-sm">{error}</p>
              </div>
            )}
            {children}
            <Button type="submit" loading={loading} className="w-full">{loading ? "Please wait..." : "Continue"}</Button>
          </form>
          {footer && <div className="mt-6 text-center text-gray-500 text-sm">{footer}</div>}
        </Card>
      </div>
    </main>
  );
}
