-- Expose only public review fields for a technician profile.
-- Do not grant anonymous access to the underlying reviews table.
-- Apply only after this function is tested in a disposable database.

create or replace function public.get_public_technician_reviews(
  p_technician_id uuid,
  p_limit integer default 20
)
returns table (
  id uuid,
  rating integer,
  comment text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    r.id,
    r.rating,
    r.comment,
    r.created_at
  from public.reviews as r
  where r.technician_id = p_technician_id
    and exists (
      select 1
      from public.profiles as p
      join public.technician_services as ts
        on ts.technician_id = p.id
      where p.id = p_technician_id
        and p.role = 'technician'
        and ts.is_active = true
    )
  order by r.created_at desc, r.id desc
  limit greatest(1, least(coalesce(p_limit, 20), 50));
$function$;

revoke all on function public.get_public_technician_reviews(uuid, integer) from public;
revoke all on function public.get_public_technician_reviews(uuid, integer) from anon;
revoke all on function public.get_public_technician_reviews(uuid, integer) from authenticated;
grant execute on function public.get_public_technician_reviews(uuid, integer) to anon, authenticated;
