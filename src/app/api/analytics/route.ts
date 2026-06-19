import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

// Get event analytics for hosts
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const eventId = searchParams.get("eventId");

  if (!eventId) {
    return NextResponse.json({ error: "eventId required" }, { status: 400 });
  }

  try {
    // Get participants
    const { data: participants } = await getSupabaseAdmin()
      .from("participants")
      .select("id, gender, checked_in")
      .eq("event_id", eventId);

    if (!participants) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const totalParticipants = participants.length;
    const males = participants.filter((p) => p.gender === "male").length;
    const females = participants.filter((p) => p.gender === "female").length;
    const nonBinary = participants.filter((p) => p.gender === "non-binary").length;

    // Get rounds
    const { data: rounds } = await getSupabaseAdmin()
      .from("rounds")
      .select("id, round_number, status")
      .eq("event_id", eventId);

    const totalRounds = rounds?.length || 0;
    const completedRounds = rounds?.filter((r) => r.status === "completed").length || 0;

    // Get matches
    const { data: matches } = await getSupabaseAdmin()
      .from("matches")
      .select("id, is_mutual, participant_a_pick, participant_b_pick")
      .eq("event_id", eventId);

    const totalMatches = matches?.length || 0;
    const mutualMatches = matches?.filter((m) => m.is_mutual).length || 0;
    const picksSubmitted = matches?.filter((m) => m.participant_a_pick && m.participant_b_pick).length || 0;

    // Match rate = mutual matches / total possible pairings
    const matchRate = totalMatches > 0 ? Math.round((mutualMatches / totalMatches) * 100) : 0;

    // Engagement rate = people who submitted picks / total participants
    const engagementRate = totalParticipants > 0
      ? Math.round((picksSubmitted / totalMatches) * 100)
      : 0;

    // Get feedback
    const { data: feedback } = await getSupabaseAdmin()
      .from("feedback")
      .select("rating, comment")
      .eq("event_id", eventId);

    const avgRating = feedback && feedback.length > 0
      ? (feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length).toFixed(1)
      : null;

    return NextResponse.json({
      participants: {
        total: totalParticipants,
        male: males,
        female: females,
        nonBinary,
      },
      rounds: {
        total: totalRounds,
        completed: completedRounds,
      },
      matching: {
        totalPairs: totalMatches,
        mutualMatches,
        matchRate: `${matchRate}%`,
        picksSubmitted,
      },
      engagement: {
        rate: `${engagementRate}%`,
        feedbackCount: feedback?.length || 0,
        averageRating: avgRating,
      },
    });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
