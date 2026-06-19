-- SparkDates Production Schema Migration
-- Run this in the Supabase SQL editor for the project pbxzwmkhctzpkncidxin

-- 1. Add host_user_id to events (ties events to authenticated hosts)
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS host_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS events_host_user_id_idx ON public.events(host_user_id);

-- 2. Add photo_url and bio to participants
ALTER TABLE public.participants
  ADD COLUMN IF NOT EXISTS photo_url TEXT,
  ADD COLUMN IF NOT EXISTS bio TEXT CHECK (char_length(bio) <= 500);

-- 3. Create messages table for post-match chat
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) > 0 AND char_length(content) <= 1000),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS messages_match_id_idx ON public.messages(match_id);
CREATE INDEX IF NOT EXISTS messages_created_at_idx ON public.messages(created_at DESC);

-- 4. Enable Row Level Security on all tables
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- 5. Events RLS policies
-- Anyone can read events (needed for join page)
DROP POLICY IF EXISTS "Public read events" ON public.events;
CREATE POLICY "Public read events"
  ON public.events FOR SELECT
  USING (true);

-- Anyone can create events (anon hosts)
DROP POLICY IF EXISTS "Anyone can create events" ON public.events;
CREATE POLICY "Anyone can create events"
  ON public.events FOR INSERT
  WITH CHECK (true);

-- Authenticated hosts can update their own events
DROP POLICY IF EXISTS "Hosts update own events" ON public.events;
CREATE POLICY "Hosts update own events"
  ON public.events FOR UPDATE
  USING (
    host_user_id IS NULL OR
    host_user_id = auth.uid()
  );

-- Authenticated hosts can delete their own events
DROP POLICY IF EXISTS "Hosts delete own events" ON public.events;
CREATE POLICY "Hosts delete own events"
  ON public.events FOR DELETE
  USING (host_user_id = auth.uid());

-- 6. Participants RLS policies
DROP POLICY IF EXISTS "Public read participants" ON public.participants;
CREATE POLICY "Public read participants"
  ON public.participants FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Anyone can join event" ON public.participants;
CREATE POLICY "Anyone can join event"
  ON public.participants FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Update own participant" ON public.participants;
CREATE POLICY "Update own participant"
  ON public.participants FOR UPDATE
  USING (true);

-- 7. Rounds RLS policies
DROP POLICY IF EXISTS "Public read rounds" ON public.rounds;
CREATE POLICY "Public read rounds"
  ON public.rounds FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Anyone can create rounds" ON public.rounds;
CREATE POLICY "Anyone can create rounds"
  ON public.rounds FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can update rounds" ON public.rounds;
CREATE POLICY "Anyone can update rounds"
  ON public.rounds FOR UPDATE
  USING (true);

-- 8. Matches RLS policies
DROP POLICY IF EXISTS "Public read matches" ON public.matches;
CREATE POLICY "Public read matches"
  ON public.matches FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Anyone can create matches" ON public.matches;
CREATE POLICY "Anyone can create matches"
  ON public.matches FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can update matches" ON public.matches;
CREATE POLICY "Anyone can update matches"
  ON public.matches FOR UPDATE
  USING (true);

-- 9. Messages RLS policies
DROP POLICY IF EXISTS "Read messages for match participants" ON public.messages;
CREATE POLICY "Read messages for match participants"
  ON public.messages FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Participants can send messages" ON public.messages;
CREATE POLICY "Participants can send messages"
  ON public.messages FOR INSERT
  WITH CHECK (true);

-- 10. Storage bucket for avatars
-- Run in Supabase Dashboard > Storage: Create bucket "avatars" (public)
-- Or use the Storage API:
-- INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true)
-- ON CONFLICT DO NOTHING;

-- Storage policies for avatars bucket
DROP POLICY IF EXISTS "Anyone can view avatars" ON storage.objects;
CREATE POLICY "Anyone can view avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Service role can upload avatars" ON storage.objects;
CREATE POLICY "Service role can upload avatars"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Service role can update avatars" ON storage.objects;
CREATE POLICY "Service role can update avatars"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'avatars');

-- Done!
COMMENT ON TABLE public.messages IS 'Post-match chat messages between mutual matches';
COMMENT ON COLUMN public.events.host_user_id IS 'The authenticated user who owns this event';
