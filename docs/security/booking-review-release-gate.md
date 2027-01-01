# Booking and review workflow release gate

Status: test specification only. No live database changes or deployment.

## Verified live schema assumptions

- `public.bookings` has the fields referenced by the booking hardening function, including `payment_provider`, `created_at`, and `updated_at`.
- The existing `guard_booking_updates` trigger is a BEFORE UPDATE row trigger on `public.bookings`.
- `public.is_admin()` is SECURITY DEFINER, uses an empty search path, and returns whether the current authenticated profile has role `admin`.
- `public.add_booking_review(uuid, integer, text)` is owned by `postgres`, SECURITY DEFINER, uses an empty search path, and has EXECUTE granted to `authenticated` and `postgres`.
- The `reviews` table grants SELECT to `authenticated`; the inspected grants do not give `anon` or `authenticated` direct INSERT, UPDATE, or DELETE. Do not confuse the broad RLS policy with effective write permission.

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

## Review RPC tests

Use separate seeded customer, technician, admin, and unrelated customer identities.

1. Customer submits a rating 1 through 5 for their own completed booking: succeeds once.
2. Same customer submits another review for that booking: rejected by the unique booking constraint.
3. Customer submits for another customer's completed booking: rejected.
4. Customer submits for their own pending, accepted, in_progress, declined, or cancelled booking: rejected.
5. Rating 0 or 6: rejected.
6. Unauthenticated call: rejected.
7. Successful submission updates the technician's average_rating and review_count consistently with the reviews table.
8. Client roles cannot directly insert, update, or delete review rows.

## Review read-visibility tests

The current customer review page reads reviews filtered by customer_id. The public technician profile reads rating, comment, and created_at filtered by technician_id, but the current live grants/RLS do not support anonymous public reads and do not let authenticated non-authors read those rows.

Before enabling public reviews, choose and test one narrow read interface (prefer a read-only view or RPC that exposes only rating, comment, and created_at). Verify:
- Anonymous and authenticated visitors can read only approved public review fields for the requested technician.
- No customer_id, booking_id, private booking details, email, or profile identity is exposed.
- Customers can still read their own review history.
- Unrelated private review rows cannot be enumerated through the public interface.
- Admin access remains consistent with the existing admin workflow.

Do not simply grant anon SELECT on the base reviews table or broaden base-table RLS without an explicit data-exposure review.

## Frontend acceptance tests

- Technician job controls are shown only for transitions allowed by the database state machine.
- UI handles stale status, permission denied, and network errors without optimistic false success.
- Customer sees a review form only for completed bookings with no existing review.
- Review form submits only through `add_booking_review`; it never inserts into `reviews` directly.
- After successful submission, the booking is no longer offered for review and the review appears in the customer's history.
- English and Arabic labels, validation, loading, and error states are present.
- Refreshing the page preserves server truth; no local/demo review or booking data is introduced.

## Rollout order

1. Run schema and migration checks in a disposable PostgreSQL/Supabase environment.
2. Run all booking transition and protected-field tests.
3. Run review RPC, duplicate, ownership, rating, and direct-write tests.
4. Implement and test the narrow public review read interface.
5. Implement the customer review form and technician job actions on the feature branch.
6. Run frontend typecheck, lint, build, and role-based end-to-end tests.
7. Present migration and test evidence for review.
8. Request explicit approval before applying any migration to the live Supabase project. Request separate approval before production deployment.

## Explicit exclusions

This release gate does not implement customer cancellation fees, payment capture/refunds, payouts, messaging, or verification-document uploads. Verification documents require a dedicated private storage design and must not be placed in the public portfolio storage flow.
