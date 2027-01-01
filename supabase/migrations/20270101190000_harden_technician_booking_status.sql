-- Booking status hardening for technician actions.
-- Review and test in a disposable database before applying anywhere.
-- This migration is intentionally prepared on a feature branch only.

create or replace function public.guard_booking_updates()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  -- Preserve the existing administrative override.
  if public.is_admin() then
    return new;
  end if;

  if auth.uid() is null or auth.uid() <> old.technician_id then
    raise exception 'Only the assigned technician can update this booking'
      using errcode = '42501';
  end if;

  -- Technicians may change only status (and the existing updated_at field).
  if new.id is distinct from old.id
     or new.customer_id is distinct from old.customer_id
     or new.technician_id is distinct from old.technician_id
     or new.service_id is distinct from old.service_id
     or new.description is distinct from old.description
     or new.scheduled_at is distinct from old.scheduled_at
     or new.country is distinct from old.country
     or new.city is distinct from old.city
     or new.currency is distinct from old.currency
     or new.service_amount is distinct from old.service_amount
     or new.commission_rate is distinct from old.commission_rate
     or new.platform_fee is distinct from old.platform_fee
     or new.technician_amount is distinct from old.technician_amount
     or new.payment_status is distinct from old.payment_status
     or new.payment_provider is distinct from old.payment_provider
     or new.payment_reference is distinct from old.payment_reference
     or new.created_at is distinct from old.created_at
     or new.updated_at is distinct from old.updated_at then
    raise exception 'Protected booking fields cannot be changed'
      using errcode = '42501';
  end if;

  if new.status is distinct from old.status then
    if not (
      (old.status = 'pending' and new.status in ('accepted', 'declined'))
      or (old.status = 'accepted' and new.status = 'in_progress')
      or (old.status = 'in_progress' and new.status = 'completed')
    ) then
      raise exception 'Invalid booking status transition: % -> %',
        old.status, new.status
        using errcode = '23514';
    end if;
  end if;

  -- The database, not the client, owns the modification timestamp.
  new.updated_at := now();
  return new;
end;
$function$;

-- Keep the existing trigger and RLS policies. This migration does not
-- change grants, customer cancellation, payment handling, or review access.
