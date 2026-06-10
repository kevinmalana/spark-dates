"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export default function CreateEvent() {
  const router = useRouter();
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
      .insert([{ ...form, join_code, status: "draft" }])
      .select()
      .single();

    if (error) {
      alert("Error creating event: " + error.message);
      setLoading(false);
      return;
    }

    router.push(`/host/dashboard/${data.id}`);
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="text-4xl mb-2">🎯</div>
          <h1 className="text-3xl font-bold">Create Event</h1>
          <p className="text-gray-400 mt-2">Set up your speed dating event</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Your Name</label>
            <input
              type="text"
              required
              className="input-field"
              placeholder="e.g. Sarah"
              value={form.host_name}
              onChange={(e) => setForm({ ...form, host_name: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Event Title</label>
            <input
              type="text"
              required
              className="input-field"
              placeholder="e.g. Singles Night at The Rooftop"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Venue</label>
            <input
              type="text"
              required
              className="input-field"
              placeholder="e.g. The Rooftop Bar, Sydney"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Date</label>
              <input
                type="date"
                required
                className="input-field"
                value={form.event_date}
                onChange={(e) => setForm({ ...form, event_date: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Time</label>
              <input
                type="time"
                required
                className="input-field"
                value={form.event_time}
                onChange={(e) => setForm({ ...form, event_time: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Round Duration</label>
              <select
                className="input-field"
                value={form.round_duration_seconds}
                onChange={(e) => setForm({ ...form, round_duration_seconds: Number(e.target.value) })}
              >
                <option value={120}>2 minutes</option>
                <option value={180}>3 minutes</option>
                <option value={240}>4 minutes</option>
                <option value={300}>5 minutes</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Max Capacity</label>
              <input
                type="number"
                min={4}
                max={200}
                className="input-field"
                value={form.max_participants}
                onChange={(e) => setForm({ ...form, max_participants: Number(e.target.value) })}
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full text-lg">
            {loading ? "Creating..." : "Create Event 🚀"}
          </button>
        </form>
      </div>
    </main>
  );
}
