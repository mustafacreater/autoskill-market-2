import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

const [customerBookings, customerReviews, technicianJobs, migration] = await Promise.all([
  read('../../src/pages/CustomerBookingsPage.tsx'),
  read('../../src/pages/CustomerReviewsPage.tsx'),
  read('../../src/pages/TechnicianJobsPage.tsx'),
  read('../../supabase/migrations/20270101190000_harden_technician_booking_status.sql'),
]);

test('customers load only their own bookings and use a bounded query', () => {
  assert.match(customerBookings, /\.eq\('customer_id',\s*userData\.user\.id\)/);
  assert.match(customerBookings, /\.limit\(50\)/);
});

test('technicians load only assigned jobs', () => {
  assert.match(technicianJobs, /\.eq\('technician_id',\s*authData\.user\.id\)/);
  assert.match(technicianJobs, /\.limit\(50\)/);
});

test('technician status mutations are scoped to owner and expected current status', () => {
  assert.match(technicianJobs, /\.eq\('id',\s*job\.id\)/);
  assert.match(technicianJobs, /\.eq\('technician_id',\s*authData\.user\.id\)/);
  assert.match(technicianJobs, /\.eq\('status',\s*job\.status\)/);
  assert.match(technicianJobs, /\.maybeSingle\(\)/);
  assert.match(technicianJobs, /setActionError\('conflict'\)/);
});

test('technician action controls remain disabled unless explicitly enabled', () => {
  assert.match(technicianJobs, /VITE_ENABLE_TECHNICIAN_BOOKING_ACTIONS\s*===\s*'true'/);
  assert.match(technicianJobs, /bookingActionsEnabled\s*&&/);
  assert.match(technicianJobs, /job\.status === 'pending'[\s\S]*?updateJobStatus\(job, 'accepted'\)/);
  assert.match(technicianJobs, /job\.status === 'pending'[\s\S]*?updateJobStatus\(job, 'declined'\)/);
  assert.match(technicianJobs, /job\.status === 'accepted'[\s\S]*?updateJobStatus\(job, 'in_progress'\)/);
  assert.match(technicianJobs, /job\.status === 'in_progress'[\s\S]*?updateJobStatus\(job, 'completed'\)/);
});

test('customers can submit reviews only through the protected RPC for completed bookings', () => {
  assert.match(customerBookings, /booking\.status === 'completed'/);
  assert.match(customerBookings, /reviewedBookingIds\.includes\(booking\.id\)/);
  assert.match(customerBookings, /supabase\.rpc\('add_booking_review'/);
  assert.doesNotMatch(customerBookings, /\.from\('reviews'\)\s*\.insert\(/);
});

test('customer review history is filtered to the signed-in customer', () => {
  assert.match(customerReviews, /\.eq\('customer_id',\s*userData\.user\.id\)/);
  assert.match(customerReviews, /\.limit\(50\)/);
});

test('database state machine matches the technician controls', () => {
  assert.match(migration, /old\.status = 'pending' and new\.status in \('accepted', 'declined'\)/);
  assert.match(migration, /old\.status = 'accepted' and new\.status = 'in_progress'/);
  assert.match(migration, /old\.status = 'in_progress' and new\.status = 'completed'/);
  assert.match(migration, /Only the assigned technician can update this booking/);
  assert.match(migration, /Protected booking fields cannot be changed/);
});
