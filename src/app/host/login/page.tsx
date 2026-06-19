"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { Input } from "@/components/ui";
import AuthForm from "@/components/AuthForm";

export default function HostLogin() {
  const router = useRouter();
  const { signIn, loading: authLoading, user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // Read ?message= from URL (e.g. after email confirmation redirect)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const msg = params.get("message");
    if (msg) setMessage(msg);
  }, []);

  // Already logged in — go straight to events
  useEffect(() => {
    if (!authLoading && user) router.push("/host/events");
  }, [authLoading, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await signIn(email, password);
    if (result.error) {
      setError(result.error);
      setLoading(false);
    } else {
      // Wait for session to be fully persisted before redirect
      await new Promise(r => setTimeout(r, 500));
      // Full page reload so auth state is fully resolved before events page checks user
      window.location.href = "/host/events";
    }
  };

  return (
    <AuthForm
      icon={<span className="text-3xl">🎯</span>}
      title="Host Login"
      subtitle="Sign in to manage your events"
      error={error}
      loading={loading}
      onSubmit={handleSubmit}
      footer={<>Don&apos;t have an account? <Link href="/host/signup" className="text-rose-500 font-medium">Sign up</Link></>}
    >
      {message && (
        <div className="rounded-lg px-4 py-3 text-sm text-green-800 bg-green-50 border border-green-200">
          ✅ {message}
        </div>
      )}
      <Input label="Email" type="email" required placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      <Input label="Password" type="password" required placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
    </AuthForm>
  );
}
