"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

interface RoundInfo {
  id: string;
  round_number: number;
  status: string;
  started_at: string;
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

    // Get current round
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

    // Count rounds
    const { count } = await supabase
      .from("rounds")
      .select("*", { count: "exact", head: true })
      .eq("event_id", eventId);

    setTotalRounds(count || 0);
  }, [eventId, roundDuration]);

  useEffect(() => {
    fetchState();

    const channel = supabase
      .channel("host-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "rounds", filter: `event_id=eq.${eventId}` }, () => {
        fetchState();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [eventId, fetchState]);

  // Timer
  useEffect(() => {
    if (!currentRound || currentRound.status !== "active" || timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [currentRound, timeLeft]);

  const endRoundAndStartNext = async () => {
    if (!currentRound) return;

    // End current round
    await supabase
      .from("rounds")
      .update({ status: "completed", ended_at: new Date().toISOString() })
      .eq("id", currentRound.id);

    // Compute mutual matches for this round
    const { data: matches } = await supabase
      .from("matches")
      .select("id, participant_a_pick, participant_b_pick")
      .eq("round_id", currentRound.id);

    if (matches) {
      for (const m of matches) {
        if (m.participant_a_pick === "yes" && m.participant_b_pick === "yes") {
          await supabase.from("matches").update({ is_mutual: true }).eq("id", m.id);
          setMatchCount((prev) => prev + 1);
        } else if (m.participant_a_pick && m.participant_b_pick) {
          await supabase.from("matches").update({ is_mutual: false }).eq("id", m.id);
        }
      }
    }

    // Get all participants to determine max rounds
    const { data: participants } = await supabase
      .from("participants")
      .select("id, gender")
      .eq("event_id", eventId);

    if (!participants) return;

    const males = participants.filter((p) => p.gender === "male");
    const females = participants.filter((p) => p.gender === "female");
    const maxRounds = Math.max(males.length, females.length);

    if (currentRound.round_number >= maxRounds) {
      // End event
      await supabase.from("events").update({ status: "completed" }).eq("id", eventId);
      router.push(`/host/results/${eventId}`);
      return;
    }

    // Start next round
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

    // Re-pair participants (rotate)
    const malesList = males.sort(() => Math.random() - 0.5);
    const femalesList = females.sort(() => Math.random() - 0.5);
    const maxPairs = Math.min(malesList.length, femalesList.length);

    const matchInserts = [];
    for (let i = 0; i < maxPairs; i++) {
      // Rotate: shift females by 1
      const femaleIdx = (i + nextRoundNum - 1) % femalesList.length;
      matchInserts.push({
        round_id: nextRound.id,
        event_id: eventId,
        participant_a_id: malesList[i].id,
        participant_b_id: femalesList[femaleIdx].id,
        table_number: i + 1,
      });
    }

    await supabase.from("matches").insert(matchInserts);

    setCurrentRound(nextRound);
    setTimeLeft(roundDuration);
  };

  const endEvent = async () => {
    setEnding(true);

    // End current round if active
    if (currentRound) {
      await supabase
        .from("rounds")
        .update({ status: "completed", ended_at: new Date().toISOString() })
        .eq("id", currentRound.id);
    }

    // Mark event completed
    await supabase.from("events").update({ status: "completed" }).eq("id", eventId);

    // Compute final mutual matches
    const { data: allMatches } = await supabase
      .from("matches")
      .select("id, participant_a_pick, participant_b_pick")
      .eq("event_id", eventId);

    if (allMatches) {
      for (const m of allMatches) {
        if (m.participant_a_pick === "yes" && m.participant_b_pick === "yes") {
          await supabase.from("matches").update({ is_mutual: true }).eq("id", m.id);
        } else if (m.participant_a_pick && m.participant_b_pick) {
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

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-lg text-center">
        <h1 className="text-2xl font-bold mb-1">{eventTitle}</h1>
        <p className="text-gray-500 text-sm mb-8">Host View</p>

        {/* Round Info */}
        <div className="card mb-6">
          <div className="text-sm text-gray-500 mb-2">
            Round {currentRound?.round_number || "—"} of {totalRounds}
          </div>
          <div className={`text-7xl font-bold font-mono mb-4 ${timeLeft < 30 ? "text-red-400 animate-pulse" : "text-white"}`}>
            {formatTime(timeLeft)}
          </div>
          <div className="text-gray-400">
            {timeLeft === 0 ? "Time's up! Ask everyone to submit their picks." : "Round in progress..."}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="card text-center">
            <div className="text-2xl font-bold text-rose-400">{matchCount}</div>
            <div className="text-gray-500 text-sm">Mutual Matches</div>
          </div>
          <div className="card text-center">
            <div className="text-2xl font-bold text-blue-400">{totalRounds}</div>
            <div className="text-gray-500 text-sm">Rounds Done</div>
          </div>
        </div>

        {/* Controls */}
        <div className="space-y-3">
          {timeLeft === 0 && currentRound?.status === "active" && (
            <button onClick={endRoundAndStartNext} className="btn-primary w-full text-lg">
              Next Round →
            </button>
          )}
          <button onClick={endEvent} disabled={ending} className="btn-secondary w-full">
            {ending ? "Ending..." : "End Event Early"}
          </button>
        </div>
      </div>
    </main>
  );
}
