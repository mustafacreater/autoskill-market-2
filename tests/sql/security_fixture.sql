-- Disposable PostgreSQL fixture for the branch's security migrations.
-- This is deliberately isolated from the live Supabase project.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE SCHEMA IF NOT EXISTS auth;
DO $$ BEGIN
  CREATE ROLE anon NOLOGIN;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE ROLE authenticated NOLOGIN;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE ROLE service_role NOLOGIN BYPASSRLS;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid LANGUAGE sql STABLE
AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY,
  role text NOT NULL CHECK (role IN ('customer','technician','admin'))
);
CREATE TABLE public.technician_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  technician_id uuid NOT NULL REFERENCES public.profiles(id),
  title text NOT NULL,
  description text,
  starting_price numeric(12,2) NOT NULL,
  currency text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.portfolio_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  technician_id uuid NOT NULL REFERENCES public.profiles(id),
  title text NOT NULL,
  description text,
  storage_path text NOT NULL,
  media_type text NOT NULL DEFAULT 'image',
  private_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  technician_id uuid NOT NULL REFERENCES public.profiles(id),
  customer_id uuid NOT NULL REFERENCES public.profiles(id),
  booking_id uuid NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technician_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Baseline public role lookup used by the portfolio visibility predicate.
CREATE POLICY "Public technician role lookup" ON public.profiles
  FOR SELECT TO anon, authenticated
  USING (role = 'technician');

GRANT USAGE ON SCHEMA public, auth TO anon, authenticated;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated;
GRANT SELECT (id, role) ON public.profiles TO anon, authenticated;
GRANT SELECT ON public.reviews TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.portfolio_items TO authenticated;

CREATE POLICY "Public technician service read" ON public.technician_services
  FOR SELECT TO anon, authenticated
  USING (is_active);
CREATE POLICY "Portfolio owner can manage" ON public.portfolio_items
  FOR ALL TO authenticated
  USING (auth.uid() = technician_id)
  WITH CHECK (auth.uid() = technician_id);
CREATE POLICY "Reviews customer read" ON public.reviews
  FOR SELECT TO authenticated
  USING (auth.uid() = customer_id);

-- Booking shape matches the fields referenced by the branch hardening function.
CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL,
  technician_id uuid NOT NULL,
  service_id uuid NOT NULL,
  description text,
  scheduled_at timestamptz NOT NULL,
  country text,
  city text,
  currency text NOT NULL DEFAULT 'SAR',
  service_amount numeric(12,2) NOT NULL DEFAULT 100,
  commission_rate numeric(6,4) NOT NULL DEFAULT 0.1,
  platform_fee numeric(12,2) NOT NULL DEFAULT 10,
  technician_amount numeric(12,2) NOT NULL DEFAULT 90,
  payment_status text NOT NULL DEFAULT 'unpaid',
  payment_provider text,
  payment_reference text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
GRANT SELECT, UPDATE ON public.bookings TO authenticated;
CREATE POLICY "Assigned technician can read booking" ON public.bookings
  FOR SELECT TO authenticated
  USING (auth.uid() = technician_id);
CREATE POLICY "Customer can read own booking" ON public.bookings
  FOR SELECT TO authenticated
  USING (auth.uid() = customer_id);
CREATE POLICY "Assigned technician can update booking" ON public.bookings
  FOR UPDATE TO authenticated
  USING (auth.uid() = technician_id)
  WITH CHECK (auth.uid() = technician_id);

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE p.id = auth.uid() AND p.role = 'admin'
) $$;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- Fixed identities used only inside this disposable test database.
INSERT INTO public.profiles (id, role) VALUES
 ('00000000-0000-0000-0000-000000000001','customer'),
 ('00000000-0000-0000-0000-000000000005','customer'),
 ('00000000-0000-0000-0000-000000000002','technician'),
 ('00000000-0000-0000-0000-000000000003','technician'),
 ('00000000-0000-0000-0000-000000000004','admin');
INSERT INTO public.technician_services
 (id, technician_id, title, starting_price, currency, is_active) VALUES
 ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','Active service',50,'SAR',true),
 ('10000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','Inactive service',60,'SAR',false);
INSERT INTO public.portfolio_items
 (id, technician_id, title, storage_path) VALUES
 ('20000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','Public work','tech-2/public.jpg'),
 ('20000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','Hidden work','tech-3/hidden.jpg');
INSERT INTO public.reviews
 (id, technician_id, customer_id, booking_id, rating, comment) VALUES
 ('30000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001',5,'Good repair'),
 ('30000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000005','40000000-0000-0000-0000-000000000002',4,'Another customer review');

-- More than the public RPC maximum, to verify server-side limit clamping.
INSERT INTO public.reviews
  (id, technician_id, customer_id, booking_id, rating, comment)
SELECT gen_random_uuid(),
       '00000000-0000-0000-0000-000000000002',
       '00000000-0000-0000-0000-000000000005',
       gen_random_uuid(),
       5,
       'Limit test review ' || n
FROM generate_series(1,55) AS n;
INSERT INTO public.bookings
 (id, customer_id, technician_id, service_id, scheduled_at) VALUES
 ('40000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001',now()+interval '1 day'),
 ('40000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001',now()+interval '2 days'),
 ('40000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001',now()+interval '3 days');

CREATE OR REPLACE FUNCTION public.test_assert(ok boolean, message text)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF NOT coalesce(ok,false) THEN RAISE EXCEPTION 'TEST FAILED: %', message; END IF;
END $$;
