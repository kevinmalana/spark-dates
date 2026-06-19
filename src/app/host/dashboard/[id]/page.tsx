"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { generateRoundPairings } from "@/lib/matching";
import QRCode from "react-qr-code";
import { Button, Card, Badge, StatCard, PageSpinner } from "@/components/ui";

interface EventData {
  id: string;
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
  photo_url?: string;
  bio?: string;
}

export default function HostDashboard() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.id as string;

  const [event, setEvent] = useState<EventData | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  const joinUrl = event ? `${typeof window !== "undefined" ? window.location.origin : ""}/join/${event.join_code}` : "";

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: ev } = await supabase.from("events").select("*").eq("id", eventId).single();
        const { data: parts } = await supabase.from("participants").select("*").eq("event_id", eventId).order("created_at");
        setEvent(ev);
        setParticipants(parts || []);
      } catch {
        setError("Failed to load event data.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    const channel = supabase
      .channel("participants-changes")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "participants", filter: `event_id=eq.${eventId}` }, (payload) => {
        setParticipants((prev) => {
          const p = payload.new as Participant;
          return prev.some((x) => x.id === p.id) ? prev : [...prev, p];
        });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [eventId]);

  const startEvent = async () => {
    if (!event) return;

    if (participants.length < 2) {
      setError("Need at least 2 participants to start.");
      return;
    }

    setStarting(true);
    setError("");

    try {
      await supabase.from("events").update({ status: "active" }).eq("id", eventId);
      const { data: round } = await supabase.from("rounds").insert([{ event_id: eventId, round_number: 1, status: "active", started_at: new Date().toISOString() }]).select().single();
      if (!round) throw new Error("Failed to create round");

      // Mark all participants as checked in
      await supabase.from("participants").update({ checked_in: true }).eq("event_id", eventId);

      // Generate pairings using round-robin circle method (handles any gender mix)
      const pairings = generateRoundPairings(participants, 1);
      const matchInserts = pairings.map((p) => ({
        round_id: round.id,
        event_id: eventId,
        participant_a_id: p.participant_a_id,
        participant_b_id: p.participant_b_id,
        table_number: p.table_number,
      }));
      await supabase.from("matches").insert(matchInserts);

      // Update participant table numbers
      for (const p of pairings) {
        await supabase.from("participants").update({ table_number: p.table_number }).eq("id", p.participant_a_id);
        await supabase.from("participants").update({ table_number: p.table_number }).eq("id", p.participant_b_id);
      }

      router.push(`/host/live/${eventId}`);
    } catch {
      setError("Failed to start event. Please try again.");
      setStarting(false);
    }
  };

  if (loading) return <PageSpinner />;
  if (!event) return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="text-5xl mb-4">😕</div>
        <p className="text-gray-500 font-medium">Event not found</p>
        <Link href="/host/events" className="mt-4 inline-block text-rose-500 hover:underline">View my events</Link>
      </div>
    </main>
  );

  const males = participants.filter((p) => p.gender === "male");
  const females = participants.filter((p) => p.gender === "female");
  const others = participants.filter((p) => p.gender === "non-binary" || !["male", "female"].includes(p.gender));

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link href="/host/events" className="text-gray-400 hover:text-gray-600 text-sm font-medium">← My Events</Link>
          {event.status === "completed" && (
            <Link href={`/host/results/${event.id}`} className="bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium py-2 px-4 rounded-xl transition-all inline-block">
              View Results
            </Link>
          )}
        </div>

        <div className="text-center mb-8">
          <Badge variant="amber" className="mb-4">⏳ Lobby Open</Badge>
          <h1 className="text-3xl font-bold text-gray-900">{event.title}</h1>
          <p className="text-gray-500 mt-2">{event.venue} · {event.event_date} at {event.event_time}</p>
        </div>

        {error && <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 mb-6"><p className="text-rose-600 text-sm">{error}</p></div>}

        <Card className="mb-6 text-center">
          <h2 className="font-bold text-lg mb-5 text-gray-900">Share with Attendees</h2>
          <div className="bg-white p-4 rounded-2xl inline-block mb-5 border border-gray-100 shadow-sm">
            <QRCode value={joinUrl} size={180} />
          </div>
          <div className="bg-gray-50 rounded-xl p-4 font-mono text-rose-500 text-2xl tracking-widest font-bold mb-3">
            {event.join_code}
          </div>
          <button onClick={() => navigator.clipboard.writeText(joinUrl)} className="text-gray-400 text-sm hover:text-gray-600 transition-colors">
            📋 Copy link
          </button>
        </Card>

        <Card className="mb-6">
          <div className="flex justify-between items-center mb-5">
            <h2 className="font-bold text-lg text-gray-900">Participants ({participants.length}/{event.max_participants})</h2>
            <div className="flex gap-2">
              <Badge variant="blue">♂ {males.length}</Badge>
              <Badge variant="rose">♀ {females.length}</Badge>
              {others.length > 0 && <Badge variant="purple">⚪ {others.length}</Badge>}
            </div>
          </div>

          {participants.length === 0 ? (
            <div className="text-center py-10">
              <div className="text-4xl mb-3">👋</div>
              <p className="text-gray-400">Waiting for participants to join...</p>
              <p className="text-gray-300 text-sm mt-1">Share the QR code above</p>
            </div>
          ) : (
            <div className="space-y-2">
              {participants.map((p) => (
                <div key={p.id} className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                  <div className="flex items-center gap-3">
                    {p.photo_url ? (
                      <Image src={p.photo_url} alt={p.name} width={36} height={36} className="w-9 h-9 rounded-xl object-cover" />
                    ) : (
                      <div className="w-9 h-9 bg-white rounded-xl flex items-center justify-center border border-gray-100">
                        <span className="text-base">{p.gender === "male" ? "♂" : p.gender === "female" ? "♀" : "⚪"}</span>
                      </div>
                    )}
                    <div>
                      <span className="font-medium text-gray-900">{p.name}</span>
                      <span className="text-gray-400 text-sm ml-1">({p.age})</span>
                      {p.bio && <p className="text-gray-400 text-xs truncate max-w-[160px]">{p.bio}</p>}
                    </div>
                  </div>
                  <Badge variant="green">✓ Joined</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Button onClick={startEvent} loading={starting} disabled={participants.length < 2} size="lg" className="w-full">
          {starting ? "Starting..." : participants.length < 2 ? "Need at least 2 participants" : `Start Event (${participants.length} joined) →`}
        </Button>
      </div>
    </main>
  );
}
