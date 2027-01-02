-- Role-based assertions against the exact branch migration files.
\set ON_ERROR_STOP on
BEGIN;

-- Anonymous users see only portfolio metadata for technicians with an active service.
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub','',true);
SELECT public.test_assert(
  (SELECT count(id) = 1 FROM public.portfolio_items),
  'anon must see only active-service technician portfolio'
);
SELECT public.test_assert(
  (SELECT count(id) = 1 FROM public.technician_services),
  'anon must see only active services'
);
SELECT public.test_assert(
  NOT has_table_privilege('anon','public.reviews','SELECT'),
  'anon must not read the underlying reviews table'
);
SELECT public.test_assert(
  (SELECT count(*) = 20 FROM public.get_public_technician_reviews('00000000-0000-0000-0000-000000000002', 20)),
  'public review RPC returns reviews for active technician'
);
SELECT public.test_assert(
  (SELECT count(*) = 50 FROM public.get_public_technician_reviews('00000000-0000-0000-0000-000000000002', 100)),
  'public review RPC clamps requested limit to 50'
);
SELECT public.test_assert(
  (SELECT count(*) = 0 FROM public.get_public_technician_reviews('00000000-0000-0000-0000-000000000003', 20)),
  'public review RPC hides technicians without active services'
);
RESET ROLE;

-- Authenticated technician retains owner access, but not another technician's data.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
SELECT public.test_assert(
  (SELECT count(id) = 1 FROM public.portfolio_items WHERE technician_id = auth.uid()),
  'technician can read own portfolio'
);
SELECT public.test_assert(
  (SELECT count(id) = 0 FROM public.portfolio_items WHERE technician_id = '00000000-0000-0000-0000-000000000003'),
  'technician cannot read another technician portfolio'
);
RESET ROLE;

-- Authenticated customers can read only reviews they own.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
SELECT public.test_assert(
  (SELECT count(id) = 1 FROM public.reviews),
  'customer can read only their own review'
);
RESET ROLE;

-- Customers can read only their own bookings and cannot directly update them.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
SELECT public.test_assert(
  (SELECT count(*) = 2 FROM public.bookings),
  'customer can read only their own bookings'
);
SELECT public.test_assert(
  (SELECT count(*) = 0 FROM public.bookings WHERE id='40000000-0000-0000-0000-000000000003'),
  'customer cannot read another customer booking'
);
UPDATE public.bookings SET status='cancelled'
WHERE id='40000000-0000-0000-0000-000000000001';
UPDATE public.bookings SET status='cancelled'
WHERE id='40000000-0000-0000-0000-000000000003';
RESET ROLE;
SELECT public.test_assert(
  (SELECT status='pending' FROM public.bookings WHERE id='40000000-0000-0000-0000-000000000001'),
  'customer cannot directly update own booking status'
);
SELECT public.test_assert(
  (SELECT status='pending' FROM public.bookings WHERE id='40000000-0000-0000-0000-000000000003'),
  'customer cannot update another customer booking'
);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000005',true);
SELECT public.test_assert(
  (SELECT count(*) = 1 FROM public.bookings),
  'second customer can read their own booking only'
);
RESET ROLE;

-- Booking status trigger: valid forward transitions pass; invalid transitions and protected fields fail.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
UPDATE public.bookings SET status='accepted' WHERE id='40000000-0000-0000-0000-000000000001';
SELECT public.test_assert(
  (SELECT status='accepted' FROM public.bookings WHERE id='40000000-0000-0000-0000-000000000001'),
  'pending to accepted transition should pass'
);
DO $test$
BEGIN
  BEGIN
    UPDATE public.bookings SET status='completed' WHERE id='40000000-0000-0000-0000-000000000001';
    RAISE EXCEPTION 'TEST FAILED: accepted to completed must be rejected';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $test$;

UPDATE public.bookings SET status='in_progress'
WHERE id='40000000-0000-0000-0000-000000000001';
SELECT public.test_assert(
  (SELECT status='in_progress' FROM public.bookings WHERE id='40000000-0000-0000-0000-000000000001'),
  'accepted to in_progress transition should pass'
);
UPDATE public.bookings SET status='completed'
WHERE id='40000000-0000-0000-0000-000000000001';
SELECT public.test_assert(
  (SELECT status='completed' FROM public.bookings WHERE id='40000000-0000-0000-0000-000000000001'),
  'in_progress to completed transition should pass'
);
DO $test$
BEGIN
  BEGIN
    UPDATE public.bookings SET service_amount=1 WHERE id='40000000-0000-0000-0000-000000000002';
    RAISE EXCEPTION 'TEST FAILED: changing service_amount must be rejected';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $test$;
RESET ROLE;

-- A different technician is rejected by row-level security.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',true);
SELECT public.test_assert(
  (SELECT count(*)=0 FROM public.bookings WHERE id='40000000-0000-0000-0000-000000000001'),
  'other technician cannot read assigned booking'
);
UPDATE public.bookings SET status='declined' WHERE id='40000000-0000-0000-0000-000000000001';
RESET ROLE;
SELECT public.test_assert(
  (SELECT status='completed' FROM public.bookings WHERE id='40000000-0000-0000-0000-000000000001'),
  'other technician cannot change an assigned booking'
);

ROLLBACK;
