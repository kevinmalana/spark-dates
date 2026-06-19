-- SparkDates - Speed Dating Platform Schema

-- Events table
CREATE TABLE IF NOT EXISTS events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  host_name TEXT NOT NULL,
  title TEXT NOT NULL,
  venue TEXT NOT NULL,
  event_date DATE NOT NULL,
  event_time TIME NOT NULL,
  round_duration_seconds INTEGER DEFAULT 180,
  max_participants INTEGER DEFAULT 40,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed')),
  join_code TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Participants table
CREATE TABLE IF NOT EXISTS participants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 18 AND age <= 100),
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female', 'non-binary')),
  photo_url TEXT,
  bio TEXT,
  checked_in BOOLEAN DEFAULT FALSE,
  table_number INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(event_id, name, age)
);

-- Rounds table
CREATE TABLE IF NOT EXISTS rounds (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  round_number INTEGER NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'completed')),
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  UNIQUE(event_id, round_number)
);

-- Matches table (pairings per round)
CREATE TABLE IF NOT EXISTS matches (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  round_id UUID REFERENCES rounds(id) ON DELETE CASCADE,
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  participant_a_id UUID REFERENCES participants(id) ON DELETE CASCADE,
  participant_b_id UUID REFERENCES participants(id) ON DELETE CASCADE,
  table_number INTEGER NOT NULL,
  participant_a_pick TEXT CHECK (participant_a_pick IN ('yes', 'friend', 'no')),
  participant_b_pick TEXT CHECK (participant_b_pick IN ('yes', 'friend', 'no')),
  is_mutual BOOLEAN,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_events_join_code ON events(join_code);
CREATE INDEX IF NOT EXISTS idx_participants_event ON participants(event_id);
CREATE INDEX IF NOT EXISTS idx_rounds_event ON rounds(event_id);
CREATE INDEX IF NOT EXISTS idx_matches_event ON matches(event_id);
CREATE INDEX IF NOT EXISTS idx_matches_round ON matches(round_id);

-- RLS policies (allow all for now, tighten later)
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;

-- Allow anonymous read/write for events (public join)
CREATE POLICY "events_public" ON events FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "participants_public" ON participants FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "rounds_public" ON rounds FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "matches_public" ON matches FOR ALL USING (true) WITH CHECK (true);
