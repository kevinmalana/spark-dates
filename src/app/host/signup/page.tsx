"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Input, Button, Card } from "@/components/ui";

export default function HostSignup() {
  const { signUp } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!agreed) {
      setError("You must agree to the Terms of Service and Privacy Policy.");
      setLoading(false);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords don't match");
      setLoading(false);
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      setLoading(false);
      return;
    }

    const result = await signUp(email, password);
    if (result.error) {
      setError(result.error);
      setLoading(false);
    } else {
      // Auto-login after signup since email is confirmed via admin API
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        // Fallback — show success and let them login manually
        setSuccess(true);
        setLoading(false);
      } else {
        // Small delay to ensure session is fully persisted before redirect
        await new Promise(r => setTimeout(r, 500));
        window.location.href = "/host/events";
      }
    }
  };

  if (success) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="w-20 h-20 mx-auto mb-6 bg-emerald-50 rounded-3xl flex items-center justify-center">
            <span className="text-4xl">✉️</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-3">Check your email</h1>
          <p className="text-gray-500 mb-6">We sent a confirmation link to <strong className="text-gray-900">{email}</strong></p>
          <Link href="/host/login" className="bg-gradient-to-r from-rose-500 to-pink-500 text-white font-semibold py-3 px-6 rounded-2xl inline-block">
            Go to Login
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 bg-rose-50 rounded-2xl flex items-center justify-center">
            <span className="text-3xl">🎯</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Host Signup</h1>
          <p className="text-gray-500 mt-2">Create your host account</p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl">
                <p className="text-rose-600 text-sm">{error}</p>
              </div>
            )}

            <Input label="Email" type="email" required placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input label="Password" type="password" required placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
            <Input label="Confirm Password" type="password" required placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-1 w-4 h-4 text-rose-500 border-gray-300 rounded focus:ring-rose-300"
              />
              <span className="text-sm text-gray-500 leading-relaxed">
                I agree to the{" "}
                <Link href="/terms" className="text-rose-500 hover:underline" target="_blank">Terms of Service</Link>
                {" "}and{" "}
                <Link href="/privacy" className="text-rose-500 hover:underline" target="_blank">Privacy Policy</Link>
              </span>
            </label>

            <Button type="submit" loading={loading} className="w-full">
              {loading ? "Creating account..." : "Create Account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-gray-500 text-sm">
            Already have an account?{" "}
            <Link href="/host/login" className="text-rose-500 font-medium">Sign in</Link>
          </p>
        </Card>
      </div>
    </main>
  );
}
