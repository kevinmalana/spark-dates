"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

interface MutualMatch {
  participant_a_id: string;
  participant_b_id: string;
  a_name: string;
  b_name: string;
}

export default function HostResults() {
  const params = useParams();
  const eventId = params.id as string;

  const [eventTitle, setEventTitle] = useState("");
  const [mutualMatches, setMutualMatches] = useState<MutualMatch[]>([]);
  const [totalParticipants, setTotalParticipants] = useState(0);
  const [totalRounds, setTotalRounds] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResults = async () => {
      const { data: ev } = await supabase
        .from("events")
        .select("title")
        .eq("id", eventId)
        .single();

      if (ev) setEventTitle(ev.title);

      // Get mutual matches
      const { data: matches } = await supabase
        .from("matches")
        .select("participant_a_id, participant_b_id")
        .eq("event_id", eventId)
        .eq("is_mutual", true);

      if (matches && matches.length > 0) {
        const allIds = new Set<string>();
        matches.forEach((m) => {
          allIds.add(m.participant_a_id);
          allIds.add(m.participant_b_id);
        });

        const { data: parts } = await supabase
          .from("participants")
          .select("id, name")
          .in("id", Array.from(allIds));

        const nameMap = new Map<string, string>();
        parts?.forEach((p) => nameMap.set(p.id, p.name));

        const enriched = matches.map((m) => ({
          ...m,
          a_name: nameMap.get(m.participant_a_id) || "Unknown",
          b_name: nameMap.get(m.participant_b_id) || "Unknown",
        }));

        setMutualMatches(enriched);
      }

      // Counts
      const { count: pCount } = await supabase
        .from("participants")
        .select("*", { count: "exact", head: true })
        .eq("event_id", eventId);

      const { count: rCount } = await supabase
        .from("rounds")
        .select("*", { count: "exact", head: true })
        .eq("event_id", eventId);

      setTotalParticipants(pCount || 0);
      setTotalRounds(rCount || 0);
      setLoading(false);
    };

    fetchResults();
  }, [eventId]);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-gray-400">Loading results...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-8 max-w-lg mx-auto">
      <div className="text-center mb-8">
        <div className="text-5xl mb-4">🎉</div>
        <h1 className="text-3xl font-bold">{eventTitle}</h1>
        <p className="text-gray-400 mt-2">Event Complete!</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="card text-center">
          <div className="text-2xl font-bold text-blue-400">{totalParticipants}</div>
          <div className="text-gray-500 text-xs">Participants</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold text-purple-400">{totalRounds}</div>
          <div className="text-gray-500 text-xs">Rounds</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold text-rose-400">{mutualMatches.length}</div>
          <div className="text-gray-500 text-xs">Mutual Matches</div>
        </div>
      </div>

      {/* Mutual Matches */}
      <div className="card">
        <h2 className="font-semibold text-lg mb-4">💘 Mutual Matches</h2>

        {mutualMatches.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No mutual matches this time.</p>
        ) : (
          <div className="space-y-3">
            {mutualMatches.map((m, i) => (
              <div key={i} className="flex items-center justify-between bg-gray-800 rounded-lg px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="text-rose-400 font-bold">#{i + 1}</span>
                  <div>
                    <span className="font-medium">{m.a_name}</span>
                    <span className="text-gray-500 mx-2">💘</span>
                    <span className="font-medium">{m.b_name}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="mt-8 space-y-3">
        <button
          onClick={() => {
            const text = mutualMatches
              .map((m, i) => `${i + 1}. ${m.a_name} 💘 ${m.b_name}`)
              .join("\n");
            navigator.clipboard.writeText(text);
            alert("Matches copied to clipboard!");
          }}
          className="btn-secondary w-full"
        >
          📋 Copy Matches
        </button>
      </div>
    </main>
  );
}
