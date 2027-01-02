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

## Anonymous public profile data access

The live schema inspection found that RLS policies do not by themselves provide the required SQL SELECT privileges. The `marketplace_technicians` view is configured with `security_invoker=true`, and its selected base columns have anonymous column-level SELECT grants. However, anonymous users do not have SELECT on `portfolio_items` or on the `technician_services.description` column requested by the public profile page.

Before release, test the public profile with a genuinely anonymous client (not an authenticated browser session):

- The technician profile view returns only intended public fields; private verification and account fields remain unavailable.
- Active service rows can be read, including the public service description used by the UI.
- Portfolio metadata can be read only for publicly published portfolio items and only for the fields needed by the profile page.
- Portfolio object access is limited to the intended public portfolio/profile images; private verification documents and unrelated storage objects remain inaccessible.
- Missing SQL grants or RLS denial produces an unavailable/error state, never a false empty-state message.
- Any proposed grant is column-scoped where practical and is reviewed together with the relevant RLS policy. Do not grant broad access to private profile or document fields.

No live grants or policies have been changed as part of this audit.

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


## Follow-up permission audit (2027-01-02)

A read-only check of the live project confirmed these additional details:

- The public profile service query selects `id`, `title`, `description`, `starting_price`, and `currency`, then orders by `created_at`. Anonymous SELECT is currently missing for `id`, `description`, and `created_at` on `technician_services`. Granting only the two selected fields would still leave the ordering dependency unaddressed.
- Every column on `portfolio_items` currently lacks anonymous SELECT, including the page's selected metadata and its `created_at` ordering column.
- The existing `portfolio_items` SELECT policy applies to `public` with an unconditional `true` predicate. The table has no publication/visibility column. Therefore, adding anonymous table SELECT grants as a quick fix would make every row covered by that policy publicly readable, not just items for an active, publicly listed technician.
- The frontend also requests signed portfolio-object URLs. SQL metadata visibility and Storage object visibility must be tested together; do not assume the existing Storage policy is sufficient merely because it exists.

Decision: do not add anonymous grants to `portfolio_items` yet. First design a narrow public read interface (preferably a SECURITY DEFINER RPC with a fixed empty search_path and an explicit active-technician/public-service predicate) or add an explicit publication model with matching RLS. Review the Storage policy dependency and test anonymous signed-URL creation and object reads. For services, decide whether a narrow RPC/view is preferable to column-level grants; if grants are chosen, include `id`, `description`, and `created_at` and verify the active-service RLS predicate with a genuinely anonymous client.

These are audit findings and design constraints only. No live grants, policies, functions, migrations, or Storage settings were changed.


## Public profile permission design review (2027-01-02)

A read-only aggregate check of the live project found 6 portfolio rows. All 6 belong to profiles whose role is `technician`, but only 1 row belongs to a technician who currently has at least one active service. The `technician-portfolio` Storage bucket is private (`public=false`).

This confirms that simply granting anonymous SELECT on the portfolio table while retaining the current unconditional public SELECT policy would expose metadata for all 6 rows, including rows belonging to technicians who are not currently represented by an active public service. That is broader than the public marketplace listing.

### Candidate policy/grant design — not applied

- For `technician_services`, keep the existing active-service RLS predicate and grant anonymous SELECT only on the exact columns the public page needs: `id`, `title`, `description`, `starting_price`, `currency`, `technician_id`, `is_active`, and `created_at`. The latter two extra fields support the existing filter/order and should be confirmed as required by the PostgREST query planner. Keep every other service column unavailable to anon.
- For `portfolio_items`, do not grant access while the unconditional public policy remains. Replace that policy only after a reviewed migration with a predicate requiring the owning profile to have role `technician` and at least one active `technician_services` row, matching the public marketplace visibility rule. Then grant anon SELECT only on `id`, `technician_id`, `title`, `description`, `storage_path`, `media_type`, and `created_at`, which are the fields required by the current page and Storage policy.
- Keep the bucket private. Preserve owner/admin access and technician-only upload/update/delete rules. The public Storage SELECT policy must be tested against the same active-technician visibility condition; a metadata policy alone does not prove that signed URL creation or object download works.
- Test anonymous and authenticated sessions separately, including an inactive technician, a technician with no active services, and private verification objects. Confirm that only intended public portfolio objects can be signed/read and that private documents remain denied.

