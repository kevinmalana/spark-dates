import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

// Server-side timer endpoint — returns authoritative time remaining
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const eventId = searchParams.get("eventId");

  if (!eventId) {
    return NextResponse.json({ error: "eventId required" }, { status: 400 });
  }

  try {
    // Get event
    const { data: event } = await getSupabaseAdmin()
      .from("events")
      .select("status, round_duration_seconds")
      .eq("id", eventId)
      .single();

    if (!event || event.status !== "active") {
      return NextResponse.json({ status: event?.status || "unknown", timeLeft: 0 });
    }

    // Get current active round
    const { data: round } = await getSupabaseAdmin()
      .from("rounds")
      .select("id, round_number, started_at, status")
      .eq("event_id", eventId)
      .eq("status", "active")
      .order("round_number", { ascending: false })
      .limit(1)
      .single();

    if (!round || !round.started_at) {
      return NextResponse.json({ status: "active", timeLeft: 0 });
    }

    const elapsed = Math.floor((Date.now() - new Date(round.started_at).getTime()) / 1000);
    const timeLeft = Math.max(0, event.round_duration_seconds - elapsed);

    return NextResponse.json({
      status: "active",
      roundNumber: round.round_number,
      roundId: round.id,
      timeLeft,
      roundDuration: event.round_duration_seconds,
      roundStatus: round.status,
    });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
