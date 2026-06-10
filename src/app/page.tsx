"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const [joinCode, setJoinCode] = useState("");
  const router = useRouter();

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinCode.trim()) {
      router.push(`/join/${joinCode.trim().toUpperCase()}`);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4">
      {/* Hero */}
      <div className="text-center max-w-lg mx-auto">
        <div className="text-6xl mb-4">💘</div>
        <h1 className="text-5xl font-bold mb-3 bg-gradient-to-r from-rose-400 to-pink-500 bg-clip-text text-transparent">
          SparkDates
        </h1>
        <p className="text-xl text-gray-400 mb-10">
          Speed dating, simplified. No app. No sign-up. Just scan & connect.
        </p>

        {/* Join Box */}
        <form onSubmit={handleJoin} className="mb-8">
          <div className="flex gap-3 max-w-sm mx-auto">
            <input
              type="text"
              placeholder="Enter event code"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              className="input-field text-center text-lg tracking-widest uppercase"
              maxLength={8}
            />
            <button type="submit" className="btn-primary whitespace-nowrap">
              Join →
            </button>
          </div>
        </form>

        <div className="text-gray-600 text-sm mb-8">— or —</div>

        {/* Host CTA */}
        <Link href="/host/create">
          <button className="btn-primary text-lg px-8 py-4">
            🎯 Host a Speed Dating Event
          </button>
        </Link>
      </div>

      {/* Features */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 max-w-4xl w-full">
        <div className="card text-center">
          <div className="text-3xl mb-3">📱</div>
          <h3 className="font-semibold mb-2">No App Download</h3>
          <p className="text-gray-400 text-sm">Attendees scan a QR code and join from any browser. Works on any phone.</p>
        </div>
        <div className="card text-center">
          <div className="text-3xl mb-3">⚡</div>
          <h3 className="font-semibold mb-2">Auto-Rotation</h3>
          <p className="text-gray-400 text-sm">System pairs everyone automatically. Timer-based rounds. No awkward pauses.</p>
        </div>
        <div className="card text-center">
          <div className="text-3xl mb-3">💜</div>
          <h3 className="font-semibold mb-2">Instant Matches</h3>
          <p className="text-gray-400 text-sm">Private picks. Mutual matches revealed at the end. Chat opens for matched pairs.</p>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-20 text-gray-600 text-sm">
        Built with 💘 by SparkDates
      </footer>
    </main>
  );
}