The candidate service grants and portfolio policy change were not applied or tested during this audit. A feature-branch migration draft was subsequently added; see the section below. It must be validated in a disposable database before production approval.


## Public technician profile permission migration draft (2027-01-02)

Feature-branch migration: `supabase/migrations/20270102100000_public_technician_profile_permissions.sql`.

The draft:

- Grants `anon` column-level SELECT on the exact `technician_services` fields used by the public profile query, including the filter/order dependencies `technician_id`, `is_active`, and `created_at`. The existing active-service RLS policy remains in place.
- Replaces the unconditional `Portfolio is publicly readable` policy with a SELECT policy limited to rows whose owner is a technician profile and has at least one active service.
- Grants `anon` column-level SELECT only on portfolio metadata fields required by the profile and the existing Storage policy's `storage_path` lookup.
- Does not make the Storage bucket public and does not grant access to verification or account fields.

### Required disposable-database tests before approval

1. Apply the migration to a disposable database built from the same schema and policy state.
2. Confirm anonymous service reads return active services and only the intended columns; inactive services remain hidden.
3. Confirm anonymous portfolio reads return rows only for technician profiles with at least one active service.
4. Confirm profiles with no active services and non-technician profiles return no public portfolio rows.
5. Confirm authenticated technicians can still manage their own portfolio and cannot manage another technician's rows; admin behavior remains intact.
6. Confirm anonymous portfolio metadata queries and signed Storage URL creation/object downloads work for eligible rows.
7. Confirm portfolio objects for inactive/no-service/non-technician profiles are denied through Storage as well as SQL.
8. Confirm profile/cover image reads continue to work and private verification objects remain inaccessible.
9. Confirm anonymous access to all non-granted portfolio/service columns is denied.
10. Run frontend typecheck, lint, production build, and role-based browser tests against the disposable environment.

Status: draft only. The migration has not been applied to any database, has not been executed in a disposable database, and is not approved for production. The existing Storage policy is expected to inherit the portfolio row restriction through its `EXISTS` query, but signed URL creation and object reads must be verified rather than assumed.


## Storage policy follow-up audit (2027-01-02)

A read-only inspection of the live `storage.objects` policies confirmed:

- The public portfolio-object SELECT policy is scoped to bucket `technician-portfolio` and requires a matching `portfolio_items.storage_path = storage.objects.name` row.
- The public profile/cover-image SELECT policy is separately scoped to the same bucket and matches `avatar_url` or `cover_url` from `marketplace_technicians`.
- Authenticated owner/admin portfolio-file reads are separately scoped to the technician's own folder or admin role. Technician upload, update, and delete policies are folder-scoped.
- The bucket remains private (`public=false`).

The proposed portfolio RLS restriction should therefore constrain the public portfolio-object policy's `EXISTS` lookup when evaluated as the requesting role, while the profile/cover-image policy remains a separate path. This is a policy-definition inspection, not proof that signed URL creation or object downloads succeed. Those must still be tested with genuinely anonymous and authenticated clients after applying the migration to a disposable database. Also test that private verification documents do not match either public policy.

The existing authenticated portfolio management policy is permissive and owner/admin-scoped; the proposed new SELECT policy is also permissive. PostgreSQL combines applicable permissive policies with OR, so the new public visibility condition does not itself remove the existing owner's/admin's policy path. Verify this with owner, other-technician, and admin test identities before release.

Supabase security advisors also reported warnings for three intentionally callable SECURITY DEFINER functions (`add_booking_review`, `create_booking`, and `is_admin`) plus disabled leaked-password protection. These are separate existing-project findings; no changes were made. Review each function's authorization and intended caller before considering any permission change, and consider enabling leaked-password protection through the Auth dashboard after reviewing its user impact.

Status: read-only audit only. No production policy, grant, function, storage, or Auth setting was changed.


## Frontend query and current permission alignment (2027-01-02)

Reviewed `src/pages/TechnicianPublicProfilePage.tsx` against the proposed grants:

- The profile page selects the technician directory view fields, then queries active services with `id, title, description, starting_price, currency`, filters by `technician_id` and `is_active`, and orders by `created_at`. The migration grants those service columns and dependencies.
- The portfolio query selects `id, title, description, storage_path, media_type`, filters by `technician_id`, and orders by `created_at`. The migration grants the exact metadata and filter/order columns.
- Portfolio images are loaded through anonymous-client `createSignedUrl` calls against the private `technician-portfolio` bucket. The browser code handles a missing signed URL by showing the portfolio placeholder, but this is not a substitute for testing actual Storage authorization.
- Public review RPC errors are already handled as an unavailable state; the live database still needs the public-review migration before reviews can appear.

