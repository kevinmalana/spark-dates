import { NextRequest, NextResponse } from 'next/server'

const MIGRATION_TOKEN = process.env.MIGRATION_SECRET || 'sparkdates-migrate-2026'

// POST /api/migrate?secret=TOKEN
// This endpoint applies DB schema migrations.
// Called once after deployment.
export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const secret = searchParams.get('secret')

  if (secret !== MIGRATION_TOKEN) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

  // We'll use the pg library to run raw SQL
  // The pg connection string for Supabase uses the pooler
  const { Pool } = await import('pg')

  // Try multiple connection strings
  const connectionStrings = [
    // Session pooler (IPv4)
    `postgresql://postgres.pbxzwmkhctzpkncidxin:${process.env.DB_PASSWORD || 'postgres'}@aws-0-ap-southeast-2.pooler.supabase.com:5432/postgres`,
    // Direct connection
    `postgresql://postgres:${process.env.DB_PASSWORD || 'postgres'}@db.pbxzwmkhctzpkncidxin.supabase.co:5432/postgres`,
  ]

  const migrations = [
    `ALTER TABLE public.events ADD COLUMN IF NOT EXISTS host_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL`,
    `CREATE INDEX IF NOT EXISTS events_host_user_id_idx ON public.events(host_user_id)`,
    `CREATE TABLE IF NOT EXISTS public.messages (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
      sender_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
      content TEXT NOT NULL CHECK (char_length(content) > 0 AND char_length(content) <= 1000),
      created_at TIMESTAMPTZ DEFAULT now() NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS messages_match_id_idx ON public.messages(match_id)`,
    `ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY`,
    `DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'messages' AND policyname = 'Read messages') THEN
        CREATE POLICY "Read messages" ON public.messages FOR SELECT USING (true);
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'messages' AND policyname = 'Insert messages') THEN
        CREATE POLICY "Insert messages" ON public.messages FOR INSERT WITH CHECK (true);
      END IF;
    END $$`,
    `ALTER TABLE public.events ENABLE ROW LEVEL SECURITY`,
    `DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'events' AND policyname = 'Public read events') THEN
        CREATE POLICY "Public read events" ON public.events FOR SELECT USING (true);
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'events' AND policyname = 'Anyone can create events') THEN
        CREATE POLICY "Anyone can create events" ON public.events FOR INSERT WITH CHECK (true);
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'events' AND policyname = 'Hosts update own events') THEN
        CREATE POLICY "Hosts update own events" ON public.events FOR UPDATE USING (host_user_id IS NULL OR host_user_id = auth.uid());
      END IF;
    END $$`,
    `ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY`,
    `DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'participants' AND policyname = 'Public read participants') THEN
        CREATE POLICY "Public read participants" ON public.participants FOR SELECT USING (true);
        CREATE POLICY "Anyone can join" ON public.participants FOR INSERT WITH CHECK (true);
        CREATE POLICY "Update participants" ON public.participants FOR UPDATE USING (true);
      END IF;
    END $$`,
    `ALTER TABLE public.rounds ENABLE ROW LEVEL SECURITY`,
    `DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'rounds' AND policyname = 'Public read rounds') THEN
        CREATE POLICY "Public read rounds" ON public.rounds FOR SELECT USING (true);
        CREATE POLICY "Create rounds" ON public.rounds FOR INSERT WITH CHECK (true);
        CREATE POLICY "Update rounds" ON public.rounds FOR UPDATE USING (true);
      END IF;
    END $$`,
    `ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY`,
    `DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'matches' AND policyname = 'Public read matches') THEN
        CREATE POLICY "Public read matches" ON public.matches FOR SELECT USING (true);
        CREATE POLICY "Create matches" ON public.matches FOR INSERT WITH CHECK (true);
        CREATE POLICY "Update matches" ON public.matches FOR UPDATE USING (true);
      END IF;
    END $$`,
    // Fix matches CHECK constraint to allow 'friend' pick
    `ALTER TABLE public.matches DROP CONSTRAINT IF EXISTS matches_participant_a_pick_check`,
    `ALTER TABLE public.matches ADD CONSTRAINT matches_participant_a_pick_check CHECK (participant_a_pick IN ('yes', 'friend', 'no'))`,
    `ALTER TABLE public.matches DROP CONSTRAINT IF EXISTS matches_participant_b_pick_check`,
    `ALTER TABLE public.matches ADD CONSTRAINT matches_participant_b_pick_check CHECK (participant_b_pick IN ('yes', 'friend', 'no'))`,
    // Icebreakers table
    `CREATE TABLE IF NOT EXISTS public.icebreakers (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      category TEXT NOT NULL DEFAULT 'general',
      question TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )`,
    `ALTER TABLE public.icebreakers ENABLE ROW LEVEL SECURITY`,
    `DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'icebreakers' AND policyname = 'icebreakers_public') THEN
        CREATE POLICY "icebreakers_public" ON public.icebreakers FOR ALL USING (true) WITH CHECK (true);
      END IF;
    END $$`,
    // Seed icebreaker questions
    `INSERT INTO public.icebreakers (category, question) VALUES
    ('travel', 'What''s the most spontaneous trip you''ve ever taken?'),
    ('travel', 'If you could live anywhere for a year, where would it be?'),
    ('travel', 'What''s on your bucket list destination?'),
    ('food', 'What''s your go-to comfort food?'),
    ('food', 'If you could only eat one cuisine forever, what would it be?'),
    ('food', 'What''s the weirdest thing you''ve ever eaten?'),
    ('hobbies', 'What hobby would you pick up if time and money weren''t an issue?'),
    ('hobbies', 'What''s something you''re secretly really good at?'),
    ('hobbies', 'What''s the last thing that made you lose track of time?'),
    ('philosophy', 'If you could have dinner with anyone, dead or alive, who?'),
    ('philosophy', 'What''s a belief you held strongly 5 years ago but have since changed?'),
    ('philosophy', 'What''s the best piece of advice you''ve ever received?'),
    ('fun', 'What''s your most unpopular opinion?'),
    ('fun', 'If you were a superhero, what would your useless power be?'),
    ('fun', 'What''s the most embarrassing thing that happened to you on a date?'),
    ('fun', 'What''s your go-to karaoke song?'),
    ('work', 'What''s the worst job you''ve ever had?'),
    ('work', 'If you won the lottery tomorrow, what would you do first?'),
    ('work', 'What''s a skill you wish you had?'),
    ('deep', 'What''s something you''re proud of that most people don''t know about?'),
    ('deep', 'What''s the kindest thing a stranger has done for you?'),
    ('deep', 'What''s a fear you''ve overcome?'),
    ('dating', 'What''s your idea of a perfect first date?'),
    ('dating', 'What''s the greenest flag you look for in someone?'),
    ('dating', 'What''s a dealbreaker that others might find surprising?')
    ON CONFLICT DO NOTHING`,
    // Feedback table
    `CREATE TABLE IF NOT EXISTS public.feedback (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
      participant_id UUID REFERENCES public.participants(id) ON DELETE CASCADE,
      rating INTEGER CHECK (rating >= 1 AND rating <= 5),
      comment TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(event_id, participant_id)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_feedback_event ON public.feedback(event_id)`,
    `ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY`,
    `DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'feedback' AND policyname = 'feedback_public') THEN
        CREATE POLICY "feedback_public" ON public.feedback FOR ALL USING (true) WITH CHECK (true);
      END IF;
    END $$`,
  ]

  const results: { step: string; status: string; error?: string }[] = []

  let connected = false
  let pool: InstanceType<typeof Pool> | null = null

  for (const connString of connectionStrings) {
    try {
      pool = new Pool({
        connectionString: connString,
        ssl: { rejectUnauthorized: false },
        connectionTimeoutMillis: 8000,
        max: 1,
      })
      await pool.query('SELECT 1')
      connected = true
      results.push({ step: 'DB connection', status: 'OK' })
      break
    } catch (e) {
      results.push({ step: 'DB connection attempt', status: 'failed', error: String(e) })
      pool = null
    }
  }

  if (!connected || !pool) {
    // Return the SQL for manual execution
    return NextResponse.json({
      error: 'Could not connect to database. Run the SQL manually.',
      manualSql: migrations.join(';\n\n'),
      results,
    }, { status: 503 })
  }

  for (const sql of migrations) {
    const label = sql.substring(0, 60).replace(/\s+/g, ' ')
    try {
      await pool.query(sql)
      results.push({ step: label, status: 'OK' })
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e)
      // Ignore "already exists" errors
      if (msg.includes('already exists') || msg.includes('42710') || msg.includes('42P07')) {
        results.push({ step: label, status: 'already exists (OK)' })
      } else {
        results.push({ step: label, status: 'ERROR', error: msg })
      }
    }
  }

  await pool.end()

  return NextResponse.json({ success: true, results })
}

