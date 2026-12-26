# Project memory

## Product intent & audience

- **AutoSkill Market 2.0** — mobile-first automotive services marketplace.
- Roles: customers, technicians, admins (role-based dashboards scaffolded).
- Stack: Vite + React + TypeScript + Tailwind CSS + React Router + Lucide icons; Supabase wired via single shared client (`src/lib/supabase.ts`).
- Customer homepage shipped: hero search, six service categories (Auto Body Repair, Automotive Painting, Auto Electrician, Car Mechanic, Hybrid & EV Specialist, Welding & Fabrication), featured technicians (live Supabase data), upcoming bookings for signed-in customers.

## Brand personality & voice

- Professional, premium marketplace feel via dark navy/electric-blue design; EN/AR bilingual copy on the homepage; formal voice guidelines still undefined.

## Visual design & UX direction

- Dark navy background, white text, electric-blue accent; success/warning/error Tailwind ramps.
- Inter font; subtle fade-ins; mobile-first responsive (2-col category grid on phones → 3-col on larger screens); large touch-friendly buttons.
- Dashboard shells: role-specific side nav; public site: sticky header + footer.
- Homepage patterns: icon category cards, loading/error-with-retry/empty states everywhere, sign-in prompt for signed-out users' bookings section.
- Floating language toggle (bottom corner) on public pages flips to RTL for Arabic via LanguageProvider in `main.tsx`.
- Placeholders honestly labeled "under construction" — never fake content.

## Decisions, constraints & rationale

- Frontend foundation stable: clean folder structure, reusable component library (buttons, badges, cards, spinners, loading/empty/error states), 404 page; routes `/dashboard/{customer,technician,admin}`; production build + type-check pass.
- Standing constraints:
  - No demo/mock/fictional data; no fake functionality.
  - No connecting/modifying Supabase without approval; no Bolt Database; no table creation.
  - Do not overwrite configuration files; preserve `README.md` and `.gitignore`.
  - Never expose secrets or create a public `.env`; credentials only in secure storage.
  - Approval-gated workflow: all changes require explicit user approval.
- **Audit completed (read-only, user-requested)** — confirmed:
  - App uses exactly one client: `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` from `.env` via `src/lib/supabase.ts`; all data hooks flow through it. No second project or hardcoded URLs.
  - Homepage reads: featured technicians → `technicians` (public read); bookings → `bookings` (owner-scoped). Anon key client throughout.
  - No separate Bolt Database exists; MCP tools operate directly on the existing project. Only DB change ever: migration `create_technicians_and_bookings`.
  - No pre-existing auth/tables/policies/RPCs were replaced (DB was empty before); no auth settings touched; no RPCs exist.
  - Cleanup candidate: both tables carry default full `anon` grants (broader than the RLS policies). Recommended tightening grants to match policies as defense in depth.
- Homepage components in `components/home` (note relative import depth `../../lib`); existing routes, headers, footers, dashboards untouched by homepage work.

## Open questions & assumptions

- Awaiting user approval on proposed cleanup: restrict `anon` grants on `technicians`/`bookings` to match RLS policies; alternatively remove both tables if the user rejects the schema.
- Auth approach and Supabase schema beyond the two tables remain undefined.
- Full marketplace scope (listings, booking flow, payments) not yet specified.
- Formal EN/AR translation coverage beyond homepage pending.
- Next step candidates: populate real technician data or build first booking flow, per user direction.