Read-only live privilege checks confirmed that `anon` currently has SELECT on `profiles.id/role` and the `technician_services` policy lookup columns used by the proposed policy. The `marketplace_technicians` view is `security_invoker=true` and has anonymous SELECT. Anonymous SELECT on `portfolio_items` metadata is currently absent, which is the specific gap the draft migration addresses.

CI status: GitHub Actions `Frontend CI` for commit `17e963a6af9b505057f30a53b5aee00af6599c61` completed successfully (run 19). The workflow runs `npm ci` and `npm run build` (TypeScript build + Vite build); it does not run lint or browser/database integration tests.

Remaining validation is explicitly not complete: no disposable PostgreSQL/Supabase database was provisioned because that would incur charges; no live migration was applied; no real anonymous/authenticated Storage requests were made; and no role-based browser integration tests were run. Do not mark the database security gate as passed based on CI alone.

## Follow-up static security review (2027-01-02)

The latest public-profile reliability change is committed separately. GitHub Actions
Frontend CI for commit `f5b007f01a309434e52ed720a4c0490610ddda7d` completed
successfully (run 21). This workflow runs the frontend install/build checks only;
it is not a database, RLS, Storage, or browser integration test.

A further source review of the branch migrations identified release questions
that must remain explicit:

- `get_public_technician_reviews` is a SECURITY DEFINER SQL function with an
  empty search_path, fully qualified application tables, a bounded result limit,
  and explicit execute grants to anon/authenticated. Runtime tests still need
  to verify the returned rows are only intended public reviews, and that no
  underlying review-table access is granted.
- The booking status trigger migration permits pending → accepted/declined,
  accepted → in_progress, and in_progress → completed (plus the admin override).
  It does not implement customer cancellation or the proposed cancellation-fee
  schedule. Do not describe customer cancellation as implemented, and do not
  enable booking actions on the assumption that cancellation policy is complete.
- The trigger is a feature-branch draft. Its behavior with actual table triggers,
  RLS policies, concurrent updates, and existing timestamp automation remains
  unverified in a disposable database.
- The original legacy technicians/bookings migration creates a separate,
  owner-scoped booking schema. It must not be treated as equivalent to the
  current marketplace bookings workflow without confirming which schema is
  active and which frontend routes still use it.

No database migration was applied, no production permissions or functions were
changed, and no paid test environment was created. Required release evidence
still includes role-based RLS tests, anonymous and authenticated Storage tests,
review visibility tests, booking transition/cancellation tests, and concurrency
tests against a disposable PostgreSQL/Supabase environment.

## Live SECURITY DEFINER function review (read-only, 2027-01-02)

A read-only catalog inspection of the production project confirmed the following
functions are SECURITY DEFINER and have an empty configured search_path:

- `public.create_booking`: EXECUTE is granted to `authenticated` and the owner
  role `postgres`. The function checks `auth.uid()`, rejects unauthenticated
  calls and self-booking, verifies the technician and active service, and
  calculates the authoritative service amount/fee in the database. This is an
  intentional authenticated RPC endpoint; its advisor warning is not by itself
  evidence of an exploitable issue.
- `public.add_booking_review`: EXECUTE is granted to `authenticated` and
  `postgres`. The function checks `auth.uid()`, requires the caller to own a
  completed booking, validates rating range, and inserts a review. This is also
  an intentional authenticated RPC endpoint; runtime abuse and concurrency
  tests remain required.
- `public.is_admin`: EXECUTE is granted to `authenticated` and `postgres`.
  Its body checks the current caller's own profile role using `auth.uid()`;
  it does not accept a target user ID. The advisory is therefore expected for
  this helper, but direct RPC behavior and its use inside RLS/triggers should
  still be covered by tests.

The current Supabase security issues report also flags leaked-password
protection as disabled. This is an Auth dashboard setting, not a database
migration. It remains a recommended hardening item for the project owner to
review and enable after considering the user sign-in impact.

No function grants, function definitions, Auth settings, or production data
were changed during this inspection. These findings document the current
production state; they do not certify runtime behavior or replace the required
role-based integration tests.
