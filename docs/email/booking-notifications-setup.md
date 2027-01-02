# Booking email notifications — staged setup

This feature is prepared on `feat/booking-review-workflows` only. No production migration, Edge Function, secret, SMTP setting, DNS record, or email has been changed.

## Architecture

1. A database trigger creates two private outbox rows for each booking creation or status change: one for the customer and one for the assigned technician.
2. The outbox has RLS enabled and grants no Data API access to `anon` or `authenticated`. Only `service_role` can read/update it.
3. A Supabase Database Webhook on INSERT to `public.booking_email_outbox` calls the `booking-email-webhook` Edge Function.
4. The function verifies `x-booking-email-secret`, validates the recipient against the booking, retrieves the email address using Supabase Auth Admin on the server, and sends through Resend.
5. Resend's idempotency key is based on the outbox event ID. Delivery state and provider message ID are recorded.

## Required Edge Function secrets

Set these only in Supabase Edge Function Secrets (never in GitHub or browser environment variables):

- `RESEND_API_KEY`: Resend sending API key restricted to the verified sending domain.
- `BOOKING_EMAIL_WEBHOOK_SECRET`: long random secret shared with the Database Webhook header.
- `EMAIL_FROM`: verified sender, e.g. `AutoSkill Market <no-reply@autoskillmarket.com>`.
- `SUPPORT_EMAIL`: `support@autoskillmarket.com` (optional; defaults to this address).

Supabase injects `SUPABASE_URL` and the service-role secret key. The function supports the current `SUPABASE_SECRET_KEYS` map and the legacy `SUPABASE_SERVICE_ROLE_KEY` fallback.

## Provider and domain setup

Resend's current Free plan lists 3,000 transactional emails per month and 100 per day. Sending requires a verified domain. Before using the AutoSkill Market sender, verify `autoskillmarket.com` in Resend and add only the DNS records Resend provides. Then confirm SPF/DKIM and configure DMARC deliberately. Do not guess DNS values or overwrite existing records.

## Supabase setup (manual, only after approval)

1. Review and apply `20270102120000_booking_email_outbox.sql` to a disposable database first.
2. Deploy `supabase/functions/booking-email-webhook/index.ts` as `booking-email-webhook` with JWT verification disabled because the function validates its dedicated webhook secret itself.
3. Add the four secrets above in Edge Function Secrets.
4. Create a Database Webhook for INSERT on `public.booking_email_outbox`, POSTing to the function URL with header `x-booking-email-secret: <same secret>` and JSON body enabled.
5. Test pending, accepted, declined, in-progress, completed, and cancelled events with controlled test mailboxes. Verify both recipient roles, duplicate webhook delivery, unauthorized requests, missing recipient email, and provider failures.
6. Inspect outbox state and Resend delivery logs before considering production activation.

## Recovery / retries

Failed rows are marked `failed`; re-dispatch the corresponding outbox INSERT webhook after checking the recorded error. Rows stuck in `processing` after a function crash need operator review before resetting to `pending`. Do not blindly replay a row after the provider accepted it; use its event ID and provider idempotency record.

## Current scope and limits

- Booking notifications go to the booking customer and assigned technician only.
- Admin alert routing is not included yet; it needs an explicit admin recipient policy.
- This outbox is not a general marketing email system.
- Supabase Auth confirmation and password-reset email delivery remain a separate SMTP/Auth-provider configuration.
- The function sends no messages until it is deployed, secrets are set, domain is verified, and the database webhook is configured.
