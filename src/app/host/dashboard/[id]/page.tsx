"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import QRCode from "react-qr-code";

interface Event {
  id: string;
  host_name: string;
  title: string;
  venue: string;
  event_date: string;
  event_time: string;
  round_duration_seconds: number;
  max_participants: number;
  status: string;
  join_code: string;
}

interface Participant {
  id: string;
  name: string;
  age: number;
  gender: string;
  checked_in: boolean;
}

export default function HostDashboard() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.id as string;

  const [event, setEvent] = useState<Event | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  const joinUrl = event
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/join/${event.join_code}`
    : "";

  useEffect(() => {
    const fetchData = async () => {
      const { data: ev } = await supabase.from("events").select("*").eq("id", eventId).single();
      const { data: parts } = await supabase
        .from("participants")
        .select("*")
        .eq("event_id", eventId)
        .order("created_at");

      setEvent(ev);
      setParticipants(parts || []);
      setLoading(false);
    };

    fetchData();

    // Real-time subscription for new participants
    const channel = supabase
      .channel("participants-changes")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "participants", filter: `event_id=eq.${eventId}` },
        (payload) => {
          setParticipants((prev) => [...prev, payload.new as Participant]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [eventId]);

  const startEvent = async () => {
    if (!event) return;

    const males = participants.filter((p) => p.gender === "male");
    const females = participants.filter((p) => p.gender === "female");

    if (males.length === 0 || females.length === 0) {
      alert("Need at least 1 male and 1 female participant to start.");
      return;
    }

    setStarting(true);

    // Update event status
    await supabase.from("events").update({ status: "active" }).eq("id", eventId);

    // Create first round
    const { data: round } = await supabase
      .from("rounds")
      .insert([{ event_id: eventId, round_number: 1, status: "active", started_at: new Date().toISOString() }])
      .select()
      .single();

    if (!round) {
      alert("Error creating round");
      setStarting(false);
      return;
    }

    // Pair participants
    const maxPairs = Math.min(males.length, females.length);
    const matchInserts = [];
    for (let i = 0; i < maxPairs; i++) {
      matchInserts.push({
        round_id: round.id,
        event_id: eventId,
        participant_a_id: males[i].id,
        participant_b_id: females[i].id,
        table_number: i + 1,
      });
    }

    await supabase.from("matches").insert(matchInserts);

    // Update table numbers
    for (let i = 0; i < maxPairs; i++) {
      await supabase.from("participants").update({ table_number: i + 1, checked_in: true }).eq("id", males[i].id);
      await supabase.from("participants").update({ table_number: i + 1, checked_in: true }).eq("id", females[i].id);
    }

    router.push(`/host/live/${eventId}`);
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-gray-400">Loading...</div>
      </main>
    );
  }

  if (!event) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-gray-400">Event not found</div>
      </main>
    );
  }

  const males = participants.filter((p) => p.gender === "male");
  const females = participants.filter((p) => p.gender === "female");

  return (
    <main className="min-h-screen px-4 py-8 max-w-2xl mx-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold">{event.title}</h1>
        <p className="text-gray-400 mt-1">
          {event.venue} · {event.event_date} at {event.event_time}
        </p>
        <span className="inline-block mt-2 px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-sm font-medium">
          {event.status === "draft" ? "⏳ Lobby Open" : event.status}
        </span>
      </div>

      {/* QR Code */}
      <div className="card text-center mb-6">
        <h2 className="font-semibold mb-4 text-lg">Share with Attendees</h2>
        <div className="bg-white p-4 rounded-xl inline-block mb-4">
          <QRCode value={joinUrl} size={180} />
        </div>
        <div className="bg-gray-800 rounded-lg p-3 font-mono text-rose-400 text-lg tracking-widest">
          {event.join_code}
        </div>
        <p className="text-gray-500 text-sm mt-2">
          Attendees scan QR or visit: <span className="text-gray-300">{joinUrl}</span>
        </p>
      </div>

      {/* Participant List */}
      <div className="card mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-semibold text-lg">Participants ({participants.length})</h2>
          <div className="text-sm text-gray-400">
            <span className="text-blue-400">♂ {males.length}</span> ·{" "}
            <span className="text-pink-400">♀ {females.length}</span>
          </div>
        </div>

        {participants.length === 0 ? (
          <p className="text-gray-500 text-center py-8">
            Waiting for participants to join...
            <br />
            <span className="text-sm">Share the QR code above</span>
          </p>
        ) : (
          <div className="space-y-2">
            {participants.map((p) => (
              <div key={p.id} className="flex items-center justify-between bg-gray-800 rounded-lg px-4 py-2">
                <div className="flex items-center gap-3">
                  <span>{p.gender === "male" ? "♂" : p.gender === "female" ? "♀" : "⚪"}</span>
                  <span className="font-medium">{p.name}</span>
                  <span className="text-gray-500 text-sm">({p.age})</span>
                </div>
                <span className="text-green-400 text-sm">✓ Joined</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Start Button */}
      <button
        onClick={startEvent}
        disabled={starting || participants.length < 2}
        className="btn-primary w-full text-lg disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {starting
          ? "Starting..."
          : participants.length < 2
            ? "Need at least 2 participants"
            : `Start Event (${participants.length} joined)`}
      </button>
    </main>
  );
}
