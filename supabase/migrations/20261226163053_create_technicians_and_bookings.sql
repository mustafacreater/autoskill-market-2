/*
# Create technicians and bookings tables for the customer homepage

1. New Tables
- `technicians` — the public marketplace directory of automotive technicians:
  - `id` (uuid, primary key)
  - `full_name` (text, not null) — technician display name
  - `headline` (text, nullable) — short professional headline
  - `specialities` (text array, not null, default empty) — e.g. 'Auto Body Repair', 'Hybrid & EV Specialist'
  - `city` (text, nullable), `country` (text, nullable) — location
  - `rating` (numeric 0–5, nullable) — average customer rating
  - `review_count` (integer, default 0)
  - `verified` (boolean, default false) — platform verification badge
  - `is_featured` (boolean, default false) — shown in the homepage featured section
  - `avatar_url` (text, nullable)
  - `created_at` (timestamptz, default now)
- `bookings` — service bookings, one owner per row:
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to the signed-in user, references auth.users, on delete cascade)
  - `technician_id` (uuid, nullable, references technicians, on delete set null)
  - `service_type` (text, not null)
  - `status` (text, not null, default 'pending', one of pending/confirmed/in_progress/completed/cancelled)
  - `scheduled_at` (timestamptz, not null)
  - `created_at` (timestamptz, default now)

2. Security
- RLS enabled on both tables.
- `technicians` is an intentionally public directory: SELECT for `anon` and `authenticated` (USING (true) documented as intentional public data). No public write policies; rows are managed with elevated privileges.
- `bookings` is strictly owner-scoped: SELECT/INSERT/UPDATE/DELETE for `authenticated` only, using `auth.uid() = user_id`.
- Grants: SELECT on `technicians` to `anon, authenticated`; full CRUD on `bookings` to `authenticated` only. No sequence grants needed (uuid defaults).

3. Indexes
- `bookings (user_id, scheduled_at)` for the upcoming-bookings query.
- `technicians (is_featured)` for the featured-technicians query.

4. Notes
- No seed/demo rows are inserted; both tables start empty and the UI shows honest empty states.
*/

CREATE TABLE IF NOT EXISTS technicians (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  headline text,
  specialities text[] NOT NULL DEFAULT '{}',
  city text,
  country text,
  rating numeric(2, 1) CHECK (rating >= 0 AND rating <= 5),
  review_count integer NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  verified boolean NOT NULL DEFAULT false,
  is_featured boolean NOT NULL DEFAULT false,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  technician_id uuid REFERENCES technicians (id) ON DELETE SET NULL,
  service_type text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled')),
  scheduled_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS bookings_user_scheduled_idx ON bookings (user_id, scheduled_at);
CREATE INDEX IF NOT EXISTS technicians_featured_idx ON technicians (is_featured) WHERE is_featured;

ALTER TABLE technicians ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON technicians TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON bookings TO authenticated;

DROP POLICY IF EXISTS "Public can view technicians" ON technicians;
CREATE POLICY "Public can view technicians"
ON technicians FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Users can view own bookings" ON bookings;
CREATE POLICY "Users can view own bookings"
ON bookings FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own bookings" ON bookings;
CREATE POLICY "Users can create own bookings"
ON bookings FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own bookings" ON bookings;
CREATE POLICY "Users can update own bookings"
ON bookings FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own bookings" ON bookings;
CREATE POLICY "Users can delete own bookings"
ON bookings FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
