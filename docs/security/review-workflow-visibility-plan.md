# Review workflow security and visibility plan

Status: audit findings and proposed next step — no database changes applied.

## Current frontend behavior

- `CustomerReviewsPage` reads rows from `public.reviews` filtered by the signed-in customer's `customer_id`.
- `TechnicianPublicProfilePage` reads rows from `public.reviews` filtered by `technician_id`, with newest-first ordering and a limit of 20.
- The customer review page currently has no form for submitting a review.
- The public technician profile displays the returned review rating, comment, and date.

## Live database policy and grant inspection

Read-only inspection found one reviews RLS policy:

- Policy: `Review author can manage review`
- Role: `authenticated`
- Command: `ALL`
- USING and WITH CHECK: `auth.uid() = customer_id OR is_admin()`

The current table grants inspection showed:

- `authenticated`: SELECT
- `anon`: no SELECT grant
- INSERT/UPDATE/DELETE are not granted directly to authenticated or anon by the inspected table grants.

The policy is broader than needed because it is an ALL policy, even though direct table write grants were not present in the inspected grants. The public profile review query is not supported for anonymous visitors by the current table grant, and authenticated non-authors are also filtered by the current RLS policy.

## Proposed design (not applied)

1. Keep review creation exclusively through `public.add_booking_review(uuid, integer, text)`.
2. Add a narrowly scoped SELECT policy for intended public review fields, or preferably expose a read-only view/RPC that returns only approved public review fields. Confirm the chosen approach against Supabase view security-invoker behavior and grants before implementation.
3. Keep customer dashboard review reads scoped to the customer's own reviews.
4. Remove direct review write policy paths only after confirming function owner, function EXECUTE grants, and the exact table privileges. Do not grant direct INSERT/UPDATE/DELETE to clients.
5. Add a customer UI section listing completed bookings without a review and a form for rating/comment. Submit only through `add_booking_review`; handle duplicate-review and stale-booking errors.
6. Keep one review per booking, rating 1–5, and completed-booking/customer ownership checks enforced by the RPC and database constraints.

## Required checks before migration

- Inspect the exact function definition, owner, SECURITY DEFINER setting, fixed search path, and EXECUTE ACL for `add_booking_review`.
- Verify all policies and grants on `reviews`, including column-level grants and any views depending on it.
- Test anonymous public profile reads, authenticated public profile reads, customer own-review reads, and unauthorized review writes.
- Test duplicate review attempts and non-completed or non-owned bookings.
- Ensure no customer identity or private booking data is exposed in public review output.

## Rollout gate

No production migration, grants, policy changes, or deployment is authorized by this document. Review and test the SQL in a disposable database, then request explicit approval before applying it to the live Supabase project.
