-- Icebreaker questions table
CREATE TABLE IF NOT EXISTS icebreakers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL DEFAULT 'general',
  question TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed icebreaker questions
INSERT INTO icebreakers (category, question) VALUES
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
('dating', 'What''s a dealbreaker that others might find surprising?');

-- Participant feedback table
CREATE TABLE IF NOT EXISTS feedback (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  participant_id UUID REFERENCES participants(id) ON DELETE CASCADE,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(event_id, participant_id)
);

CREATE INDEX IF NOT EXISTS idx_feedback_event ON feedback(event_id);
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "feedback_public" ON feedback FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE icebreakers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "icebreakers_public" ON icebreakers FOR ALL USING (true) WITH CHECK (true);
