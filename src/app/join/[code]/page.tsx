"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

interface Event {
  id: string;
  title: string;
  venue: string;
  event_date: string;
  event_time: string;
  join_code: string;
  status: string;
}

export default function JoinEvent() {
  const params = useParams();
  const router = useRouter();
  const code = (params.code as string).toUpperCase();

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    age: "",
    gender: "",
  });

  useEffect(() => {
    const fetchEvent = async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("join_code", code)
        .single();

      if (error || !data) {
        setError("Event not found. Check your code and try again.");
      } else {
        setEvent(data);
      }
      setLoading(false);
    };

    fetchEvent();
  }, [code]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;

    setJoining(true);

    const { data, error } = await supabase.from("participants").insert([
      {
        event_id: event.id,
        name: form.name,
        age: Number(form.age),
        gender: form.gender,
      },
    ])
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        setError("Someone with that name and age already joined. Try a nickname.");
      } else {
        setError(error.message);
      }
      setJoining(false);
      return;
    }

    // Save participant info to localStorage for the live event page
    localStorage.setItem(
      `sparkdates_participant_${event.id}`,
      JSON.stringify({ id: data.id, name: form.name, age: form.age, gender: form.gender })
    );

    setJoined(true);
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-gray-400">Loading event...</div>
      </main>
    );
  }

  if (error && !event) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <div className="text-4xl mb-4">😕</div>
          <p className="text-red-400">{error}</p>
        </div>
      </main>
    );
  }

  if (joined) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="text-6xl mb-4">🎉</div>
          <h1 className="text-3xl font-bold mb-2">You&apos;re In!</h1>
          <p className="text-gray-400 mb-2">
            You&apos;ve joined <strong className="text-white">{event?.title}</strong>
          </p>
          <p className="text-gray-500 text-sm">
            {event?.venue} · {event?.event_date} at {event?.event_time}
          </p>
          <a
            href={`/event/${event?.id}`}
            className="btn-primary inline-block mt-6"
          >
            Go to Event →
          </a>
          <div className="mt-8 p-4 bg-gray-800 rounded-xl">
            <p className="text-gray-400 text-sm">The host will start the event soon.</p>
            <p className="text-gray-400 text-sm mt-1">Tap the button above when the host says go!</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-4xl mb-2">💘</div>
          <h1 className="text-2xl font-bold">{event?.title}</h1>
          <p className="text-gray-400 mt-1">
            {event?.venue}
            <br />
            {event?.event_date} at {event?.event_time}
          </p>
        </div>

        <form onSubmit={handleJoin} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Your Name</label>
            <input
              type="text"
              required
              className="input-field"
              placeholder="What should we call you?"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Age</label>
            <input
              type="number"
              required
              min={18}
              max={100}
              className="input-field"
              placeholder="18+"
              value={form.age}
              onChange={(e) => setForm({ ...form, age: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Gender</label>
            <select
              required
              className="input-field"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
            >
              <option value="">Select...</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="non-binary">Non-binary</option>
            </select>
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button type="submit" disabled={joining} className="btn-primary w-full">
            {joining ? "Joining..." : "Join Event 💘"}
          </button>
        </form>
      </div>
    </main>
  );
}
