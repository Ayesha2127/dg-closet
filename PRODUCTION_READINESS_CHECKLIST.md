# PRODUCTION_READINESS_CHECKLIST.md

**Project:** DG Closet  
**Date:** 30 December 2026  
**Overall status:** **NOT READY FOR PRODUCTION LAUNCH**

Domain purchase, DNS changes, paid deployment and production email remain disabled pending separate explicit owner approval.

## 1. Classification

### DONE AND VERIFIED

- Existing storefront pages and customer-facing flows implemented.
- Online bank transfer only; no Cash on Delivery.
- Server-side prices and delivery charges: Karachi PKR 500, outside Karachi PKR 700.
- Private payment-proof upload/signature/size/path protections.
- Secure order-number + email tracking response without private customer fields.
- Central payment verification with proof, permission and transition enforcement.
- Atomic stock deduction on successful payment verification in isolated tests.
- Exactly-once stock restoration after verified-order cancellation in isolated tests.
- Admin roles and existing permission sets preserved.
- Session cookies, hashed tokens, expiry, logout and revocation controls implemented.
- Delegated privilege escalation and owner-account protections added.
- Explicit activation disable state and trusted-proxy handling added.
- Idempotency customer/request binding and concurrent request protection added.
- Dedicated Collections management and product SKU/slug/partial-update protections added.
- Approved product colours and homepage sections implemented.
- General public configuration separated from checkout bank instructions.
- CSP Report-Only header configured.
- Disabled Studio returns 404 and dormant Sanity integration was removed.
- Email HTML escaping, URL safety, durable dedupe and outbox retry implemented.
- Push subscription ownership, preferences and revocation cleanup implemented.
- Accessibility improvements for contrast, marquee, hero targets, admin menus, headings and required form semantics.
- Canonical metadata and safe JSON-LD serialisation implemented.
- Unit/API tests: 152/152 passed.
- Lint, typecheck and production build passed.
- Dependency audit: 0 vulnerabilities at the dated verification.
- Automated browser checks at 360/390/768/1280px completed without horizontal overflow.
- Live product/collection/order/proof/admin preservation verified read-only.

### IMPLEMENTED BUT NOT VERIFIED

- Real authenticated Owner, Manager and Developer browser workflows.
- Real customer order → proof → admin review → tracking journey.
- Real production email delivery and provider failure recovery.
- Real Web Push delivery on physical devices.
- Production HTTPS cookies/HSTS behaviour and CSP observation/enforcement.
- External hosting proxy behaviour and hosted database connection-pool concurrency.
- Final production order/payment/notification acceptance testing.

### PARTIALLY COMPLETE

- Variant inventory: strict variant mode is implemented, but existing products remain in approved legacy-safe mode until exact quantities are supplied.
- Inventory movement ledger: implemented in code and tested, but no live movement history was fabricated.
- Upload content validation: signature/size/body controls and bucket restrictions exist, but full decoding/dimension limits are not implemented.
- Audit logging: required action coverage and redaction were added, but retention/archival policy and failure retry policy need production acceptance.
- Accessibility: automated/code-level improvements are verified, but real keyboard/screen-reader/device testing remains incomplete.
- Backup and recovery: procedures are documented, but no backup/restore has been verified.

### BLOCKED

- Private proof-storage migration to durable private Supabase Storage: requires an approved backup destination/method and verified rollback plan.
- Reviewed RLS/grant changes for `store_documents`: requires staged verification and recovery because an incorrect policy could block the working server.
- Production recovery claim: requires an actual isolated restore drill.
- Authenticated live admin browser acceptance: requires owner-approved controlled access/testing rather than unapproved production mutations.

### DEFERRED

- Domain selection/purchase and DNS configuration.
- Hosting selection, production deployment and HTTPS activation.
- `NEXT_PUBLIC_SITE_URL` production value.
- Resend sender-domain verification, SPF/DKIM/DMARC, verified `EMAIL_FROM` and production email enablement.
- Sale price.
- Dedicated Email Settings module.
- Dedicated Shipping Settings module.
- Brand-story/editorial section.
- Production live order/payment/notification testing.
- Real physical-device and assistive-technology acceptance testing until devices/testers are available.

### NOT APPLICABLE

- Customer accounts, customer password authentication and password reset.
- Payment gateway integration and gateway webhooks.
- New authentication providers.
- A replacement relational database architecture.
- Sanity CMS operation, since the dormant integration was removed and the JSON/database catalogue is active.
- Unnecessary ABAC framework or new notification providers.

## 2. Security and data gates

- [x] Private order/proof APIs reject unauthorised access in automated tests.
- [x] `orders.update` cannot bypass `payment.verify`.
- [x] Owner protection and delegated privilege controls implemented and tested.
- [x] Stock unchanged during pending payment and proof upload.
- [x] Stock deducted once on successful verification in isolated tests.
- [x] Insufficient stock fails without partial deduction in isolated tests.
- [x] Verified-order cancellation restores exactly once in isolated tests.
- [x] Existing live pending order/proof untouched.
- [x] Existing live admin accounts and permissions preserved.
- [x] Dependency audit clean at dated verification.
- [x] General public config contains no bank fields.
- [x] Checkout bank instructions remain available through the dedicated endpoint.
- [x] Private proof files are not in the public directory.

## 3. Required owner actions before production launch

1. Approve a backup destination/method and complete a verified isolated restore drill.
2. Establish a private source/Git checkpoint and recovery procedure.
3. Supply or approve exact per-variant quantities before activating strict variant inventory on existing products.
4. Approve and execute private proof-storage migration with copy/checksum/verification/rollback.
5. Complete authenticated Owner/Manager/Developer acceptance journeys in a controlled environment.
6. Complete real mobile/tablet, keyboard and screen-reader testing.
7. Select and purchase the domain only with explicit approval.
8. Configure production HTTPS and the real `NEXT_PUBLIC_SITE_URL`.
9. Verify the Resend sending domain, SPF/DKIM and recommended DMARC, provide verified `EMAIL_FROM`, and explicitly approve production email testing.
10. Approve hosting/deployment and final production smoke tests separately.
11. Decide whether to apply reviewed RLS/grant hardening with staged recovery available.
12. Review remaining legacy payment artefacts before any deletion.

## 4. Explicit production gates still closed

- Domain not purchased.
- DNS not changed.
- Production deployment not performed.
- Production email not enabled.
- Real checkout/payment/proof testing not performed.
- Backup restoration not verified.
- Private proof-storage migration not completed.
- Real-device/screen-reader QA not completed.

**Verdict: NOT READY FOR PRODUCTION LAUNCH.** The codebase is substantially hardened and locally verified, but the blocked and unverified items above must be closed with evidence before a safe production launch.
