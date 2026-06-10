"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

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

export default function LiveEvent() {
  const params = useParams();
  const eventId = params.id as string;

  const [participantName, setParticipantName] = useState<string | null>(null);
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [match, setMatch] = useState<MatchInfo | null>(null);
  const [eventStatus, setEventStatus] = useState<string>("loading");
  const [roundDuration, setRoundDuration] = useState(180);
  const [timeLeft, setTimeLeft] = useState(180);
  const [picking, setPicking] = useState(false);
  const [pickDone, setPickDone] = useState(false);
  const [eventTitle, setEventTitle] = useState("");
  const [mutualMatches, setMutualMatches] = useState<string[]>([]);
  const [showResults, setShowResults] = useState(false);

  // Get participant from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(`sparkdates_participant_${eventId}`);
    if (stored) {
      const parsed = JSON.parse(stored);
      setParticipantName(parsed.name);
      setParticipantId(parsed.id);
    }
  }, [eventId]);

  const fetchMatchData = useCallback(async () => {
    if (!participantId) return;

    // Get event status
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
      // Fetch mutual matches
      const { data: matches } = await supabase
        .from("matches")
        .select("participant_a_id, participant_b_id, is_mutual")
        .eq("event_id", eventId)
        .eq("is_mutual", true);

      if (matches) {
        const myMatches = matches
          .filter((m) => m.participant_a_id === participantId || m.participant_b_id === participantId)
          .map((m) => (m.participant_a_id === participantId ? m.participant_b_id : m.participant_a_id));

        // Get names
        if (myMatches.length > 0) {
          const { data: parts } = await supabase
            .from("participants")
            .select("id, name")
            .in("id", myMatches);

          if (parts) {
            setMutualMatches(parts.map((p) => p.name));
          }
        }
      }
      setShowResults(true);
      return;
    }

    if (ev?.status !== "active") return;

    // Get current active round
    const { data: round } = await supabase
      .from("rounds")
      .select("id, round_number, started_at")
      .eq("event_id", eventId)
      .eq("status", "active")
      .order("round_number", { ascending: false })
      .limit(1)
      .single();

    if (!round) return;

    // Calculate time left
    if (round.started_at) {
      const elapsed = Math.floor((Date.now() - new Date(round.started_at).getTime()) / 1000);
      setTimeLeft(Math.max(0, roundDuration - elapsed));
    }

    // Get my match for this round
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

      // Get partner info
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
  }, [eventId, participantId, roundDuration]);

  useEffect(() => {
    if (!participantId) return;
    fetchMatchData();

    // Subscribe to event changes
    const channel = supabase
      .channel("live-event")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "events", filter: `id=eq.${eventId}` }, () => {
        fetchMatchData();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "rounds", filter: `event_id=eq.${eventId}` }, () => {
        setPickDone(false);
        setMatch(null);
        setTimeout(fetchMatchData, 1000);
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
  }, [eventId, participantId, fetchMatchData]);

  // Timer countdown
  useEffect(() => {
    if (eventStatus !== "active" || timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [eventStatus, timeLeft]);

  // Save participant to localStorage on join
  useEffect(() => {
    const checkAndSave = async () => {
      const stored = localStorage.getItem(`sparkdates_participant_${eventId}`);
      if (!stored) {
        // Check if this person joined via the join page
        return;
      }
      const parsed = JSON.parse(stored);
      if (!parsed.id) {
        // Look up participant
        const { data } = await supabase
          .from("participants")
          .select("id")
          .eq("event_id", eventId)
          .eq("name", parsed.name)
          .single();

        if (data) {
          localStorage.setItem(
            `sparkdates_participant_${eventId}`,
            JSON.stringify({ ...parsed, id: data.id })
          );
          setParticipantId(data.id);
        }
      }
    };
    checkAndSave();
  }, [eventId]);

  const submitPick = async (pick: "yes" | "no") => {
    if (!match || !participantId) return;
    setPicking(true);

    const isA = match.id ? true : false; // We'll determine based on the match data
    // Re-fetch to determine if I'm A or B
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

    setPicking(false);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Waiting for event to start
  if (eventStatus === "draft" || eventStatus === "loading") {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center px-4">
        <div className="text-center">
          <div className="text-6xl mb-4 animate-pulse">💘</div>
          <h1 className="text-2xl font-bold mb-2">{eventTitle || "Waiting for event to start..."}</h1>
          <p className="text-gray-400">The host will begin shortly. Stay on this page!</p>
          {participantName && (
            <p className="text-rose-400 mt-4">Welcome, {participantName}!</p>
          )}
        </div>
      </main>
    );
  }

  // Results screen
  if (showResults) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="text-6xl mb-4">🎉</div>
          <h1 className="text-3xl font-bold mb-4">Event Complete!</h1>

          {mutualMatches.length > 0 ? (
            <>
              <p className="text-xl text-rose-400 mb-6">
                You have {mutualMatches.length} mutual match{mutualMatches.length > 1 ? "es" : ""}!
              </p>
              <div className="space-y-3">
                {mutualMatches.map((name, i) => (
                  <div key={i} className="card flex items-center gap-3">
                    <div className="text-2xl">💜</div>
                    <div className="text-left">
                      <p className="font-semibold">{name}</p>
                      <p className="text-green-400 text-sm">It&apos;s a match!</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-gray-400">No mutual matches this time. Keep putting yourself out there! 💪</p>
          )}
        </div>
      </main>
    );
  }

  // No match assigned yet (between rounds)
  if (!match) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center px-4">
        <div className="text-center">
          <div className="text-4xl mb-4 animate-spin">⏳</div>
          <h1 className="text-xl font-bold">Between Rounds</h1>
          <p className="text-gray-400 mt-2">Your next date is being set up...</p>
        </div>
      </main>
    );
  }

  // Active date
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm text-center">
        {/* Round indicator */}
        <div className="text-sm text-gray-500 mb-2">Round {match.round_number}</div>

        {/* Timer */}
        <div className={`text-6xl font-bold mb-6 font-mono ${timeLeft < 30 ? "text-red-400 animate-pulse" : "text-white"}`}>
          {formatTime(timeLeft)}
        </div>

        {/* Partner Card */}
        <div className="card mb-8">
          <div className="text-3xl mb-2">
            {match.partner_gender === "male" ? "♂" : match.partner_gender === "female" ? "♀" : "⚪"}
          </div>
          <h2 className="text-2xl font-bold">{match.partner_name}</h2>
          <p className="text-gray-400">Age {match.partner_age}</p>
          <p className="text-gray-500 text-sm mt-2">Table {match.table_number}</p>
        </div>

        {/* Pick buttons */}
        {pickDone ? (
          <div className="p-4 bg-gray-800 rounded-xl">
            <p className="text-green-400">✓ Pick submitted</p>
            <p className="text-gray-500 text-sm mt-1">Waiting for round to end...</p>
          </div>
        ) : timeLeft === 0 ? (
          <div className="space-y-3">
            <p className="text-gray-400 mb-4">How was that date?</p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => submitPick("yes")}
                disabled={picking}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-4 rounded-xl text-xl transition-all active:scale-95"
              >
                👍 Yes
              </button>
              <button
                onClick={() => submitPick("no")}
                disabled={picking}
                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-4 rounded-xl text-xl transition-all active:scale-95"
              >
                👎 No
              </button>
            </div>
          </div>
        ) : (
          <p className="text-gray-500 text-sm">Get to know each other! 💬</p>
        )}
      </div>
    </main>
  );
}
