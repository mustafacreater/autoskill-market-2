# Booking and review workflow release gate

Status: test specification only. No live database changes or deployment.

## Verified live schema assumptions

- `public.bookings` has the fields referenced by the booking hardening function, including `payment_provider`, `created_at`, and `updated_at`.
- The existing `guard_booking_updates` trigger is a BEFORE UPDATE row trigger on `public.bookings`.
- `public.is_admin()` is SECURITY DEFINER, uses an empty search path, and returns whether the current authenticated profile has role `admin`.
- `public.add_booking_review(uuid, integer, text)` is owned by `postgres`, SECURITY DEFINER, uses an empty search path, and has EXECUTE granted to `authenticated` and `postgres`.
- The `reviews` table grants SELECT to `authenticated`; the inspected grants do not give `anon` or `authenticated` direct INSERT, UPDATE, or DELETE. Do not confuse the broad RLS policy with effective write permission.
- The public technician profile frontend now calls `public.get_public_technician_reviews(uuid, integer)` rather than querying the base `reviews` table. Its migration exists on this feature branch only and has not been applied to the live database.

## Booking transition tests

Run only in a disposable database with seeded users and bookings. Do not run fixture updates against production.

| Actor | Starting status | Requested status | Expected |
|---|---|---|---|
| Assigned technician | pending | accepted | Allow |
| Assigned technician | pending | declined | Allow |
| Assigned technician | accepted | in_progress | Allow |
| Assigned technician | in_progress | completed | Allow |
| Assigned technician | pending | in_progress | Reject |
| Assigned technician | pending | completed | Reject |
| Assigned technician | accepted | declined | Reject |
| Assigned technician | completed | accepted | Reject |
| Assigned technician | declined | accepted | Reject |
| Assigned technician | cancelled | accepted | Reject |
| Different technician | any non-admin booking | any change | Reject |
| Customer | own booking | any update | Reject |
| Anonymous caller | any booking | any update | Reject |
| Admin | any valid admin-managed update | per admin policy | Preserve existing override |

For every technician transition, also attempt to modify each protected field independently: customer_id, technician_id, service_id, description, scheduled_at, country, city, currency, service_amount, commission_rate, platform_fee, technician_amount, payment_status, payment_provider, payment_reference, and created_at. Each attempt must fail. Confirm that the application or another existing trigger manages updated_at as expected.

## Review submission RPC tests

Use separate seeded customer, technician, admin, and unrelated customer identities.

1. Customer submits a rating 1 through 5 for their own completed booking: succeeds once.
2. Same customer submits another review for that booking: rejected by the unique booking constraint.
3. Customer submits for another customer's completed booking: rejected.
4. Customer submits for their own pending, accepted, in_progress, declined, or cancelled booking: rejected.
5. Rating 0 or 6: rejected.
6. Unauthenticated call: rejected.
7. Successful submission updates the technician's average_rating and review_count consistently with the reviews table.
8. Client roles cannot directly insert, update, or delete review rows.

## Public review read RPC tests

The feature branch adds `public.get_public_technician_reviews(uuid, integer)`, returning only `id`, `rating`, `comment`, and `created_at`. The function is SECURITY DEFINER with an empty search path, and its migration revokes default/public execution before granting EXECUTE to `anon` and `authenticated`. The migration is not applied to the live database.

In a disposable database, verify:

- Anonymous and authenticated visitors can call the RPC for a technician who has at least one active service.
- The RPC returns no reviews for an account whose profile role is not `technician`.
- The RPC returns no reviews for a technician with no active service.
- The requested limit is clamped to 1–50; null uses the default of 20.
- Results are ordered newest first, with a deterministic id tie-breaker.
- Only the four declared public fields are returned; customer_id, booking_id, private booking details, email, and profile identity are not exposed.
- Unrelated private review rows cannot be enumerated through the public interface.
- Direct anonymous SELECT on the base `reviews` table remains denied.
- Customers can still read their own review history through the existing authenticated/RLS path.
- Admin access remains consistent with the existing admin workflow.

Do not grant anon SELECT on the base reviews table or broaden base-table RLS as a shortcut.

## Frontend acceptance tests

- Technician job controls are hidden unless `VITE_ENABLE_TECHNICIAN_BOOKING_ACTIONS=true`; keep this flag unset/false until the matching database migration is tested and approved.
- When enabled in a test environment, controls expose only transitions allowed by the database state machine.
- UI handles stale status, permission denied, and network errors without optimistic false success.
- Customer sees a review form only for completed bookings with no existing review.
- Review form submits only through `add_booking_review`; it never inserts into `reviews` directly.
- After successful submission, the booking is no longer offered for review and the review appears in the customer's history.
- Public technician profile uses `get_public_technician_reviews` and shows an unavailable/error state if the RPC fails; it must not silently claim there are no reviews when the request failed.
- English and Arabic labels, validation, loading, and error states are present.
- Refreshing the page preserves server truth; no local/demo review or booking data is introduced.

## Rollout order

1. Run schema and migration checks in a disposable PostgreSQL/Supabase environment.
2. Run all booking transition and protected-field tests.
3. Run review submission RPC, duplicate, ownership, rating, aggregate, and direct-write tests.
4. Run public review RPC privilege, visibility, field-exposure, and limit tests.
5. Run frontend typecheck, lint, build, and role-based end-to-end tests.
6. Present migration and test evidence for review.
7. Request explicit approval before applying any migration to the live Supabase project. Request separate approval before production deployment.

## Explicit exclusions

This release gate does not implement customer cancellation fees, payment capture/refunds, payouts, messaging, or verification-document uploads. Verification documents require a dedicated private storage design and must not be placed in the public portfolio storage flow.
