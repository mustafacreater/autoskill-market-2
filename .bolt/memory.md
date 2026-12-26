# Project memory

## Product intent & audience

- **AutoSkill Market 2.0** — mobile-first automotive services marketplace.
- Roles: customers, technicians, admins (role-based dashboards scaffolded).
- Stack: Vite + React + TypeScript + Tailwind CSS + React Router + Lucide icons; Supabase via single shared client (`src/lib/supabase.ts`).
- Customer homepage shipped: hero search, six service categories (Auto Body Repair, Automotive Painting, Auto Electrician, Car Mechanic, Hybrid & EV Specialist, Welding & Fabrication), featured technicians (live Supabase data), upcoming bookings for signed-in customers.

## Brand personality & voice

- Professional, premium marketplace feel via dark navy/electric-blue design; EN/AR bilingual copy on the homepage; formal voice guidelines still undefined.

## Visual design & UX direction

- Dark navy background, white text, electric-blue accent; success/warning/error Tailwind ramps.
- Inter font; subtle fade-ins; mobile-first responsive (2-col category grid on phones → 3-col larger); large touch-friendly buttons.
- Dashboards: role-specific side nav; public site: sticky header + footer.
- Homepage patterns: icon category cards, loading/error-with-retry/empty states, sign-in prompt for signed-out users' bookings.
- Floating language toggle (bottom corner) on public pages flips RTL for Arabic via LanguageProvider in `main.tsx`.
- Placeholders honestly labeled "under construction" — never fake content.

## Decisions, constraints & rationale

- Standing constraints:
  - No demo/mock/fictional data; no fake functionality.
  - No connecting/modifying Supabase without approval; no Bolt Database; no table creation.
  - Do not overwrite configuration files; preserve `README.md` and `.gitignore`.
  - Never expose secrets or create a public `.env`; credentials only in secure storage.
  - Approval-gated workflow: all changes require explicit user approval.
- Frontend DB surface fully inventoried (read-only audit + compatibility report, no changes made):
  - Two tables only, no views/RPCs: `technicians` (featured query: `id, full_name, headline, specialities, city, country, rating, review_count, verified, avatar_url`, `is_featured`, ordered by `rating`) and `bookings` (owner-scoped via `user_id`; `id, service_type, status, scheduled_at`, join to `technicians.full_name`).
  - Auth: Supabase built-in email/password session API only (`getSession`, `onAuthStateChange`); no custom auth tables.
  - Key files: `src/lib/useFeaturedTechnicians.ts`, `src/lib/useUpcomingBookings.ts`, `src/lib/useSession.ts`, `src/components/home/UpcomingBookings.tsx`, `FeaturedTechnicians.tsx`.
  - No technician registration flow exists — technicians appear only via table rows.
- **Connection mismatch identified by user:** workspace is connected to Supabase project `iehaufndxaaliavoauyu`, but the official project is `kbvueqnlqjacfdhpgcnb`. User said do not change anything yet. Repointing requires updating env values (user-approved step, not code). Cannot inspect the original project from this session — need its schema to do a column-by-column diff.
- Only DB change in the connected project: migration `create_technicians_and_bookings`; both tables carry broader default `anon` grants than their RLS policies (cleanup candidate). No RPCs exist; no auth settings touched.
- Homepage components in `components/home` (mind relative import depth `../../lib`).

## Open questions & assumptions

- Compatibility with original project `kbvueqnlqjacfdhpgcnb` unconfirmed — awaiting user-provided schema (technicians/bookings columns, RLS, auth enabled) to diff.
- Awaiting user decision on migrating/repointing to the original project vs. continuing on the connected one; also whether to restrict `anon` grants or drop the connected project's tables.
- Auth approach and schema beyond the two tables remain undefined.
- Full marketplace scope (listings, booking flow, payments, technician registration) not yet specified.
- Formal EN/AR translation coverage beyond homepage pending.
- Next step candidates: schema comparison once original schema is shared; populate real technician data or build booking flow, per user direction.