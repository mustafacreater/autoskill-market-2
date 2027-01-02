-- Public technician profile read permissions.
-- Draft on the feature branch; validate in a disposable Supabase database before release.
-- This migration intentionally does not expose private profile, verification, or account fields.

-- The public profile service query needs these exact fields for selection, filtering,
-- and ordering. Existing active-service RLS remains the visibility boundary.
grant select (id, title, description, starting_price, currency, technician_id, is_active, created_at)
  on table public.technician_services to anon;
-- Authenticated profile viewers also need these columns for the portfolio policy
-- predicate; RLS still limits visible service rows to active services.
grant select (id, title, description, starting_price, currency, technician_id, is_active, created_at)
  on table public.technician_services to authenticated;

-- Remove the unconditional public portfolio policy before granting narrow read access.
-- The separate authenticated owner/admin ALL policy remains in place. PostgreSQL
-- permissive policies are OR-combined, so owners/admins retain their own management
-- access while anonymous/public reads are constrained by the policy below.
drop policy if exists "Portfolio is publicly readable" on public.portfolio_items;

create policy "Public can read active technician portfolio"
  on public.portfolio_items
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.profiles as p
      where p.id = portfolio_items.technician_id
        and p.role = 'technician'
    )
    and exists (
      select 1
      from public.technician_services as ts
      where ts.technician_id = portfolio_items.technician_id
        and ts.is_active = true
    )
  );

-- These are the only portfolio metadata fields used by the public profile and
-- by the existing Storage SELECT policy's lookup of storage_path.
grant select (id, technician_id, title, description, storage_path, media_type, created_at)
  on table public.portfolio_items to anon, authenticated;

-- Rollback (manual, only after reviewing the consequences):
-- drop policy if exists "Public can read active technician portfolio" on public.portfolio_items;
-- revoke select (id, title, description, starting_price, currency, technician_id, is_active, created_at)
--   on table public.technician_services from anon, authenticated;
-- revoke select (id, technician_id, title, description, storage_path, media_type, created_at)
--   on table public.portfolio_items from anon, authenticated;
-- IMPORTANT: Do not restore the former unconditional "Portfolio is publicly readable"
-- policy. Removing this migration's policy intentionally leaves portfolio data
-- unavailable to anonymous users until a safer replacement policy is installed.
