import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from("icebreakers")
      .select("question, category")
      .order("RANDOM()")
      .limit(1)
      .single();

    if (error || !data) {
      return NextResponse.json({ question: "What's the best date you've ever been on?", category: "dating" });
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ question: "What's the best date you've ever been on?", category: "dating" });
  }
}