// GET returns the SQL for manual execution
export async function GET() {
  const sql = `-- SparkDates Production Migration
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/pbxzwmkhctzpkncidxin/sql/new

-- 1. Add host_user_id to events
ALTER TABLE public.events 
  ADD COLUMN IF NOT EXISTS host_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS events_host_user_id_idx ON public.events(host_user_id);

-- 2. Create messages table
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) > 0 AND char_length(content) <= 1000),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS messages_match_id_idx ON public.messages(match_id);

-- 3. Enable RLS + policies
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read messages" ON public.messages FOR SELECT USING (true);
CREATE POLICY "Insert messages" ON public.messages FOR INSERT WITH CHECK (true);

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read events" ON public.events FOR SELECT USING (true);
CREATE POLICY "Anyone can create events" ON public.events FOR INSERT WITH CHECK (true);
CREATE POLICY "Hosts update own events" ON public.events FOR UPDATE USING (host_user_id IS NULL OR host_user_id = auth.uid());

ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read participants" ON public.participants FOR SELECT USING (true);
CREATE POLICY "Anyone can join" ON public.participants FOR INSERT WITH CHECK (true);
CREATE POLICY "Update participants" ON public.participants FOR UPDATE USING (true);

ALTER TABLE public.rounds ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read rounds" ON public.rounds FOR SELECT USING (true);
CREATE POLICY "Create rounds" ON public.rounds FOR INSERT WITH CHECK (true);
CREATE POLICY "Update rounds" ON public.rounds FOR UPDATE USING (true);

ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read matches" ON public.matches FOR SELECT USING (true);
CREATE POLICY "Create matches" ON public.matches FOR INSERT WITH CHECK (true);
CREATE POLICY "Update matches" ON public.matches FOR UPDATE USING (true);

-- 4. Avatars storage bucket (run in Storage tab)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT DO NOTHING;
-- CREATE POLICY "View avatars" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
-- CREATE POLICY "Upload avatars" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'avatars');
-- CREATE POLICY "Update avatars" ON storage.objects FOR UPDATE USING (bucket_id = 'avatars');`

  return new NextResponse(sql, { headers: { 'Content-Type': 'text/plain' } })
}
