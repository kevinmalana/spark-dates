import { NextResponse } from 'next/server'

// Migration SQL to run in Supabase SQL Editor
export async function GET() {
  return NextResponse.json({
    message: "Run the SQL at /api/migrate endpoint to get the migration SQL"
  })
}
