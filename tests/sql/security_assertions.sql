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
  has_column_privilege('anon','public.portfolio_items','storage_path','SELECT')
  AND has_column_privilege('anon','public.portfolio_items','title','SELECT')
  AND NOT has_column_privilege('anon','public.portfolio_items','private_notes','SELECT'),
  'anonymous portfolio access is limited to explicitly granted metadata columns'
);
SELECT public.test_assert(
  has_column_privilege('anon','public.technician_services','starting_price','SELECT')
  AND NOT has_table_privilege('anon','public.technician_services','INSERT')
  AND NOT has_table_privilege('anon','public.technician_services','UPDATE')
  AND NOT has_table_privilege('anon','public.technician_services','DELETE'),
  'anonymous users can read service fields but cannot modify services'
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
UPDATE public.portfolio_items SET title='Updated own work'
WHERE id='20000000-0000-0000-0000-000000000001';
SELECT public.test_assert(
  (SELECT title='Updated own work' FROM public.portfolio_items WHERE id='20000000-0000-0000-0000-000000000001'),
  'technician can update own portfolio metadata'
);
INSERT INTO public.portfolio_items (technician_id,title,storage_path)
VALUES (auth.uid(),'Temporary own item','tech-2/temp.jpg');
SELECT public.test_assert(
  (SELECT count(*)=2 FROM public.portfolio_items WHERE technician_id=auth.uid()),
  'technician can add own portfolio item'
);
DELETE FROM public.portfolio_items WHERE storage_path='tech-2/temp.jpg';
SELECT public.test_assert(
  (SELECT count(*)=1 FROM public.portfolio_items WHERE technician_id=auth.uid()),
  'technician can delete own portfolio item'
);
UPDATE public.portfolio_items SET title='Tampered other work'
WHERE id='20000000-0000-0000-0000-000000000002';
RESET ROLE;
SELECT public.test_assert(
  (SELECT title='Hidden work' FROM public.portfolio_items WHERE id='20000000-0000-0000-0000-000000000002'),
  'technician cannot modify another technician portfolio'
);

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
DECLARE
  statement text;
  protected_updates text[] := ARRAY[
    'UPDATE public.bookings SET id=''40000000-0000-0000-0000-000000000099'' WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET customer_id=''00000000-0000-0000-0000-000000000005'' WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET technician_id=''00000000-0000-0000-0000-000000000003'' WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET service_id=''10000000-0000-0000-0000-000000000002'' WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET description=''tampered'' WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET scheduled_at=now()+interval ''9 days'' WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET country=''XX'' WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET city=''Tampered'' WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET currency=''USD'' WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET service_amount=1 WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET commission_rate=0.2 WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET platform_fee=1 WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET technician_amount=1 WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET payment_status=''paid'' WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET payment_provider=''tampered'' WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET payment_reference=''tampered'' WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET created_at=now()-interval ''1 year'' WHERE id=''40000000-0000-0000-0000-000000000002''',
    'UPDATE public.bookings SET updated_at=now()+interval ''1 day'' WHERE id=''40000000-0000-0000-0000-000000000002'''
  ];
BEGIN
  FOREACH statement IN ARRAY protected_updates LOOP
    BEGIN
      EXECUTE statement;
      RAISE EXCEPTION 'TEST FAILED: protected booking update was accepted: %', statement;
    EXCEPTION WHEN insufficient_privilege THEN
      NULL;
    END;
  END LOOP;
END $test$;
SELECT public.test_assert(
  (SELECT status='pending' AND service_amount=100 FROM public.bookings WHERE id='40000000-0000-0000-0000-000000000002'),
  'all protected-field update attempts leave the booking unchanged'
);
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

-- Booking email events are created only for committed booking inserts/status changes.
SELECT public.test_assert(
  (SELECT count(*) = 6 FROM public.booking_email_outbox WHERE booking_id='40000000-0000-0000-0000-000000000001'),
  'each of the three valid booking status events creates one customer and one technician email'
);
SELECT public.test_assert(
  (SELECT count(*) = 3 FROM public.booking_email_outbox WHERE booking_id='40000000-0000-0000-0000-000000000001' AND recipient_role='customer')
  AND (SELECT count(*) = 3 FROM public.booking_email_outbox WHERE booking_id='40000000-0000-0000-0000-000000000001' AND recipient_role='technician'),
  'booking email events are created for both booking parties'
);
SELECT public.test_assert(
  NOT has_table_privilege('anon','public.booking_email_outbox','SELECT')
  AND NOT has_table_privilege('authenticated','public.booking_email_outbox','SELECT')
  AND NOT has_table_privilege('anon','public.booking_email_outbox','UPDATE')
  AND NOT has_table_privilege('authenticated','public.booking_email_outbox','UPDATE'),
  'booking email outbox is not accessible through the Data API to public or signed-in users'
);
SELECT public.test_assert(
  (SELECT relrowsecurity FROM pg_class WHERE oid='public.booking_email_outbox'::regclass),
  'booking email outbox has row level security enabled'
);
SELECT public.test_assert(
  has_table_privilege('service_role','public.booking_email_outbox','SELECT')
  AND has_table_privilege('service_role','public.booking_email_outbox','UPDATE'),
  'only the server service role receives outbox processing privileges'
);

ROLLBACK;
