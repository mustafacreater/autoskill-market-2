# Project memory

## Product intent & audience

- **AutoSkill Market 2.0** — mobile-first automotive services marketplace.
- Audiences/roles: customers, technicians, admins (role-based dashboards now scaffolded).
- Stack: Vite + React + TypeScript + Tailwind CSS + React Router + Lucide React icons. Supabase intended but not connected (user approval required before any connection/modification).

## Brand personality & voice

- Professional tone established implicitly via dark navy/electric-blue design system; copy voice not yet explicitly defined.

## Visual design & UX direction

- Dark navy background, white text, electric-blue accent; success/warning/error color ramps defined in Tailwind theme.
- Inter font; subtle fade-in animations; mobile-first responsive layout.
- Dashboard shells use role-specific side navigation (Overview, Bookings/Jobs/Users, Profile, Settings); public site has sticky header + footer.
- Shared component library: buttons, badges, cards, spinners, and dedicated loading / empty / error states, plus a 404 page.
- Placeholders are honestly labeled "under construction" — never fake content.

## Decisions, constraints & rationale

- Frontend foundation scaffolded and approved: clean folder structure, Tailwind design system, reusable components, React Router with `/dashboard/customer`, `/dashboard/technician`, `/dashboard/admin` routes; production build (incl. type-check) passes.
- Standing user constraints:
  - No demo/mock/fictional data; no fake functionality.
  - No connecting to or modifying Supabase; no Bolt Database; no database table creation.
  - Do not overwrite configuration files; preserve `README.md` and `.gitignore`.
  - Never expose secrets or create a public `.env` file; authentication credentials belong only in secure storage.
  - All changes require explicit user approval (approval-gated workflow).
- Scope boundary: only frontend foundation built; marketplace/booking functionality explicitly deferred until user requests it.

## Open questions & assumptions

- Auth approach, data model, and Supabase schema undefined (and off-limits until approved).
- Full marketplace feature scope (listings, booking, payments, etc.) not yet specified.
- Brand voice/copy guidelines not yet formalized beyond visual palette.
- Next step candidate: build the first real page/screen once user directs.