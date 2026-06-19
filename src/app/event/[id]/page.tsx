"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import FeedbackPrompt from "@/components/FeedbackPrompt";

interface MatchInfo {
  id: string;
  table_number: number;
  partner_name: string;
  partner_age: number;
  partner_gender: string;
  round_id: string;
  round_number: number;
  my_pick?: string;
}

interface MutualMatchResult {
  matchId: string;
  partnerName: string;
}

type PickChoice = "yes" | "friend" | "no";

export default function LiveEvent() {
  const params = useParams();
  const eventId = params.id as string;

  const [participantId, setParticipantId] = useState<string | null>(null);
  const [match, setMatch] = useState<MatchInfo | null>(null);
  const [eventStatus, setEventStatus] = useState<string>("loading");
  const [roundDuration, setRoundDuration] = useState(180);
  const [timeLeft, setTimeLeft] = useState(180);
  const [picking, setPicking] = useState(false);
  const [pickDone, setPickDone] = useState(false);
  const [eventTitle, setEventTitle] = useState("");
  const [participantName, setParticipantName] = useState("");
  const [mutualMatches, setMutualMatches] = useState<MutualMatchResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [icebreaker, setIcebreaker] = useState<string | null>(null);
  const [disconnected, setDisconnected] = useState(false);
  const heartbeatRef = useRef<NodeJS.Timeout | null>(null);
  const lastHeartbeat = useRef<number>(Date.now());

  useEffect(() => {
    const stored = localStorage.getItem(`sparkdates_participant_${eventId}`);
    if (stored) {
      const parsed = JSON.parse(stored);
      setParticipantName(parsed.name);
      setParticipantId(parsed.id);
    }
  }, [eventId]);

  // Heartbeat — detect if connection is lost
  useEffect(() => {
    if (!participantId || eventStatus !== "active") return;

    const sendHeartbeat = async () => {
      try {
        await supabase
          .from("participants")
          .update({ checked_in: true })
          .eq("id", participantId);
        lastHeartbeat.current = Date.now();
        setDisconnected(false);
      } catch {
        setDisconnected(true);
      }
    };

    sendHeartbeat();
    heartbeatRef.current = setInterval(sendHeartbeat, 15000);

    // Check if we haven't heard back
    const disconnectCheck = setInterval(() => {
      if (Date.now() - lastHeartbeat.current > 30000) {
        setDisconnected(true);
      }
    }, 5000);

    return () => {
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
      clearInterval(disconnectCheck);
    };
  }, [participantId, eventStatus]);

  // Fetch icebreaker when round changes
  const fetchIcebreaker = useCallback(async () => {
    try {
      const res = await fetch("/api/icebreaker");
      const data = await res.json();
      setIcebreaker(data.question);
    } catch {
      setIcebreaker(null);
    }
  }, []);

  // Server-side timer sync
  const syncTimer = useCallback(async () => {
    if (eventStatus !== "active") return;
    try {
      const res = await fetch(`/api/timer?eventId=${eventId}`);
      const data = await res.json();
      if (data.timeLeft !== undefined) {
        setTimeLeft(data.timeLeft);
      }
    } catch {
      // Fall back to client-side timer
    }
  }, [eventId, eventStatus]);

  const fetchMatchData = useCallback(async () => {
    if (!participantId) return;

    try {
      const { data: ev } = await supabase
        .from("events")
        .select("status, title, round_duration_seconds")
        .eq("id", eventId)
        .single();

      if (ev) {
        setEventStatus(ev.status);
        setEventTitle(ev.title);
        setRoundDuration(ev.round_duration_seconds);
      }

      if (ev?.status === "completed") {
        const { data: matches } = await supabase
          .from("matches")
          .select("id, participant_a_id, participant_b_id, is_mutual")
          .eq("event_id", eventId)
          .eq("is_mutual", true);

        if (matches) {
          const myMatchPairs = matches.filter(
            (m) => m.participant_a_id === participantId || m.participant_b_id === participantId
          );

          if (myMatchPairs.length > 0) {
            const partnerIds = myMatchPairs.map((m) =>
              m.participant_a_id === participantId ? m.participant_b_id : m.participant_a_id
            );

            const { data: parts } = await supabase
              .from("participants")
              .select("id, name")
              .in("id", partnerIds);

            if (parts) {
              const nameMap = new Map(parts.map((p) => [p.id, p.name]));
              const results: MutualMatchResult[] = myMatchPairs.map((m) => {
                const partnerId = m.participant_a_id === participantId ? m.participant_b_id : m.participant_a_id;
                return {
                  matchId: m.id,
                  partnerName: nameMap.get(partnerId) || "Unknown",
                };
              });
              setMutualMatches(results);
            }
          }
        }
        setShowResults(true);
        return;
      }

      if (ev?.status !== "active") return;

      const { data: round } = await supabase
        .from("rounds")
        .select("id, round_number, started_at")
        .eq("event_id", eventId)
        .eq("status", "active")
        .order("round_number", { ascending: false })
        .limit(1)
        .single();

      if (!round) return;

      if (round.started_at) {
        const elapsed = Math.floor((Date.now() - new Date(round.started_at).getTime()) / 1000);
        setTimeLeft(Math.max(0, roundDuration - elapsed));
      }

      const { data: matchData } = await supabase
        .from("matches")
        .select("id, table_number, participant_a_id, participant_b_id, participant_a_pick, participant_b_pick")
        .eq("round_id", round.id)
        .or(`participant_a_id.eq.${participantId},participant_b_id.eq.${participantId}`)
        .single();

      if (matchData) {
        const isA = matchData.participant_a_id === participantId;
        const partnerId = isA ? matchData.participant_b_id : matchData.participant_a_id;
        const myPick = isA ? matchData.participant_a_pick : matchData.participant_b_pick;

        const { data: partner } = await supabase
          .from("participants")
          .select("name, age, gender")
          .eq("id", partnerId)
          .single();

        if (partner) {
          setMatch({
            id: matchData.id,
            table_number: matchData.table_number,
            partner_name: partner.name,
            partner_age: partner.age,
            partner_gender: partner.gender,
            round_id: round.id,
            round_number: round.round_number,
            my_pick: myPick || undefined,
          });
          setPickDone(!!myPick);
        }
      }
    } catch (err) {
      console.error("Error fetching match data:", err);
    }
  }, [eventId, participantId, roundDuration]);

  useEffect(() => {
    if (!participantId) return;
    fetchMatchData();

    const channel = supabase
      .channel("live-event")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "events", filter: `id=eq.${eventId}` }, () => {
        fetchMatchData();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "rounds", filter: `event_id=eq.${eventId}` }, () => {
        setPickDone(false);
        setMatch(null);
        setIcebreaker(null);
        setTimeout(() => {
          fetchMatchData();
          fetchIcebreaker();
        }, 1000);
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "rounds", filter: `event_id=eq.${eventId}` }, () => {
        setPickDone(false);
        setMatch(null);
        setTimeout(fetchMatchData, 1000);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [eventId, participantId, fetchMatchData, fetchIcebreaker]);

  // Server-side timer sync every 5 seconds
  useEffect(() => {
    if (eventStatus !== "active") return;
    const interval = setInterval(syncTimer, 5000);
    syncTimer(); // Initial sync
    return () => clearInterval(interval);
  }, [eventStatus, syncTimer]);

  // Client-side timer interpolation
  useEffect(() => {
    if (eventStatus !== "active" || timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [eventStatus, timeLeft]);

  const submitPick = async (pick: PickChoice) => {
    if (!match || !participantId) return;
    setPicking(true);

    try {
      const { data: matchData } = await supabase
        .from("matches")
        .select("participant_a_id")
        .eq("id", match.id)
        .single();

      const isParticipantA = matchData?.participant_a_id === participantId;
      const updateField = isParticipantA ? "participant_a_pick" : "participant_b_pick";

      const { error } = await supabase
        .from("matches")
        .update({ [updateField]: pick })
        .eq("id", match.id);

      if (!error) {
        setPickDone(true);
        setMatch((prev) => prev ? { ...prev, my_pick: pick } : prev);
      }
    } catch (err) {
      console.error("Error submitting pick:", err);
    } finally {
      setPicking(false);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Waiting for event
  if (eventStatus === "draft" || eventStatus === "loading") {
    return (
      <main className="min-h-screen gradient-hero flex flex-col items-center justify-center px-4">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto mb-6 bg-white rounded-3xl shadow-xl shadow-rose-200 flex items-center justify-center timer-pulse">
            <span className="text-4xl">💘</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{eventTitle || "Getting ready..."}</h1>
          <p className="text-gray-500">The host will begin shortly. Stay on this page!</p>
          {participantName && (
            <div className="mt-6 inline-flex items-center px-4 py-2 rounded-full bg-white border border-rose-100 text-rose-500 font-medium shadow-sm">
              Welcome, {participantName}!
            </div>
          )}
        </div>
      </main>
    );
  }

  // Results
  if (showResults) {
    return (
      <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 py-12">
        <div className="text-center max-w-sm w-full">
          <div className="w-20 h-20 mx-auto mb-6 bg-white rounded-3xl shadow-xl shadow-purple-200 flex items-center justify-center">
            <span className="text-4xl">🎉</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Event Complete!</h1>

          {mutualMatches.length > 0 ? (
            <>
              <p className="text-xl text-rose-500 font-bold mb-6">
                {mutualMatches.length} mutual match{mutualMatches.length > 1 ? "es" : ""}!
              </p>
              <div className="space-y-3">
                {mutualMatches.map((m, i) => (
                  <div key={i} className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm">
                    <div className="flex items-center gap-4 mb-3">
                      <div className="w-12 h-12 bg-rose-50 rounded-xl flex items-center justify-center">
                        <span className="text-2xl">💜</span>
                      </div>
                      <div className="text-left flex-1">
                        <p className="font-bold text-gray-900">{m.partnerName}</p>
                        <p className="text-emerald-500 text-sm font-medium">It&apos;s a match!</p>
                      </div>
                    </div>
                    <Link
                      href={`/chat/${m.matchId}`}
                      className="w-full bg-gradient-to-r from-rose-500 to-pink-500 text-white font-semibold py-2.5 rounded-2xl text-sm active:scale-95 transition-all block text-center"
                    >
                      💬 Start chatting →
                    </Link>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm">
              <p className="text-gray-500">No mutual matches this time. Keep putting yourself out there! 💪</p>
            </div>
          )}

          {/* Feedback prompt */}
          {participantId && (
            <div className="mt-6">
              <FeedbackPrompt eventId={eventId} participantId={participantId} />
            </div>
          )}
        </div>
      </main>
    );
  }

  // Between rounds
  if (!match) {
    return (
      <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 border-4 border-rose-200 border-t-rose-500 rounded-full animate-spin"></div>
          <h1 className="text-xl font-bold text-gray-900">Between Rounds</h1>
          <p className="text-gray-500 mt-2">Your next date is being set up...</p>
        </div>
      </main>
    );
  }

  // Active date
  return (
    <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
      {/* Disconnect warning */}
      {disconnected && (
        <div className="fixed top-4 left-4 right-4 bg-amber-50 border border-amber-200 rounded-2xl p-3 z-50 text-center">
          <p className="text-amber-700 text-sm font-medium">⚠️ Connection unstable. Reconnecting...</p>
        </div>
      )}

      <div className="w-full max-w-sm text-center">
        {/* Round indicator */}
        <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-100 mb-6">
          Round {match.round_number}
        </div>

        {/* Timer */}
        <div className={`text-9xl font-bold mb-4 font-mono tracking-tighter ${timeLeft < 30 ? "text-rose-500 timer-pulse animate-pulse" : "text-gray-900"}`}>
          {formatTime(timeLeft)}
        </div>

        {/* Icebreaker question */}
        {icebreaker && timeLeft > 0 && (
          <div className="bg-purple-50 border border-purple-100 rounded-2xl px-4 py-3 mb-4">
            <p className="text-purple-600 text-sm font-medium">💡 {icebreaker}</p>
          </div>
        )}

        {/* Voting Phase — blocks partner info so they focus on voting */}
        {!pickDone && timeLeft === 0 && (
          <div className="bg-white border-2 border-rose-200 rounded-3xl p-6 shadow-lg shadow-rose-100 mb-4">
            <p className="text-lg font-bold text-rose-500 mb-4">⚡ How was that date?</p>
            <div className="space-y-2">
              <button
                onClick={() => submitPick("yes")}
                disabled={picking}
                className="w-full bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white font-bold py-4 rounded-2xl text-lg transition-all active:scale-95 shadow-lg shadow-rose-200 flex items-center justify-center gap-3"
              >
                <span className="text-2xl">💜</span>
                <span>Date</span>
                <span className="text-rose-200 text-sm font-normal">— See them again</span>
              </button>
              <button
                onClick={() => submitPick("friend")}
                disabled={picking}
                className="w-full bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold py-4 rounded-2xl text-lg transition-all active:scale-95 border border-blue-100 flex items-center justify-center gap-3"
              >
                <span className="text-2xl">🤝</span>
                <span>Friend</span>
                <span className="text-blue-300 text-sm font-normal">— Great vibe, not romantic</span>
              </button>
              <button
                onClick={() => submitPick("no")}
                disabled={picking}
                className="w-full bg-gray-100 hover:bg-gray-200 text-gray-500 font-medium py-3 rounded-2xl transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <span>👎</span>
                <span>Pass</span>
              </button>
            </div>
          </div>
        )}

        {/* Pick submitted confirmation */}
        {pickDone && (
          <div className="bg-emerald-50 border border-emerald-100 rounded-3xl p-5 shadow-sm mb-4">
            <p className="text-emerald-600 font-bold">✓ Pick submitted</p>
            <p className="text-emerald-400 text-sm mt-1">Waiting for round to end...</p>
          </div>
        )}

        {/* Early voting — subtle hint during the date */}
        {!pickDone && timeLeft > 0 && (
          <div className="space-y-2">
            <p className="text-gray-300 text-xs font-medium uppercase tracking-wide">Vote after timer ends</p>
            <div className="flex gap-2">
              <div className="flex-1 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2 text-center">
                <span className="text-rose-300 text-xs">💜 Date</span>
              </div>
              <div className="flex-1 bg-blue-50 border border-blue-100 rounded-xl px-3 py-2 text-center">
                <span className="text-blue-300 text-xs">🤝 Friend</span>
              </div>
              <div className="flex-1 bg-gray-100 border border-gray-200 rounded-xl px-3 py-2 text-center">
                <span className="text-gray-300 text-xs">👎 Pass</span>
              </div>
            </div>
          </div>
        )}

        {/* Partner Card — hidden during voting, shown during date */}
        {timeLeft > 0 && (
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm">
            <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-rose-100 to-pink-100 rounded-full flex items-center justify-center">
              <span className="text-4xl font-bold text-rose-400">
                {match.partner_name.charAt(0)}
              </span>
            </div>
            <h2 className="text-3xl font-bold text-gray-900">{match.partner_name}</h2>
            <p className="text-gray-500 mt-0.5">Age {match.partner_age}</p>
            <div className="mt-3 inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-100">
              Table {match.table_number}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
