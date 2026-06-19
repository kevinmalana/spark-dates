"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

interface MutualMatch {
  matchId: string;
  participant_a_id: string;
  participant_b_id: string;
  a_name: string;
  b_name: string;
  matchType: "date" | "friend";
}

interface Analytics {
  participants: { total: number; male: number; female: number };
  rounds: { total: number; completed: number };
  matching: { mutualMatches: number; friendMatches: number; matchRate: string };
  engagement: { rate: string; averageRating: string | null };
}

export default function HostResults() {
  const params = useParams();
  const eventId = params.id as string;

  const [eventTitle, setEventTitle] = useState("");
  const [mutualMatches, setMutualMatches] = useState<MutualMatch[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResults = async () => {
      const { data: ev } = await supabase
        .from("events")
        .select("title")
        .eq("id", eventId)
        .single();

      if (ev) setEventTitle(ev.title);

      // Get all matches with picks
      const { data: matches } = await supabase
        .from("matches")
        .select("id, participant_a_id, participant_b_id, participant_a_pick, participant_b_pick, is_mutual")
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

        const enriched: MutualMatch[] = matches.map((m) => {
          // Determine match type
          const aPick = m.participant_a_pick;
          const bPick = m.participant_b_pick;
          let matchType: "date" | "friend" = "friend";
          if (aPick === "yes" && bPick === "yes") matchType = "date";

          return {
            matchId: m.id,
            participant_a_id: m.participant_a_id,
            participant_b_id: m.participant_b_id,
            a_name: nameMap.get(m.participant_a_id) || "Unknown",
            b_name: nameMap.get(m.participant_b_id) || "Unknown",
            matchType,
          };
        });

        // Sort: date matches first, then friend matches
        enriched.sort((a, b) => (a.matchType === "date" ? -1 : 1));
        setMutualMatches(enriched);
      }

      // Fetch analytics
      try {
        const res = await fetch(`/api/analytics?eventId=${eventId}`);
        const data = await res.json();
        setAnalytics(data);
      } catch {
        // Non-critical
      }

      setLoading(false);
    };

    fetchResults();
  }, [eventId]);

  const exportCSV = () => {
    const dateMatches = mutualMatches.filter((m) => m.matchType === "date");
    const friendMatches = mutualMatches.filter((m) => m.matchType === "friend");

    let csv = "Type,Person 1,Person 2\n";
    dateMatches.forEach((m) => {
      csv += `Date,${m.a_name},${m.b_name}\n`;
    });
    friendMatches.forEach((m) => {
      csv += `Friend,${m.a_name},${m.b_name}\n`;
    });

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sparkdates-${eventId}-matches.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-rose-200 border-t-rose-500 rounded-full animate-spin"></div>
      </main>
    );
  }

  const dateMatches = mutualMatches.filter((m) => m.matchType === "date");
  const friendMatches = mutualMatches.filter((m) => m.matchType === "friend");

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-6 bg-white rounded-3xl shadow-xl shadow-purple-200 flex items-center justify-center">
            <span className="text-4xl">🎉</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">{eventTitle}</h1>
          <p className="text-gray-500 mt-2">Event Complete!</p>
        </div>

        {/* Analytics */}
        {analytics && (
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm mb-6">
            <h2 className="font-bold text-lg mb-4 text-gray-900">📊 Event Analytics</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-rose-500">{analytics.participants.total}</div>
                <div className="text-gray-400 text-xs">Participants</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-500">{analytics.rounds.completed}</div>
                <div className="text-gray-400 text-xs">Rounds</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-emerald-500">{analytics.matching.matchRate}</div>
                <div className="text-gray-400 text-xs">Match Rate</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-500">
                  {analytics.engagement.averageRating || "—"}
                </div>
                <div className="text-gray-400 text-xs">Avg Rating</div>
              </div>
            </div>
          </div>
        )}

        {/* Date Matches */}
        {dateMatches.length > 0 && (
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm mb-4">
            <h2 className="font-bold text-lg mb-4 text-gray-900">💘 Date Matches ({dateMatches.length})</h2>
            <div className="space-y-3">
              {dateMatches.map((m, i) => (
                <div key={i} className="flex items-center gap-3 bg-rose-50 rounded-xl px-4 py-3">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                    <span className="text-rose-500 font-bold">#{i + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-gray-900 truncate">{m.a_name}</span>
                      <span className="text-rose-400 flex-shrink-0">💘</span>
                      <span className="font-bold text-gray-900 truncate">{m.b_name}</span>
                    </div>
                  </div>
                  <Link
                    href={`/chat/${m.matchId}`}
                    className="flex-shrink-0 text-xs bg-white border border-rose-100 text-rose-500 font-medium py-1.5 px-3 rounded-xl hover:bg-rose-50 transition-all inline-block"
                  >
                    Chat
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Friend Matches */}
        {friendMatches.length > 0 && (
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm mb-4">
            <h2 className="font-bold text-lg mb-4 text-gray-900">🤝 Friend Matches ({friendMatches.length})</h2>
            <div className="space-y-3">
              {friendMatches.map((m, i) => (
                <div key={i} className="flex items-center gap-3 bg-blue-50 rounded-xl px-4 py-3">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                    <span className="text-blue-500 font-bold">#{i + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-gray-900 truncate">{m.a_name}</span>
                      <span className="text-blue-400 flex-shrink-0">🤝</span>
                      <span className="font-bold text-gray-900 truncate">{m.b_name}</span>
                    </div>
                  </div>
                  <Link
                    href={`/chat/${m.matchId}`}
                    className="flex-shrink-0 text-xs bg-white border border-blue-100 text-blue-500 font-medium py-1.5 px-3 rounded-xl hover:bg-blue-50 transition-all inline-block"
                  >
                    Chat
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* No matches */}
        {mutualMatches.length === 0 && (
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm mb-4 text-center">
            <div className="text-4xl mb-3">💔</div>
            <p className="text-gray-400">No mutual matches this time.</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 mt-6">
          <button onClick={exportCSV} className="flex-1 bg-white hover:bg-gray-50 text-gray-700 font-medium py-3 rounded-2xl border border-gray-200 shadow-sm transition-all">
            📋 Export CSV
          </button>
          <button
            onClick={() => {
              const text = mutualMatches
                .map((m, i) => `${i + 1}. ${m.a_name} ${m.matchType === "date" ? "💘" : "🤝"} ${m.b_name} (${m.matchType})`)
                .join("\n");
              navigator.clipboard.writeText(text);
            }}
            className="flex-1 bg-white hover:bg-gray-50 text-gray-700 font-medium py-3 rounded-2xl border border-gray-200 shadow-sm transition-all"
          >
            📋 Copy All
          </button>
        </div>
      </div>
    </main>
  );
}
