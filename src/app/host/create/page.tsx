"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { Button, Input, Card } from "@/components/ui";

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export default function CreateEvent() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    host_name: "",
    title: "",
    venue: "",
    event_date: "",
    event_time: "",
    round_duration_seconds: 180,
    max_participants: 40,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const join_code = generateCode();
    const { data, error } = await supabase
      .from("events")
      .insert([{ ...form, join_code, status: "draft", host_user_id: user?.id || null }])
      .select()
      .single();

    if (error) {
      alert("Error creating event: " + error.message);
      setLoading(false);
      return;
    }

    router.push(`/host/dashboard/${data.id}`);
  };

  const update = (key: string, value: string | number) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="text-center mb-10">
          <div className="w-16 h-16 mx-auto mb-4 bg-rose-50 rounded-2xl flex items-center justify-center">
            <span className="text-3xl">🎯</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Create Event</h1>
          <p className="text-gray-500 mt-2">Set up your speed dating event in seconds</p>
          {!user && (
            <p className="text-gray-400 text-sm mt-2">
              <Link href="/host/login" className="text-rose-500">Sign in</Link> to manage all your events in one place
            </p>
          )}
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input label="Your Name" required placeholder="e.g. Sarah" value={form.host_name} onChange={(e) => update("host_name", e.target.value)} />
            <Input label="Event Title" required placeholder="e.g. Singles Night at The Rooftop" value={form.title} onChange={(e) => update("title", e.target.value)} />
            <Input label="Venue" required placeholder="e.g. The Rooftop Bar, Sydney" value={form.venue} onChange={(e) => update("venue", e.target.value)} />

            <div className="grid grid-cols-2 gap-4">
              <Input label="Date" type="date" required value={form.event_date} onChange={(e) => update("event_date", e.target.value)} />
              <Input label="Time" type="time" required value={form.event_time} onChange={(e) => update("event_time", e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Round Duration</label>
                <select
                  className="w-full bg-white border border-gray-200 rounded-2xl px-4 py-3.5 text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-rose-300"
                  value={form.round_duration_seconds}
                  onChange={(e) => update("round_duration_seconds", Number(e.target.value))}
                >
                  <option value={120}>2 minutes</option>
                  <option value={180}>3 minutes</option>
                  <option value={240}>4 minutes</option>
                  <option value={300}>5 minutes</option>
                </select>
              </div>
              <Input label="Max Capacity" type="number" min={4} max={200} value={form.max_participants} onChange={(e) => update("max_participants", Number(e.target.value))} />
            </div>

            <Button type="submit" loading={loading} size="lg" className="w-full mt-2">
              {loading ? "Creating..." : "Create Event 🚀"}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}
