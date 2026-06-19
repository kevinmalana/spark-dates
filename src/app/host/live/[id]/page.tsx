"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { generateRoundPairings, calculateMaxRounds } from "@/lib/matching";

interface RoundInfo {
  id: string;
  round_number: number;
  status: string;
  started_at: string;
}

interface ParticipantInfo {
  id: string;
  name: string;
  gender: string;
  checked_in: boolean;
}

export default function HostLive() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.id as string;

  const [eventTitle, setEventTitle] = useState("");
  const [roundDuration, setRoundDuration] = useState(180);
  const [currentRound, setCurrentRound] = useState<RoundInfo | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalRounds, setTotalRounds] = useState(0);
  const [ending, setEnding] = useState(false);
  const [matchCount, setMatchCount] = useState(0);
  const [friendCount, setFriendCount] = useState(0);
  const [participants, setParticipants] = useState<ParticipantInfo[]>([]);
  const [icebreaker, setIcebreaker] = useState<string | null>(null);
  const [votingTimeLeft, setVotingTimeLeft] = useState(0);
  const [autoEnding, setAutoEnding] = useState(false);

  const fetchState = useCallback(async () => {
    const { data: ev } = await supabase
      .from("events")
      .select("title, round_duration_seconds, status")
      .eq("id", eventId)
      .single();

    if (ev) {
      setEventTitle(ev.title);
      setRoundDuration(ev.round_duration_seconds);
    }

    const { data: round } = await supabase
      .from("rounds")
      .select("id, round_number, status, started_at")
      .eq("event_id", eventId)
      .eq("status", "active")
      .order("round_number", { ascending: false })
      .limit(1)
      .single();

    if (round) {
      setCurrentRound(round);
      if (round.started_at) {
        const elapsed = Math.floor((Date.now() - new Date(round.started_at).getTime()) / 1000);
        setTimeLeft(Math.max(0, roundDuration - elapsed));
      }
    }

    const { count } = await supabase
      .from("rounds")
      .select("*", { count: "exact", head: true })
      .eq("event_id", eventId);

    setTotalRounds(count || 0);

    // Fetch participants for connection status
    const { data: parts } = await supabase
      .from("participants")
      .select("id, name, gender, checked_in")
      .eq("event_id", eventId);

    if (parts) setParticipants(parts);
  }, [eventId, roundDuration]);

  // Fetch icebreaker
  const fetchIcebreaker = useCallback(async () => {
    try {
      const res = await fetch("/api/icebreaker");
      const data = await res.json();
      setIcebreaker(data.question);
    } catch {
      setIcebreaker(null);
    }
  }, []);

  useEffect(() => {
    fetchState();
    fetchIcebreaker();

    const channel = supabase
      .channel("host-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "rounds", filter: `event_id=eq.${eventId}` }, () => {
        fetchState();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [eventId, fetchState, fetchIcebreaker]);

  useEffect(() => {
    if (!currentRound || currentRound.status !== "active") return;

    // Date timer
    if (timeLeft > 0) {
      const interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            // Auto-start voting phase when date timer hits 0
            setVotingTimeLeft(30);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }

    // Voting phase timer — auto-advance after 30s
    if (votingTimeLeft > 0) {
      const interval = setInterval(() => {
        setVotingTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            // Auto start next round
            setAutoEnding(true);
            setTimeout(() => {
              endRoundAndStartNext();
              setAutoEnding(false);
              setVotingTimeLeft(0);
            }, 500);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [currentRound, timeLeft, votingTimeLeft]);

  // Dynamic rotation with Round-Robin Tournament algorithm
  const endRoundAndStartNext = async () => {
    if (!currentRound) return;

    // End current round
    await supabase
      .from("rounds")
      .update({ status: "completed", ended_at: new Date().toISOString() })
      .eq("id", currentRound.id);

    // Compute matches for this round
    const { data: matches } = await supabase
      .from("matches")
      .select("id, participant_a_pick, participant_b_pick")
      .eq("round_id", currentRound.id);

    if (matches) {
      for (const m of matches) {
        const aPick = m.participant_a_pick;
        const bPick = m.participant_b_pick;

        if (aPick && bPick) {
          // Both said "yes" = date match
          if (aPick === "yes" && bPick === "yes") {
            await supabase.from("matches").update({ is_mutual: true }).eq("id", m.id);
            setMatchCount((prev) => prev + 1);
          }
          // Both said "friend" = friend match (still count as mutual for chat)
          else if (aPick === "friend" && bPick === "friend") {
            await supabase.from("matches").update({ is_mutual: true }).eq("id", m.id);
            setFriendCount((prev) => prev + 1);
          }
          // One said yes, other said friend = friend match
          else if ((aPick === "yes" && bPick === "friend") || (aPick === "friend" && bPick === "yes")) {
            await supabase.from("matches").update({ is_mutual: true }).eq("id", m.id);
            setFriendCount((prev) => prev + 1);
          }
          else {
            await supabase.from("matches").update({ is_mutual: false }).eq("id", m.id);
          }
        }
      }
    }

    // Get fresh participant list (handles people who left)
    const { data: currentParticipants } = await supabase
      .from("participants")
      .select("id, gender, checked_in")
      .eq("event_id", eventId);

    if (!currentParticipants || currentParticipants.length < 2) {
      await supabase.from("events").update({ status: "completed" }).eq("id", eventId);
      router.push(`/host/results/${eventId}`);
      return;
    }

    const activeParticipants = currentParticipants.filter((p) => p.checked_in);
    const maxRounds = calculateMaxRounds(activeParticipants.length);

    if (currentRound.round_number >= maxRounds) {
      await supabase.from("events").update({ status: "completed" }).eq("id", eventId);
      router.push(`/host/results/${eventId}`);
      return;
    }

    // Create next round
    const nextRoundNum = currentRound.round_number + 1;
    const { data: nextRound } = await supabase
      .from("rounds")
      .insert([{
        event_id: eventId,
        round_number: nextRoundNum,
        status: "active",
        started_at: new Date().toISOString(),
      }])
      .select()
      .single();

    if (!nextRound) return;

    // Generate pairings using round-robin circle method (handles any gender mix)
    const pairings = generateRoundPairings(activeParticipants, nextRoundNum);
    const matchInserts = pairings.map((p) => ({
      round_id: nextRound.id,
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

    setCurrentRound(nextRound);
    setTimeLeft(roundDuration);
    setIcebreaker(null);
    fetchIcebreaker();
  };

  const endEvent = async () => {
    setEnding(true);

    if (currentRound) {
      await supabase
        .from("rounds")
        .update({ status: "completed", ended_at: new Date().toISOString() })
        .eq("id", currentRound.id);
    }

    await supabase.from("events").update({ status: "completed" }).eq("id", eventId);

    // Final match computation
    const { data: allMatches } = await supabase
      .from("matches")
      .select("id, participant_a_pick, participant_b_pick")
      .eq("event_id", eventId);

    if (allMatches) {
      for (const m of allMatches) {
        const aPick = m.participant_a_pick;
        const bPick = m.participant_b_pick;
        if (aPick === "yes" && bPick === "yes") {
          await supabase.from("matches").update({ is_mutual: true }).eq("id", m.id);
        } else if (aPick === "friend" || bPick === "friend") {
          // Friend matches are still mutual for chat access
          if (aPick && bPick && aPick !== "no" && bPick !== "no") {
            await supabase.from("matches").update({ is_mutual: true }).eq("id", m.id);
          }
        } else if (aPick && bPick) {
          await supabase.from("matches").update({ is_mutual: false }).eq("id", m.id);
        }
      }
    }

    router.push(`/host/results/${eventId}`);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const onlineCount = participants.filter((p) => p.checked_in).length;
  const offlineCount = participants.length - onlineCount;

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-lg text-center">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">{eventTitle}</h1>
          <p className="text-gray-400 text-sm mt-1">Host View</p>
        </div>

        {/* Connection status */}
        {offlineCount > 0 && (
          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-3 mb-4">
            <p className="text-amber-700 text-sm font-medium">
              ⚠️ {offlineCount} participant{offlineCount > 1 ? "s" : ""} disconnected
            </p>
            <div className="flex flex-wrap gap-1 mt-2">
              {participants.filter(p => !p.checked_in).map((p) => (
                <span key={p.id} className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                  {p.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Icebreaker */}
        {icebreaker && (
          <div className="bg-purple-50 border border-purple-100 rounded-2xl p-4 mb-4">
            <p className="text-purple-400 text-xs font-medium mb-1">💡 Icebreaker for this round:</p>
            <p className="text-purple-700 font-medium">{icebreaker}</p>
          </div>
        )}

        {/* Timer Card */}
        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm mb-6">
          <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-100 mb-4">
            Round {currentRound?.round_number || "—"} of {totalRounds}
          </div>
          {timeLeft > 0 ? (
            <>
              <div className={`text-8xl font-bold font-mono mb-4 ${timeLeft < 30 ? "text-rose-500 timer-pulse" : "text-gray-900"}`}>
                {formatTime(timeLeft)}
              </div>
              <p className="text-gray-400">Round in progress...</p>
            </>
          ) : votingTimeLeft > 0 ? (
            <>
              <div className="text-7xl font-bold font-mono mb-4 text-purple-500">
                {formatTime(votingTimeLeft)}
              </div>
              <p className="text-purple-400">⚡ Attendees voting — auto-advances in {formatTime(votingTimeLeft)}</p>
            </>
          ) : autoEnding ? (
            <>
              <div className="w-12 h-12 mx-auto mb-4 border-4 border-rose-200 border-t-rose-500 rounded-full animate-spin"></div>
              <p className="text-gray-400">Calculating results...</p>
            </>
          ) : (
            <>
              <div className="text-8xl font-bold font-mono mb-4 text-gray-300">0:00</div>
              <p className="text-gray-400">Round complete</p>
            </>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm text-center">
            <div className="text-2xl font-bold text-rose-500">{matchCount}</div>
            <div className="text-gray-400 text-xs mt-1">Dates</div>
          </div>
          <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm text-center">
            <div className="text-2xl font-bold text-blue-500">{friendCount}</div>
            <div className="text-gray-400 text-xs mt-1">Friends</div>
          </div>
          <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm text-center">
            <div className="text-2xl font-bold text-emerald-500">{onlineCount}</div>
            <div className="text-gray-400 text-xs mt-1">Online</div>
          </div>
        </div>

        {/* Controls */}
        <div className="space-y-3">
          {/* Skip voting — only show during voting phase */}
          {votingTimeLeft > 0 && (
            <button onClick={() => { setVotingTimeLeft(0); setTimeout(() => endRoundAndStartNext(), 100); }} className="bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white font-semibold py-4 rounded-2xl transition-all duration-200 active:scale-95 shadow-lg shadow-rose-200 w-full text-lg">
              Skip Voting → Next Round
            </button>
          )}
          <button onClick={endEvent} disabled={ending} className="bg-white hover:bg-gray-50 text-gray-700 font-medium py-3 px-5 rounded-2xl transition-all border border-gray-200 shadow-sm w-full">
            {ending ? "Ending..." : "End Event"}
          </button>
        </div>
      </div>
    </main>
  );
}
