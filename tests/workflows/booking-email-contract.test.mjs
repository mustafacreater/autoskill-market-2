import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const edge = readFileSync('supabase/functions/booking-email-webhook/index.ts', 'utf8');
const migration = readFileSync('supabase/migrations/20270102120000_booking_email_outbox.sql', 'utf8');

test('booking email webhook requires a private shared secret and server-side credentials', () => {
  assert.match(edge, /x-booking-email-secret/);
  assert.match(edge, /RESEND_API_KEY/);
  assert.match(edge, /SUPABASE_SECRET_KEYS/);
  assert.match(edge, /EMAIL_FROM/);
});

test('booking email webhook validates webhook source and recipient relationship', () => {
  assert.match(edge, /payload\.table !== 'booking_email_outbox'/);
  assert.match(edge, /expectedRecipient !== row\.recipient_user_id/);
  assert.match(edge, /auth\.admin\.getUserById/);
});

test('booking email delivery is idempotent and records delivery state', () => {
  assert.match(edge, /Idempotency-Key/);
  assert.match(edge, /delivery_status: 'processing'/);
  assert.match(edge, /delivery_status: 'sent'/);
  assert.match(edge, /delivery_status: 'failed'/);
});

test('booking email outbox is private and populated only by booking database trigger', () => {
  assert.match(migration, /enable row level security/i);
  assert.match(migration, /revoke all on table public\.booking_email_outbox from public, anon, authenticated/i);
  assert.match(migration, /after insert or update of status on public\.bookings/i);
  assert.match(migration, /on conflict \(booking_id, event_status, recipient_user_id\) do nothing/i);
});
