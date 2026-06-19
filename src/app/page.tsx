"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input } from "@/components/ui";

export default function Home() {
  const [joinCode, setJoinCode] = useState("");
  const router = useRouter();

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinCode.trim()) router.push(`/join/${joinCode.trim().toUpperCase()}`);
  };

  return (
    <main className="min-h-screen">
      <section className="gradient-hero min-h-screen flex flex-col items-center justify-center px-4">
        <div className="text-center max-w-lg mx-auto">
          <div className="w-24 h-24 mx-auto bg-white rounded-3xl shadow-xl shadow-rose-200 flex items-center justify-center mb-8">
            <span className="text-5xl">💘</span>
          </div>

          <h1 className="text-6xl font-extrabold mb-4 bg-gradient-to-r from-rose-500 to-pink-500 bg-clip-text text-transparent">
            SparkDates
          </h1>
          <p className="text-xl text-gray-600 mb-10 font-medium">
            Speed dating, simplified.<br />
            <span className="text-gray-400">No app. No sign-up. Just scan & connect.</span>
          </p>

          <form onSubmit={handleJoin} className="mb-8">
            <div className="flex gap-3 max-w-sm mx-auto">
              <Input
                type="text"
                placeholder="Enter event code"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                className="text-center text-lg tracking-widest uppercase font-semibold"
                maxLength={8}
              />
              <Button type="submit" className="whitespace-nowrap px-8">Join →</Button>
            </div>
          </form>

          <div className="text-gray-400 text-sm mb-8 font-medium">— or —</div>

          <Link
            href="/host/create"
            className="bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white font-semibold py-4 px-10 rounded-2xl transition-all duration-200 active:scale-95 shadow-xl shadow-rose-300 text-lg inline-block"
          >
            🎯 Host a Speed Dating Event
          </Link>
        </div>
      </section>

      <section className="py-20 px-4 bg-white">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-14 text-gray-900">How it works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <FeatureCard emoji="📱" title="No App Download" description="Attendees scan a QR code and join from any browser. Works on any phone, instantly." />
            <FeatureCard emoji="⚡" title="Auto-Rotation" description="System pairs everyone automatically. Timer-based rounds. No awkward pauses." />
            <FeatureCard emoji="💜" title="Instant Matches" description="Private picks. Mutual matches revealed at the end. Chat opens for matched pairs." />
          </div>
        </div>
      </section>

      <section className="py-16 px-4 bg-gradient-to-r from-rose-500 to-pink-500">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to host your first event?</h2>
          <p className="text-rose-100 mb-8 text-lg">Create an event in 30 seconds. No credit card required.</p>
          <Link
            href="/host/create"
            className="bg-white text-rose-500 font-bold py-4 px-10 rounded-2xl shadow-xl hover:shadow-2xl transition-all hover:-translate-y-0.5 inline-block"
          >
            Get Started Free →
          </Link>
        </div>
      </section>

      <footer className="py-12 px-4 bg-gray-50 border-t border-gray-100">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <span className="text-2xl">💘</span>
              <span className="font-bold text-gray-900 text-lg">SparkDates</span>
            </div>
            <nav className="flex gap-6 text-sm">
              <Link href="/host/create" className="text-gray-500 hover:text-rose-500 transition-colors">Host Event</Link>
              <Link href="/host/login" className="text-gray-500 hover:text-rose-500 transition-colors">Host Login</Link>
              <Link href="/host/signup" className="text-gray-500 hover:text-rose-500 transition-colors">Sign Up</Link>
              <Link href="/terms" className="text-gray-500 hover:text-rose-500 transition-colors">Terms</Link>
              <Link href="/privacy" className="text-gray-500 hover:text-rose-500 transition-colors">Privacy</Link>
            </nav>
          </div>
          <div className="mt-8 pt-6 border-t border-gray-200 text-center text-gray-400 text-sm">
            © {new Date().getFullYear()} SparkDates. Made with 💘
          </div>
        </div>
      </footer>
    </main>
  );
}

function FeatureCard({ emoji, title, description }: { emoji: string; title: string; description: string }) {
  return (
    <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm text-center hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
      <div className="w-16 h-16 mx-auto mb-5 bg-rose-50 rounded-2xl flex items-center justify-center">
        <span className="text-3xl">{emoji}</span>
      </div>
      <h3 className="font-bold text-lg mb-3 text-gray-900">{title}</h3>
      <p className="text-gray-500 leading-relaxed">{description}</p>
    </div>
  );
}
