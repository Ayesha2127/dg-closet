# DG Closet — Current Architecture

## Stack

- Next.js 15.5.31 App Router, React 19 and TypeScript.
- Tailwind CSS v4 design tokens.
- PostgreSQL through Supabase using the existing `store_documents` table.
- Local JSON fallback for development and isolated tests.
- Supabase Storage for public product media, with local fallback.
- Private local payment-proof storage.
- Resend-compatible server-side email integration with production sending off.
- Web Push with VAPID and user/session-bound subscriptions.
- Vitest unit and API regression tests.

Sanity and the public Studio route have been removed. The active catalogue is
the JSON/database catalogue.

## Data model

`store_documents` stores JSONB documents for orders, catalogue, admin access,
audit, notifications, email outbox/logs, push subscriptions, store settings,
rate limits, inventory movements and order events.

Critical mutations use transaction locks. Order creation and payment-related
inventory changes coordinate the orders, catalogue and inventory documents in
one transaction. No destructive relational migration is used.

## Authentication and authorisation

Admin devices use a shared activation key plus an authorised email. Session
tokens are random, stored hashed and delivered in HTTP-only cookies. The
existing 30-day idle and 90-day absolute policy is preserved.

Owner, Manager, Developer and Team permissions are enforced server-side.
Owner account security actions, self-escalation prevention and last-owner
protection are enforced independently of sidebar visibility.

## Orders, payment and inventory

New orders start as `payment_pending_verification`. A proof upload never marks
an order paid. Order totals and delivery charges are computed server-side.

Stable variant IDs identify size/colour combinations. Existing products remain
in legacy inventory mode until exact variant quantities are supplied. Strict
variant mode deducts the exact selected variant at successful payment
verification. Verified-order cancellation restores stock exactly once when a
deduction ledger entry exists.

Insufficient stock causes a controlled conflict with no partial deduction or
silent cancellation.

## Notifications and email

Orders are durably saved before notification processing. Pending order events
are persisted and retried independently. Email content is HTML-escaped, links
are validated and dedupe keys are durable. Failed email events use an outbox
with bounded attempts and backoff.

Push subscriptions are bound to a user and session, respect notification
preferences and are disabled when access or sessions are revoked.

## Public and private configuration

`/api/store-config` exposes general store settings without bank fields.
`/api/payment-instructions` serves the approved bank-transfer instructions for
checkout with private/no-store caching.

Private administrative settings remain protected by `settings.manage`.

## Security and operations

- CSRF checks protect state-changing API requests.
- Activation disable state cannot be silently reversed by bootstrap fallback.
- Forwarded IP headers are trusted only with explicit proxy configuration.
- Product-media uploads use signature/size validation and safe generated names.
- Bucket-level MIME and 50 MB restrictions match application limits.
- Payment proofs use private Supabase Storage when configured, with local private storage as a development/legacy fallback. Product media uses configured Supabase Storage or local fallback.
- CSP starts in Report-Only mode.
- Disabled `/studio` returns 404.
- No domain purchase, DNS change, deployment or production email enablement is
  part of this implementation phase.

## Recovery limitation

A verified restore drill and provider-backup configuration have not been
established. The owner explicitly proceeded without backup creation during this
phase. Destructive database or private proof-storage migrations therefore
remain blocked pending an approved recovery plan.
