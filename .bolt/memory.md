# Project memory

## Product intent & audience

- **AutoSkill Market 2.0** — mobile-first automotive services marketplace.
- README-documented stack: React + TypeScript + Tailwind CSS + Vite + Supabase (Supabase not yet connected; user must approve before any connection/modification).

## Brand personality & voice

- Not yet defined.

## Visual design & UX direction

- Mobile-first responsive experience expected (per project description).
- No visual identity (colors, typography, branding) established yet.

## Decisions, constraints & rationale

- Repository is currently a blank slate: no `package.json`, no source code; only `.gitignore`, `README.md`, and an empty placeholder `package-lock.json`.
- Explicit user constraints:
  - No demo/mock data.
  - No connecting to or modifying Supabase.
  - Do not overwrite configuration files.
  - No changes without explicit user approval (approval-gated workflow).
- Preserve: `.gitignore` (standard Bolt ignores) and `README.md` (documents goals and stack). `package-lock.json` will be replaced by a real install.
- Agreed next step (pending approval): scaffold Vite + React + TypeScript with Tailwind and a clean folder structure.

## Open questions & assumptions

- Assumed stack (React + TS + Tailwind + Vite + Supabase) is confirmed via README but not yet user-validated for details.
- No auth, data model, or Supabase schema defined yet.
- Brand voice, color palette, and design system are undecided.
- Scope of "AutoSkill Market 2.0" features (listings, booking, providers, payments?) not yet specified.