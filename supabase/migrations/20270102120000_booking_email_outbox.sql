-- Booking email outbox.
-- Draft for disposable-database validation only; do not apply to production yet.
-- Outbox rows are private server-side work items. No customer/technician Data API access.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.booking_email_outbox (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  event_status text not null check (event_status in ('pending','accepted','declined','in_progress','completed','cancelled')),
  recipient_user_id uuid not null references public.profiles(id) on delete cascade,
  recipient_role text not null check (recipient_role in ('customer','technician')),
  delivery_status text not null default 'pending'
    check (delivery_status in ('pending','processing','sent','failed')),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  provider_message_id text,
  last_error text,
  created_at timestamptz not null default now(),
  processing_started_at timestamptz,
  sent_at timestamptz,
  constraint booking_email_outbox_one_per_recipient_event
    unique (booking_id, event_status, recipient_user_id)
);

alter table public.booking_email_outbox enable row level security;
revoke all on table public.booking_email_outbox from public, anon, authenticated;
grant select, update on table public.booking_email_outbox to service_role;

create or replace function private.enqueue_booking_email_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_event_status text;
begin
  if TG_OP = 'INSERT' then
    v_event_status := new.status::text;
  elsif old.status is distinct from new.status then
    v_event_status := new.status::text;
  else
    return new;
  end if;

  if v_event_status not in ('pending','accepted','declined','in_progress','completed','cancelled') then
    return new;
  end if;

  insert into public.booking_email_outbox (
    booking_id, event_status, recipient_user_id, recipient_role
  ) values
    (new.id, v_event_status, new.customer_id, 'customer'),
    (new.id, v_event_status, new.technician_id, 'technician')
  on conflict (booking_id, event_status, recipient_user_id) do nothing;

  return new;
end;
$function$;

revoke all on function private.enqueue_booking_email_events() from public, anon, authenticated;

drop trigger if exists booking_email_outbox_after_booking_write on public.bookings;
create trigger booking_email_outbox_after_booking_write
after insert or update of status on public.bookings
for each row execute function private.enqueue_booking_email_events();
