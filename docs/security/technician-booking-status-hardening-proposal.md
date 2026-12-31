# Technician booking status hardening proposal

Status: proposal only — not applied to Supabase.

## Scope

Allow an authenticated assigned technician to make only these transitions:

- `pending` → `accepted`
- `pending` → `declined`
- `accepted` → `in_progress`
- `in_progress` → `completed`

No technician self-cancellation is included in this first workflow. Customer cancellation and the proposed time-based cancellation fee policy require a separate reviewed design. Administrators retain the existing administrative override.

## Proposed trigger replacement

This is a candidate implementation for review and disposable-database testing. Do not run directly in production.

```sql
create or replace function public.guard_booking_updates()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if public.is_admin() then
    return new;
  end if;

  if auth.uid() is null or auth.uid() <> old.technician_id then
    raise exception 'Only the assigned technician can update this booking'
      using errcode = '42501';
  end if;

  -- A technician may change only status and updated_at.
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
     or new.created_at is distinct from old.created_at then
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

  return new;
end;
$function$;
```

## Important implementation notes

- Keep the existing `bookings` RLS SELECT policy so booking parties and admins can read.
- Keep the existing technician UPDATE policy with both `USING` and `WITH CHECK`; the trigger adds field and transition enforcement.
- Do not grant broader table privileges. Verify current table/column grants and function EXECUTE grants before changing any.
- The trigger is SECURITY DEFINER today. Before replacing it, verify its owner, function ACL, trigger binding, and that `public.is_admin()` is the intended authorization check. Keep the fixed empty search path and schema-qualify all referenced objects.
- Do not implement the client buttons until the database transition rules are applied and verified.
- Customer cancellation, technician cancellation, no-show, refunds, and payment changes are intentionally out of scope.

## Required disposable-database tests

1. Assigned technician can perform each of the four allowed transitions.
2. Assigned technician cannot skip a state, reverse a state, or set cancelled.
3. Different technician cannot update the row.
4. Customer cannot update status.
5. Technician cannot modify ownership, service, schedule, location, currency, price, commission, fee, payout amount, payment status/provider/reference, timestamps, or primary key.
6. Admin override remains as intended and is separately tested.
7. RLS SELECT behavior remains limited to booking parties and admins.
8. Concurrent updates cannot produce an invalid transition; test two competing updates from the same prior state.
9. Existing create-booking and review flows remain unaffected.
10. Verify behavior with PostgreSQL 15, 16, and 17 where supported by the project test environment.

## Rollout gate

Do not apply to production until the SQL is reviewed, tested in a disposable database, checked against the live schema and grants, and explicitly approved. After applying, verify policy definitions, trigger definition, grants, and positive/negative transition tests before enabling UI actions.
