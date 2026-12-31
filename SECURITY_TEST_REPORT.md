# SECURITY_TEST_REPORT.md

**Project:** DG Closet  
**Date:** 30 December 2026  
**Environment:** Local Windows development machine, Node.js 24.13.0, Next.js 15.5.31  
**Test isolation:** Vitest uses temporary working directories and `DATABASE_URL=""`; live Supabase data was not used by automated tests.

## 1. Automated checks executed

| Check | Command | Result |
|---|---|---|
| Unit/API regression suite | `npm test` | **PASS — 20 test files, 152 tests passed, 152 total** |
| Lint | `npm run lint` | **PASS — no errors or warnings** |
| Typecheck | `npx tsc --noEmit --incremental false` | **PASS — no type errors** |
| Production build | `npm run build` | **PASS — compiled successfully and generated application routes** |
| Dependency audit | `npm audit` | **PASS — 0 vulnerabilities** |

The build output reported Next.js 15.5.31 and 27 generated static pages. Sanity Studio is no longer part of the application routes.

## 2. Regression coverage added

The original 79 tests were preserved. Additional coverage includes:

- Payment permission enforcement and valid/invalid state transitions.
- Rejected-to-verified recovery and idempotent repeated decisions.
- Proof requirement and responsible-admin recording.
- Delegated privilege escalation, owner protection and session revocation policy.
- Admin activation lifecycle, disabled state and trusted proxy handling.
- Rate-limit storage failure handling.
- Concurrent session refresh/revocation behaviour.
- Idempotency identity/payload binding and concurrent submissions.
- TBA/nonpositive checkout price rejection.
- Collection creation, non-Latin slug handling, duplicate prevention, safe deletion and product relationships.
- Product SKU uniqueness, slug persistence and partial-update field preservation.
- Homepage section ordering, featured collection selection, price ranges and approved colours.
- Stock unchanged on order creation/proof upload/rejection.
- Exact variant deduction on verification, no double deduction and insufficient-stock rollback.
- Exactly-once stock restoration after verified-order cancellation.
- Concurrent payment verification and duplicate cart-line aggregation.
- Email HTML escaping, unsafe URL omission, dedupe persistence and outbox retry.
- General public configuration without bank fields and checkout payment-instruction delivery.
- Push subscription ownership and removal protection.
- Persisted order-event retry without losing the saved order.

## 3. Browser testing performed

Automated headless-Chrome checks were performed against the local production build.

- 44 route/viewport checks at 360px, 390px, 768px and 1280px.
- Routes included homepage, collections, product, cart, checkout, tracking, About, Contact, FAQ, admin activation and 404.
- No horizontal overflow was detected in any checked route/viewport.
- Unauthenticated admin APIs returned 401 for overview, products, collections and notifications.
- Disabled `/studio` returned HTTP 404.
- General `/api/store-config` returned no payment methods/bank fields.
- `/api/payment-instructions` returned the configured bank method for checkout without printing bank values.
- Canonical metadata and approved product colours rendered correctly.
- Hero dots measured 32×32px and the contrast token updated to `#875c73`.
- Existing automated cart and delivery checks passed in isolated browser storage.

Browser testing was automated. It was not a manual physical-device or screen-reader test.

## 4. Security results verified

- `orders.update` cannot bypass `payment.verify`.
- Existing manager payment verification works in isolated route tests.
- Viewer-only access cannot add internal notes.
- Delegated team managers cannot create owners, escalate themselves or revoke owner sessions.
- Notification reads require `orders.view`.
- Invalid payment transitions and unsafe courier URLs are rejected.
- Invalid activation keys do not create sessions.
- Explicitly disabled activation cannot be restored by the bootstrap key.
- Untrusted forwarded IP headers are ignored by default.
- Payment proofs remain behind authorised access.
- Public configuration excludes bank fields and private settings.
- Live dependency audit reports zero known vulnerabilities.

## 5. Live-data preservation verified

Read-only database verification after implementation confirmed:

- 28 products and 25 collections remain present.
- Every existing product stock remains 10.
- The existing pending order remains `payment_pending_verification` with payment status `pending`.
- Its private proof file still exists and no stock ledger was added to that order.
- All three existing admin accounts remain active with their previous permission sets.
- No live inventory document was created.
- Existing email logs and notification records were not cleared.

The targeted catalogue update changed only the approved colour labels and homepage placement fields. No prices, descriptions, stock quantities or collection assignments were changed.

## 6. Tests not performed / NOT VERIFIED

The following were **NOT VERIFIED**:

- Authenticated owner, manager and developer journeys in real browser sessions.
- Real customer checkout, real payment-proof upload, real payment and real order submission.
- Real production email delivery or provider failure/recovery.
- Real Web Push delivery on a physical device.
- Android, iOS and tablet physical-device testing.
- Keyboard-only and screen-reader testing with assistive technology.
- Core Web Vitals measurement on production HTTPS.
- CSP Report-Only observation and enforcement on a real deployed site.
- Supabase managed backup restoration.
- Private proof-storage migration to Supabase Storage.
- Concurrent load testing against the hosted Supabase connection pool.

## 7. Manual QA checklist for owner acceptance

- [ ] Owner activates a device and reopens the dashboard without repeated routine login.
- [ ] Manager accesses only the existing permitted order/product modules.
- [ ] Developer accesses only the existing permitted modules.
- [ ] Owner reviews a real order and private proof after a controlled test approval.
- [ ] Customer completes an approved isolated test order and order-number + email tracking.
- [ ] Owner verifies payment once and stock changes exactly once in an approved test environment.
- [ ] Repeated verification does not change stock again.
- [ ] Real mobile/tablet checkout and proof upload.
- [ ] Keyboard-only admin dropdown/drawer and storefront navigation.
- [ ] Screen-reader labels and error announcements.
- [ ] Production HTTPS, secure cookies and HSTS after deployment approval.

No real production orders, payments or customer proof submissions were performed during this work.
