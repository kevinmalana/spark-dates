# SparkDates — Speed Dating Platform

**Live URL:** https://spark-dates.vercel.app
**Repo:** /root/.openclaw/workspace/spark-dates
**Vercel Project:** spark-dates (solous-projects-93efb62d)
**Supabase Project:** pbxzwmkhctzpkncidxin

---

## What It Is

A speed dating event platform. Hosts create events, attendees join via QR code/link (no app, no sign-up), system auto-pairs everyone for timed rounds, attendees privately pick Date/Friend/Pass after each round, mutual matches get revealed + chat.

---

## Stack

| Layer | Tech |
|-------|------|
| Frontend | Next.js 16 (App Router, Turbopack) |
| Styling | Tailwind CSS v4 |
| Database | Supabase (Postgres) |
| Auth | Supabase Auth (email+password) |
| Real-time | Supabase Realtime (WebSockets) |
| Storage | Supabase Storage (avatars bucket) |
| Hosting | Vercel (auto-deploy from CLI) |

---

## Key Files

```
src/
├── app/
│   ├── page.tsx                    # Landing page
│   ├── layout.tsx                  # Root layout (fonts, meta, PWA)
│   ├── providers.tsx               # AuthProvider + ErrorBoundary + CookieConsent
│   ├── error.tsx                   # Global error boundary
│   ├── not-found.tsx               # 404 page
│   ├── sitemap.ts                  # Dynamic sitemap
│   ├── terms/page.tsx              # Terms of Service
│   ├── privacy/page.tsx            # Privacy Policy
│   ├── join/[code]/page.tsx        # Attendee join page
│   ├── event/[id]/page.tsx         # Attendee live event (timer, picks, results)
│   ├── chat/[matchId]/page.tsx     # Post-match real-time chat
│   ├── host/
│   │   ├── create/page.tsx         # Create event form
│   │   ├── login/page.tsx          # Host login
│   │   ├── signup/page.tsx         # Host signup
│   │   ├── events/page.tsx         # Host's event list (auth required)
│   │   ├── dashboard/[id]/page.tsx # Event dashboard (QR code, participants)
│   │   ├── live/[id]/page.tsx      # Host live view (timer, controls)
│   │   └── results/[id]/page.tsx   # Event results (analytics, matches)
│   └── api/
│       ├── health/route.ts         # Health check
│       ├── timer/route.ts          # Server-side timer sync
│       ├── icebreaker/route.ts     # Random icebreaker question
│       ├── analytics/route.ts      # Event analytics
│       ├── upload/route.ts         # Photo upload
│       └── migrate/route.ts        # SQL migration helper
├── components/
│   ├── ui/
│   │   ├── Button.tsx              # Reusable button (primary/secondary/danger/ghost)
│   │   ├── Input.tsx               # Reusable input with label/error
│   │   ├── Card.tsx                # Card, Badge, StatCard components
│   │   ├── Spinner.tsx             # Loading spinner
│   │   └── index.ts                # Barrel export
│   ├── AuthForm.tsx                # Shared auth form wrapper
│   ├── ErrorBoundary.tsx           # React error boundary
│   ├── CookieConsent.tsx           # Cookie consent banner
│   └── FeedbackPrompt.tsx          # Post-event star rating
├── lib/
│   ├── supabase.ts                 # Supabase client (lazy Proxy pattern)
│   ├── auth.tsx                    # Auth context (signIn, signUp, signOut)
│   ├── types.ts                    # TypeScript interfaces
│   └── rate-limit.ts               # Simple in-memory rate limiter
└── proxy.ts                        # Next.js middleware (auth protection)
```

---

## Supabase Schema

```sql
-- Core tables
events          (id, host_name, title, venue, event_date, event_time, round_duration_seconds, max_participants, status, join_code, host_user_id, created_at)
participants    (id, event_id, name, age, gender, photo_url, bio, checked_in, table_number, created_at)
rounds          (id, event_id, round_number, status, started_at, ended_at)
matches         (id, round_id, event_id, participant_a_id, participant_b_id, table_number, participant_a_pick, participant_b_pick, is_mutual, created_at)
messages        (id, match_id, sender_id, content, created_at)
feedback        (id, event_id, participant_id, rating, comment, created_at)
icebreakers     (id, category, question, created_at)

-- Storage
avatars bucket  (public, for participant photos)
```

---

## Key Features

### Core Flow
1. Host creates event → gets QR code + join code
2. Attendees scan QR → enter name/age/gender → join lobby
3. Host hits Start → system auto-pairs everyone, starts timer
4. Rounds rotate automatically (round-robin algorithm)
5. After each round: attendees pick 💜 Date / 🤝 Friend / 👎 Pass
6. After all rounds: mutual matches revealed, chat opens

### Production Features
- **Auth:** Supabase Auth, protected host routes
- **Real-time:** Supabase Realtime for live updates
- **Server-side timer:** `/api/timer` syncs all clients every 5s
- **Heartbeat:** Detects disconnected participants
- **Icebreakers:** Random question shown each round
- **Triple-option picks:** Date / Friend / Pass
- **Post-match chat:** Real-time messaging
- **Analytics:** Match rate, engagement, feedback
- **Photo uploads:** Optional participant photos
- **Feedback:** Star rating after event
- **PWA:** Manifest, theme color, apple touch icon
- **SEO:** OG tags, sitemap, robots.txt
- **Security:** CSP, HSTS, X-Frame-Options, rate limiting
- **Legal:** Terms, Privacy, Cookie consent
- **Error handling:** Error boundaries on all route groups, loading skeletons

---

## Deploy Commands

```bash
# Deploy to Vercel
cd /root/.openclaw/workspace/spark-dates
source /root/.openclaw/secrets/deployment.env
vercel deploy --prod --token "$(cat /tmp/vercel_token)" --yes --archive=tgz --force

# Env vars are already set in Vercel:
# NEXT_PUBLIC_SUPABASE_URL
# NEXT_PUBLIC_SUPABASE_ANON_KEY
# SUPABASE_SERVICE_ROLE_KEY
```

---

## Design System

Light theme, Inter font, rose/pink accent.

| Component | Usage |
|-----------|-------|
| `<Button variant="primary|secondary|danger|ghost" size="sm|md|lg" loading>` | All buttons |
| `<Input label error>` | All form inputs |
| `<Card>` | Content containers |
| `<Badge variant="rose|blue|green|amber|purple|gray">` | Status labels |
| `<StatCard value label color>` | Dashboard stats |
| `<Spinner size="sm|md|lg">` | Loading states |
| `<PageSpinner>` | Full-page loading |
| `<ErrorBoundary>` | Error catching |
| `<AuthForm>` | Login/signup wrapper |

---

## Known Issues / TODO

- Stripe payments not built yet (hosts can't charge for tickets)
- Email notifications not built (no email on join/match)
- Supabase Storage bucket "avatars" needs to be created manually in dashboard
- Icebreakers table needs seeding (SQL in supabase-features.sql)
- Feedback table needs creation (SQL in supabase-features.sql)
- GitHub token expired — deploys are CLI-only, no git push

---

## SQL to Run (if setting up fresh)

```sql
-- Core schema
CREATE TABLE events (...);
CREATE TABLE participants (...);
CREATE TABLE rounds (...);
CREATE TABLE matches (...);
CREATE TABLE messages (...);
CREATE TABLE feedback (...);
CREATE TABLE icebreakers (...);

-- See supabase-schema.sql and supabase-features.sql for full DDL
```
