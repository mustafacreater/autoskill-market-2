import { createClient } from 'npm:@supabase/supabase-js@2.121.0';

type OutboxRow = {
  id: string;
  booking_id: string;
  event_status: 'pending' | 'accepted' | 'declined' | 'in_progress' | 'completed' | 'cancelled';
  recipient_user_id: string;
  recipient_role: 'customer' | 'technician';
  delivery_status: 'pending' | 'processing' | 'sent' | 'failed';
  attempt_count: number;
};

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
const serviceKey = (() => {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
    return keys.default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  } catch {
    return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  }
})();
const resendApiKey = Deno.env.get('RESEND_API_KEY') ?? '';
const webhookSecret = Deno.env.get('BOOKING_EMAIL_WEBHOOK_SECRET') ?? '';
const emailFrom = Deno.env.get('EMAIL_FROM') ?? '';
const supportEmail = Deno.env.get('SUPPORT_EMAIL') ?? 'support@autoskillmarket.com';

const admin = supabaseUrl && serviceKey
  ? createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

function constantTimeEqual(left: string, right: string): boolean {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);
  let diff = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char] ?? char);
}

function eventCopy(status: OutboxRow['event_status']) {
  const copy = {
    pending: { subject: 'Your booking request was received', customer: 'Your service booking request has been received.', technician: 'You have received a new service booking request.' },
    accepted: { subject: 'Your booking was accepted', customer: 'Your technician accepted the booking.', technician: 'You accepted this booking.' },
    declined: { subject: 'Your booking was declined', customer: 'The technician declined this booking request.', technician: 'You declined this booking request.' },
    in_progress: { subject: 'Work has started on your booking', customer: 'The technician marked your booking as in progress.', technician: 'You marked this booking as in progress.' },
    completed: { subject: 'Your booking was completed', customer: 'The booking has been marked as completed.', technician: 'You marked this booking as completed.' },
    cancelled: { subject: 'Your booking was cancelled', customer: 'This booking has been cancelled.', technician: 'This booking has been cancelled.' },
  } as const;
  return copy[status];
}

Deno.serve(async (request: Request) => {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }
  if (!webhookSecret || !constantTimeEqual(request.headers.get('x-booking-email-secret') ?? '', webhookSecret)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!admin || !resendApiKey || !emailFrom) {
    return Response.json({ error: 'Email service is not configured' }, { status: 503 });
  }

  let payload: { type?: string; table?: string; schema?: string; record?: { id?: string } };
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }
  if (payload.type !== 'INSERT' || payload.table !== 'booking_email_outbox' || payload.schema !== 'public') {
    return Response.json({ error: 'Unsupported webhook event' }, { status: 400 });
  }
  const eventId = payload.record?.id;
  if (!eventId || !/^[0-9a-f-]{36}$/i.test(eventId)) {
    return Response.json({ error: 'Missing outbox event id' }, { status: 400 });
  }

  const { data: existing, error: readError } = await admin
    .from('booking_email_outbox')
    .select('id, booking_id, event_status, recipient_user_id, recipient_role, delivery_status, attempt_count')
    .eq('id', eventId)
    .maybeSingle();
  if (readError || !existing) return Response.json({ error: 'Outbox event not found' }, { status: 404 });
  const row = existing as OutboxRow;
  if (row.delivery_status === 'sent' || row.delivery_status === 'processing') {
    return Response.json({ ok: true, status: row.delivery_status });
  }

  const { data: claimed, error: claimError } = await admin
    .from('booking_email_outbox')
    .update({
      delivery_status: 'processing',
      processing_started_at: new Date().toISOString(),
      attempt_count: row.attempt_count + 1,
      last_error: null,
    })
    .eq('id', eventId)
    .in('delivery_status', ['pending', 'failed'])
    .select('id')
    .maybeSingle();
  if (claimError) return Response.json({ error: 'Could not claim email event' }, { status: 500 });
  if (!claimed) return Response.json({ ok: true, status: 'already_claimed' });

  const fail = async (message: string, status = 500) => {
    await admin.from('booking_email_outbox').update({
      delivery_status: 'failed',
      last_error: message.slice(0, 500),
    }).eq('id', eventId);
    return Response.json({ error: message }, { status });
  };

  const { data: booking, error: bookingError } = await admin
    .from('bookings')
    .select('id, customer_id, technician_id, description, scheduled_at, city, country, currency, service_amount, status')
    .eq('id', row.booking_id)
    .maybeSingle();
  // Do not compare the booking's current status with this event: the booking may
  // advance again before an asynchronous webhook processes an older outbox row.
  if (bookingError || !booking) {
    return await fail('Booking for this email event is unavailable', 404);
  }

  const expectedRecipient = row.recipient_role === 'customer' ? booking.customer_id : booking.technician_id;
  if (expectedRecipient !== row.recipient_user_id) return await fail('Recipient does not belong to this booking', 403);

  const [{ data: profile, error: profileError }, { data: authUser, error: authError }] = await Promise.all([
    admin.from('profiles').select('full_name').eq('id', row.recipient_user_id).maybeSingle(),
    admin.auth.admin.getUserById(row.recipient_user_id),
  ]);
  if (profileError || authError || !authUser.user?.email) {
    return await fail('Recipient email address is unavailable');
  }

  const copy = eventCopy(row.event_status);
  const description = escapeHtml(booking.description || 'Service booking');
  const name = escapeHtml(profile?.full_name || 'there');
  const scheduled = booking.scheduled_at
    ? escapeHtml(new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(booking.scheduled_at)))
    : 'Not scheduled';
  const location = [booking.city, booking.country].filter(Boolean).map(escapeHtml).join(', ') || 'Not provided';
  const roleMessage = row.recipient_role === 'customer' ? copy.customer : copy.technician;
  const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#14213d"><h2>AutoSkill Market</h2><p>Hello ${name},</p><p>${roleMessage}</p><hr/><p><strong>Service:</strong> ${description}</p><p><strong>Booking:</strong> ${escapeHtml(row.booking_id.slice(0, 8).toUpperCase())}</p><p><strong>Scheduled:</strong> ${scheduled}</p><p><strong>Location:</strong> ${location}</p><p>Need help? Contact <a href="mailto:${escapeHtml(supportEmail)}">${escapeHtml(supportEmail)}</a>.</p></div>`;

  let providerMessageId = '';
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `autoskill-booking-email-${eventId}`,
      },
      body: JSON.stringify({
        from: emailFrom,
        to: [authUser.user.email],
        reply_to: supportEmail,
        subject: copy.subject,
        html,
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      return await fail(`Resend rejected the message (HTTP ${response.status}): ${JSON.stringify(result).slice(0, 350)}`);
    }
    providerMessageId = typeof result.id === 'string' ? result.id : '';
  } catch {
    return await fail('Could not connect to the email provider');
  }

  const { error: updateError } = await admin.from('booking_email_outbox').update({
    delivery_status: 'sent',
    provider_message_id: providerMessageId || null,
    sent_at: new Date().toISOString(),
    last_error: null,
  }).eq('id', eventId);
  if (updateError) return Response.json({ error: 'Email sent, but delivery record could not be updated' }, { status: 500 });
  return Response.json({ ok: true, status: 'sent' });
});
