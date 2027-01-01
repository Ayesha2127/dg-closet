# DG Closet — Online Store

DG Closet is a feminine premium clothing store with a storefront, catalogue,
cart, city-based checkout, bank-transfer payment-proof verification, secure
order tracking and a role-based admin dashboard.

The active project uses Next.js 15, React 19, TypeScript, Tailwind CSS,
Supabase/PostgreSQL and the existing JSON/database catalogue architecture.

## 1. Commands

```bash
npm install
npm run dev
npm test
npm run lint
npx tsc --noEmit --incremental false
npm run build
npm start
```

Do not run `npm run build` while a development or production server is using
the same `.next` directory.

## 2. Catalogue and data

The catalogue uses the active `store_documents` table in PostgreSQL when
`DATABASE_URL` is configured. Without a database URL, local JSON files under
`./data` are used for development and isolated tests.

The optional Sanity integration and public Studio route have been removed.
The active JSON/database catalogue remains in use. No Sanity variables are
required.

New payment proofs are stored in the private Supabase Storage bucket
`dg-payment-proofs` when configured. Existing local proofs under
`data/payment-proofs/` remain readable as a legacy fallback. Product media
can use the configured Supabase Storage bucket or the local private fallback.
Product media is public where required for the storefront; payment proofs are
not public.

## 3. Storefront

The storefront includes the homepage, collections, product details, cart,
checkout, order confirmation, order tracking, wishlist, About, Contact, FAQ,
shipping/returns/privacy/terms policies and the Men's Collection coming-soon
page.

The homepage includes:

- Three-video hero carousel with reduced-motion support.
- Featured Collection with catalogue-derived price ranges.
- New Arrivals, Festive Collection and Winter Collection.
- Happy Customers gallery with pause/resume and reduced-motion support.

Homepage product placement and featured-collection selection are managed in
Admin → Products and Admin → Collections, with safe legacy fallbacks for
existing data.

## 4. Admin

Open `/admin` and activate an authorised device with the shared access key,
name and authorised email. The existing roles are Owner, Manager, Developer
and Team.

Admin modules include:

- Overview and audit log.
- Orders, payment review and fulfilment updates.
- Products, collections, media, sizes, colours and SKU codes.
- Variant inventory.
- Team access and device sessions.
- Store settings and notification status.

Collections are created and edited from Admin → Collections. Products are
assigned to existing collections from the Add/Edit Product form. Each collection
also has an Out of Stock switch that blocks its products without changing their
stored stock quantities.

The current session policy remains 30-day idle and 90-day absolute. Session
cookies are HTTP-only and SameSite=Lax, with Secure enabled in production.

## 5. Inventory and payment policy

Payment is online bank transfer only. Cash on Delivery is not available.

Stock lifecycle:

1. Order submitted: stock is unchanged.
2. Payment pending or proof uploaded: stock is unchanged.
3. Payment rejected: stock is unchanged.
4. Payment successfully verified: stock is deducted atomically.
5. Repeated verification: stock is never deducted twice.
6. Verified order cancelled: deducted stock is restored exactly once.
7. Insufficient stock: verification fails without partial deduction.

Existing products use legacy-safe product stock until exact variant quantities
are supplied. Strict variant inventory requires explicit quantities for every
valid size/colour combination. Historical stock movements are not fabricated.

Products may show a TBA price, but checkout rejects missing, zero, negative or
invalid prices.

## 6. Public and checkout configuration

General store settings are available at `/api/store-config` without bank
fields. Approved bank-transfer instructions are served separately at
`/api/payment-instructions` for the checkout flow. Bank values must never be
printed in logs or reports.

Delivery charges are Karachi PKR 500 and outside Karachi PKR 700.

## 7. Email and notifications

Email uses Resend through a server-only integration. Production sending remains
disabled until a domain is purchased and verified, SPF/DKIM and recommended
DMARC are configured, a verified `EMAIL_FROM` is supplied and the owner
explicitly approves production email testing.

Email HTML values are escaped, unsafe links are omitted, dedupe keys are
durable, and failed events are stored in an outbox with bounded retries and
backoff.

New-order notifications use the existing dashboard, email and Web Push
architecture. Notification failure does not change a successfully saved order
into a failed order. Failed event work is persisted for retry.

## 8. Security and privacy

- Server-side authorisation protects admin pages and APIs.
- Payment decisions require `payment.verify`.
- Team security actions have explicit owner protections.
- Admin activation has explicit disabled-state handling.
- Proxy headers are trusted only when explicitly configured.
- CSRF checks protect state-changing API requests.
- Payment proofs require authorised access and are never publicly served.
- Uploads use MIME/signature and size validation.
- CSP is initially configured in Report-Only mode.
- Unconfigured `/studio` returns 404.
- Audit metadata is sanitised and sensitive values are excluded.
- Public configuration excludes private administrative settings and secrets.

## 9. Environment

See `.env.example` for variable names and placeholder values. Never commit or
paste `.env.local` contents.

Required for production:

- `DATABASE_URL`
- `NEXT_PUBLIC_SITE_URL`

Configured for the current local project:

- `ADMIN_ACTIVATION_KEY` for the initial bootstrap.
- `RESEND_API_KEY`, while production email remains disabled.
- `SUPABASE_STORAGE_URL`, `SUPABASE_STORAGE_BUCKET` and
  `SUPABASE_SERVICE_ROLE_KEY` for product media.

Optional trusted-proxy settings are `TRUST_PROXY`, `TRUSTED_PROXY_HOPS` and
`CLIENT_IP_HEADER`.

Reserved variable names are documented but not removed merely because they
are currently unused.

## 10. Tests and verification

Vitest covers authentication, authorisation, payment decisions, order creation,
idempotency, inventory, stock deduction/restoration, collection and product
administration, email security, public configuration, push ownership and event
retry behaviour.

Tests use isolated temporary data and never modify the live database. Run:

```bash
npm test
npm run lint
npx tsc --noEmit --incremental false
npm run build
npm audit
```

Automated browser checks do not replace real-device, screen-reader,
production HTTPS or authenticated owner/manager acceptance testing.

## 11. Backup and recovery

No verified restore drill or provider-backup configuration has been established
for this project. The owner chose to proceed with implementation without
creating backups during this phase. Consequently, risky database or private
proof-storage migrations remain deferred until an approved recovery method is
available.

Do not delete the existing pending order, its private proof or uncertain
payment artefacts. Do not overwrite the separate C: drive backup.

## 12. Production deployment — deferred

No domain purchase, DNS change, paid hosting deployment or production email
enablement has been performed. These require separate explicit approval.
