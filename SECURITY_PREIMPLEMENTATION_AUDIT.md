# DG CLOSET — Security & Production Readiness Pre-Implementation Audit

**Status: READ-ONLY. No files, packages, database records, migrations, backups, settings or fixes were created or changed.**

Roman Urdu mein short verdict: existing architecture kaafi useful hai aur ise rebuild karne ki zaroorat nahi. Lekin current implementation mein kuch **confirmed critical security and data-integrity defects** hain. Abhi website ko “secure and production-ready” claim nahi kiya ja sakta. Neeche har master-prompt phase ka status, genuine fixes, affected files aur existing functionality/data par unke possible effects diye gaye hain.

## 1. Verified current baseline

| Area | Current verified position |
|---|---|
| Git/checkpoint | `D:\dg-closet-dresses` is **not a Git repository**. Therefore uncommitted changes and historical rollback points cannot currently be identified. No checkpoint was created because you prohibited changes. |
| Database | Live Supabase/PostgreSQL connection works. Active application schema is only `store_documents`; the relational migration `0001_init.sql` is not active. |
| Preserved data | 28 products, 25 collections, one payment-pending order with its private proof, three active admin accounts, four development email logs and one notification. No customer identifiers are reproduced here. All existing products currently have stock 10; no current null/zero product prices were found. |
| Admin accounts | Fabiha Amir/Owner, Nashra/Manager and Ayesha/Developer remain active. Their existing permissions are recorded in the matrix below. No account or permission was changed. |
| Environment names | Present: `DATABASE_URL`, `ADMIN_ACTIVATION_KEY`, `RESEND_API_KEY`, `SUPABASE_STORAGE_URL`, `SUPABASE_STORAGE_BUCKET`, `SUPABASE_SERVICE_ROLE_KEY`. Missing: `NEXT_PUBLIC_SITE_URL`, `EMAIL_FROM`, `EMAIL_ENABLED`, all `SANITY_*`, and four reserved/unread variable names. No values are disclosed. |
| Security baseline | Server-side admin guards, hashed session tokens, HTTP-only/SameSite cookies, production-secure cookie logic, CSRF checks, private proof route, upload signature checks and baseline security headers already exist. |
| Database security | RLS is disabled with zero policies on `store_documents`; current `anon` and `authenticated` SELECT privileges are false. A public anonymous-key breach was **not demonstrated**, but grants/RLS still need reviewed hardening. |
| Storage | Product media uses a live public Supabase bucket. Payment proofs remain on local private disk. Public product media is intentional; proof durability on serverless hosting is not established. |
| Backup/recovery | **NOT VERIFIED.** No backup script or recovery runbook exists. `pg_dump`, `pg_restore` and Supabase CLI are not available on PATH. Provider backup settings and a successful restore were not verified. |
| Quality baseline | Immediately before this instruction, with no application source changes since: **79/79 tests passed, lint passed, typecheck passed and production build passed**. These commands were not rerun during this no-write inspection because build tooling can regenerate files. Last production dependency audit: **30 advisories — 12 high, 18 moderate**. |
| Deliverables | `SECURITY_IMPLEMENTATION_REPORT.md`, `SECURITY_TEST_REPORT.md`, `DATABASE_BACKUP_AND_RECOVERY.md` and `PRODUCTION_READINESS_CHECKLIST.md` do not exist yet. Only `DG_CLOSET_REAUDIT_REPORT.md` exists. |

## 2. Master-prompt task-by-task comparison

| Master-prompt area | Already implemented | Incomplete / genuinely needs fixing | Functional or data risk |
|---|---|---|---|
| **Phase 0 — baseline and backup** | Project, schema, environment and previous audit inspected; live counts recorded | No Git checkpoint, verified database/proof backup, restore drill or implementation report yet | Implementing without these risks an unreliable rollback |
| **Phase 1 — IDOR/resource ownership** | Order number + email tracking, generic errors, private-field allowlist, private proof access and broad admin server guards | Idempotency keys are not bound to customer/payload; order notifications lack the correct permission check; stronger tracking-ownership policy needs a decision | Stronger tracking verification could change the current guest workflow; do not impose it without approval |
| **Phase 2 — RBAC and sessions** | Four roles, stored permissions, server guards, random hashed tokens, secure cookie settings, expiry, logout and revocation | Payment authorisation bypass; delegated team-manager escalation and weak owner protection; possible stale write reviving revoked sessions | Owner/Manager/Developer legitimate access and existing session duration should remain unchanged unless specifically authorised |
| **Phase 3 — activation/network trust** | Hashed activation key, constant-time verification, bootstrap, rate limits and audit events | Explicit activation disable is silently reversed by the environment bootstrap key; leftmost XFF is trusted for throttling | Incorrect fixes could block fresh onboarding or throttle legitimate customers as one user |
| **Phase 4 — database atomicity/inventory** | A genuine row-locked `updateDocument()` primitive exists; server-side stock validation and pricing exist | Order, status and catalogue writes are non-atomic; no stock decrement/reservation, quantity aggregation, movement ledger or database uniqueness constraints | Concurrent orders can be lost or oversold. Deployment must not alter current stock quantities |
| **Phase 5 — idempotency/concurrency** | Client idempotency key, server replay and unit tests exist | Replay is raceable and not database-unique; identity/payload binding missing; stock validation currently precedes replay; admin actions are not idempotent | Poorly designed retry rules could reject legitimate customer retries |
| **Phase 6 — payment workflow** | Bank transfer only, proof upload, pending status, private proof access and admin decisions exist | Verification/rejection do not enforce proof presence, valid transitions, terminal-state protection or duplicate suppression | Tightening transitions must preserve the valid rejected-to-verified recovery workflow |
| **Phase 7 — email security/reliability** | Resend server-side integration, seven templates, reply-to, development logging and dedupe keys exist | HTML escaping, safe URLs, atomic dedupe, timeout and retry handling are incomplete; live sending is correctly off | Normal emails should remain visually unchanged; malformed legacy URLs may need controlled rejection |
| **Phase 8 — upload/storage security** | MIME/signature checks, size limits, generated names, traversal protection and public/private separation | Full content/body limits, durable private proof storage, bucket policies and database grants need review | Proof migration must verify every file and retain rollback; a wrong bucket policy could expose proofs or break product media |
| **Phase 9 — audit/re-authorisation** | Many login, team, settings, order and collection actions are audited; several sensitive actions require key confirmation | Missing product create/update, proof-view and some security-action audits; incomplete re-authentication, redaction, retention and atomic appends | Extra prompts must not obstruct emergency admin access; audit failure must not falsely report that a completed action failed |
| **Phase 10 — push lifecycle** | Lock-screen-safe payloads, explicit opt-in, failure isolation and stale-subscription detection | No user/session ownership, preference enforcement or revocation cleanup; global count/delete and non-atomic updates | Existing devices may need reassignment or re-enabling after migration |
| **Phase 11 — API/input/business logic** | Core server validation, safe errors, online-only payment and protected private settings exist | Partial product PATCH can erase fields; zero/TBA-priced orders; duplicate cart-line quantities; unsafe courier URLs; malformed JSON handling; false order failure after notification errors; bank disclosure decision required | Naive changes can break checkout, product editing, tracking or admin notifications |
| **Phase 12 — headers/CSP/Studio** | Nosniff, frame, referrer, permissions and production HSTS headers exist | CSP is absent; `/studio` is publicly rendered even when Sanity is unconfigured and currently shows an error | An untested CSP can break Next scripts, media, admin or push. Disabling unconfigured Studio should not affect the active catalogue |
| **Phase 13 — dependencies** | Current lockfile and 30-advisory audit evidence exist | Targeted compatible remediation has not been performed | Updates may affect build, CSS, routes and dormant Sanity functionality. No forced or blanket upgrade should be used |
| **Phase 14 — backup/migration/rollback** | README contains only a one-line backup hint | Verified database backup, proof/media backup, restore procedure, migration runbook and rollback plan are missing | This is a prerequisite before any risky data-related work |
| **Phase 15 — failure recovery** | Safe error page and generic API errors exist | Notification failure can produce a false order failure; failed writes can leave orphan proofs; no reliable event retry; local JSON corruption can be treated as missing data | Recovery fixes must not duplicate orders/emails or corrupt stock |
| **Phase 16 — customer authentication/password reset** | Guest checkout and order number + email tracking exist | **NOT APPLICABLE:** there is no customer account or password-reset system | Do not introduce customer authentication just to satisfy this phase |
| **Phase 17 — end-to-end testing** | 79 unit tests cover important isolated logic | No authenticated admin E2E, real order/proof/tracking E2E, security regression suite or browser harness in the repository | Live test orders and proofs require explicit approval and must not pollute customer data |
| **Phase 18 — real-device/manual QA** | Automated desktop and 390px mobile browser checks were performed | Real Android/iOS/tablet, keyboard, screen-reader, session-restart, CWV and manual email/push tests remain **NOT VERIFIED** | Simulated viewport results must never be reported as real-device passes |
| **Phases 21–24 — deliverables/acceptance/deferred scope** | Deferred gateway, customer auth, new infrastructure and deployment scope remain untouched | Four required reports are absent; final acceptance criteria are not met; implementation has not begun | Documents must distinguish implemented from actually verified work and retain honest failures |

## 3. Confirmed defects that genuinely need fixing

These were confirmed directly from source code. No defect was exploited against the live site during this inspection.

| Priority | Confirmed defect and evidence | Required correction |
|---|---|---|
| **Critical** | **Payment permission bypass:** `orders.update` can set an order to `payment_verified` or `payment_rejected` through `set_status`, bypassing `payment.verify`, and can leave order/payment status inconsistent. Evidence: `src/app/api/admin/orders/[orderNumber]/route.ts:47-55,83-85,111-169`. | Route every payment decision through one `payment.verify`-protected atomic transition function. |
| **Critical, currently latent for existing Manager/Developer accounts** | **Delegated team-management escalation:** a user with `team.manage` can create owners, edit their own role/permissions, strip the last owner’s permissions without demoting them and revoke owner sessions. Existing live Manager/Developer accounts do not currently have `team.manage`; only Owner does. Evidence: `src/app/api/admin/team/route.ts:42-108`, `team/[id]/route.ts:18-145`, `sessions/[id]/route.ts:14-22`. | Make owner administration/security actions owner-only and prevent delegated self-escalation. |
| **High** | **Idempotency-key replay weakness:** a known/reused key returns an existing order without matching customer email or request payload. Exploitation requires knowing/reusing the key; no current exposure was demonstrated. Evidence: `src/lib/orders.ts:142-144,202-209`, `src/app/api/orders/route.ts:61-73`. | Bind keys to normalised customer identity and a safe request fingerprint; reject mismatched reuse without revealing the order. |
| **Critical** | **Stock and order integrity:** duplicate lines for one product are checked independently, stock is never decremented, order/status/catalogue writes are unlocked, and identifiers have no database uniqueness protection. Evidence: `src/lib/orders.ts:181-275,305-318`, `src/lib/catalog/json-store.ts:100-187`, `src/lib/server/db.ts:105-148`. | Use existing row locks and coordinated order/catalogue transactions; aggregate quantities and protect idempotency/order numbers. |
| **Critical, timing-dependent** | **Session revocation race:** a five-minute last-seen update fires an unawaited whole-admin-store write, which can overwrite a newer revocation, deactivation, key rotation or user addition. Evidence: `src/lib/server/session.ts:58-80,96-103`, `src/lib/server/admin.ts:55-69`. | Make admin-store mutations atomic and remove/await the background write safely. |
| **High** | **Activation can re-enable itself:** disabling sets the hash to null, and activation treats that as a fresh install and re-seeds from the environment key. Evidence: `src/app/api/admin/activation-key/route.ts:44-53`, `activate/route.ts:72-80`. | Represent fresh, bootstrapped and explicitly disabled states separately. |
| **Critical** | **Saved order can be reported as failed:** notification/audit failure after saving returns “We could not save your order”; a retry can skip remaining events. Evidence: `src/app/api/orders/route.ts:56-81`, `src/lib/server/order-events.ts:12-71`. | Return success after durable commit, isolate side effects and persist/retry event delivery. |
| **High** | **Payment state discipline:** verify/reject can operate on terminal/cancelled orders, ignore proof presence and append duplicate history. | Enforce legal transitions, proof requirements and idempotent decisions. |
| **Critical data-integrity defect** | **Partial product PATCH can erase omitted fields**, including stock, price, colours and images. Evidence: `src/app/api/admin/products/[slug]/route.ts:46-68`, `src/lib/catalog/json-store.ts:48-79`. | Merge existing data with supplied fields and distinguish missing values from explicit null. |
| **High** | **Zero/TBA-priced orders and duplicate-line stock bypass** are accepted. Current live catalogue has no null/zero prices, but the defect is real. | Preserve “price to be announced” display but prevent nonpositive-priced checkout and aggregate stock correctly. |
| **High** | **Push ownership/revocation/preferences are missing.** Existing live push subscriptions are currently zero, but the implementation is unsafe. | Bind subscriptions to user/session and enforce active access, preferences and self-only changes. |
| **High** | **Email/JSON-LD injection and URL-validation gaps** exist. Email is currently disabled and courier URLs are displayed as text, limiting present exposure. | Escape dynamic output and validate URL schemes before storage/rendering. |
| **High, deployment-dependent** | **Payment proofs are local-only** and can be lost on ephemeral hosting. | Migrate to verified durable private storage with rollback. |
| **High, live host behaviour unverified** | **XFF is unconditionally trusted** for activation, order and admin throttles; database rate limiting silently falls back to process memory on failure. | Introduce deployment-aware trusted proxy handling and controlled failure behaviour. |
| **Medium** | Notification content is available to any active admin without `orders.view`; `orders.view` alone can write internal notes and receives success for missing orders. Evidence: `src/app/api/admin/notifications/route.ts:13-31`, `orders/[orderNumber]/route.ts:172-194`. | Require appropriate permissions and correct 404 responses. |
| **Medium, business/security decision** | Bank instructions, including account number/IBAN when configured, are returned by public `/api/store-config`; private settings editing remains protected. | Preserve necessary checkout instructions but explicitly decide the public API disclosure model. |
| **Hardening, not a demonstrated breach** | RLS is disabled, CSP is absent and unconfigured Studio renders an error. Current anon/authenticated database SELECT privileges are false. | Review grants/RLS, stage CSP and return a controlled unavailable response for disabled Studio. |

## 4. Current permission matrix to preserve and test

| Principal | Actual current server permissions | Inspection result |
|---|---|---|
| **Owner — Fabiha Amir** | All eight permissions: orders, payment, products, settings, team and audit | Active account; full access is represented in the database |
| **Manager — Nashra** | `orders.view`, `orders.update`, `payment.verify`, `products.manage` | Active account; no `team.manage` or settings-management permission |
| **Developer — Ayesha** | Manager’s four permissions plus `settings.view`, `audit.view` | Active account; no `team.manage` or settings-management permission |
| **Unauthenticated visitor** | No admin permissions | Sampled private admin APIs returned 401 |
| **Revoked/expired session** | Code rejects revoked, expired and inactive-user sessions | Covered by existing auth tests, but the concurrent revocation-write race must be fixed |

## 5. Safe implementation plan — only after your approval

### Phase 0 — checkpoint and recovery baseline

- Establish a private Git repository/checkpoint or an approved source backup without touching the C: backup.
- Obtain verified database and per-document backups plus an encrypted payment-proof backup in an approved location.
- Document backup, restore and rollback. Do not make database changes until recovery is credible.
- Create the initial `SECURITY_IMPLEMENTATION_REPORT.md`.

### Phase 1 — critical access control

- Fix payment authorisation, delegated escalation, owner protection and notification/note permissions.
- Bind idempotency keys to customer/request identity.
- Make activation disable persistent and use a deployment-aware trusted-IP helper.
- Make admin/session mutations atomic while preserving current session duration and legitimate account access.

**Main files:** admin activation, team, session, notifications and order routes; `src/lib/permissions.ts`; `src/lib/server/admin.ts`, `session.ts`; `TeamManager.tsx` and `OrderActions.tsx`.

### Phase 2 — database integrity and inventory

- Reuse and extend the existing row-locked document update mechanism.
- Make order creation, order updates, catalogue changes, audit/email/notification writes and status transitions safe under concurrency.
- Lock order and catalogue documents together where required, aggregate product quantities and decrement stock atomically.
- Introduce exactly-once stock restoration for cancellations according to the approved policy.
- Preserve every existing product, collection, order, proof, stock value and admin account.

**Main files:** `src/lib/orders.ts`, `src/lib/server/db.ts`, `store.ts`, catalogue stores and relevant order/product APIs.

**Explicitly do not apply `supabase/migrations/0001_init.sql` blindly.** It is non-idempotent, unused by the application and incompatible with parts of the live model. Any future migration must be separately reviewed and additive.

### Phase 3 — payment, API, email, upload and audit security

- Enforce payment proof/transition/duplicate rules.
- Make partial product updates safe and block zero/TBA-priced checkout.
- Isolate notification failures from successful order creation.
- Escape email/JSON-LD output, validate URLs and strict input types.
- Complete audit coverage and sensitive-action confirmation without logging secrets.

**Main files:** order/product routes, email/templates, audit/order events, proof/media routes, store-config and product page.

### Phase 4 — infrastructure and dependencies

- Add CSP in Report-Only mode first, then enforce only after storefront/admin/media/checkout/push validation.
- Return a controlled unavailable response for `/studio` when Sanity is disabled; keep JSON/database catalogue active.
- Apply targeted, compatible dependency updates after a fresh advisory list. Never use `npm audit fix --force`.
- Review database grants/RLS and public/private storage policies without disrupting the live connection.

### Phase 5 — reliability, testing and evidence

- Fix push ownership/preferences/revocation and safe notification retries.
- Add regression tests for every fixed vulnerability, including concurrent requests and authorization failures.
- Run lint, typecheck, unit/integration/security tests, production build and dependency audit.
- Prepare manual real-device and external-service checklists, marking unavailable tests **NOT VERIFIED**.
- Create the four required reports with actual evidence, remaining risks and rollback details.

## 6. Changes that could affect existing functionality or data

| Proposed change | Possible effect | Required safeguard |
|---|---|---|
| Stock decrement on order creation | Future carts may be rejected when stock is unavailable; cancellation must restore stock correctly | No stock changes during deployment; reconcile the existing pending order only with explicit approval |
| Tighter payment transitions | Admin buttons and permitted status changes may change | Preserve rejected-to-verified recovery and valid fulfilment transitions |
| Owner-only team/security operations | Delegated team managers lose owner-administration abilities | Preserve all three existing accounts and their current legitimate access |
| Session invalidation after permission changes | May sign out administrators or other browser tabs | Decide self-edit/current-session behaviour first; do not shorten the existing session policy arbitrarily |
| Idempotency binding | Poorly defined fingerprints could reject legitimate retries | Test double-click, refresh and network retry scenarios |
| Order success despite notification failure | Customer will correctly see a saved order as successful; failed notifications may become visible for retry | Prevent duplicate emails/alerts and keep existing order numbers/data |
| Private proof-storage migration | Files could become temporarily inaccessible or accidentally public | Copy, checksum, verify, switch and retain a rollback before deleting nothing |
| Product PATCH correction | Full admin-form edits should remain the same; partial API updates become safe | Preserve stable URLs and never invent previously erased product values |
| Strict CSP | Could break scripts, images, videos, admin, checkout, service worker or Studio | Report-Only first and full browser regression testing |
| Dependency updates | Could change build output, CSS or optional Sanity behaviour | Small targeted changes, full checks after each change and lockfile rollback |
| RLS/grant hardening | Incorrect policy can disable the entire storefront/admin dashboard | Inspect actual roles/grants first and stage changes with recovery available |
| Stronger tracking verification | Could change the existing guest tracking experience | Recommended initially: retain order number + email and harden network trust; introduce OTP/magic link only if explicitly approved |
| Bank-config separation | Removing payment methods from public configuration would break checkout/order validation | Preserve necessary guest payment instructions; separate only private administrative settings |

## 7. Decisions required before implementation

Please approve or amend the following:

1. **Phase 0 and the critical-security/database phases** may proceed in the order listed above.
2. **Backup destination and recovery method:** approve a private Git/source checkpoint and an encrypted location for database, proof and media backups. The C: backup will remain untouched.
3. **Inventory policy:** recommended product-level strategy is to **decrement stock atomically when the order is created, retain it while payment is rejected but the order remains recoverable, and restore it exactly once when the order is cancelled**. Existing stock values and the existing pending order will not be retroactively altered without separate approval.
4. **Admin permissions and sessions:** preserve the existing Owner, Manager and Developer permissions and the current 30-day idle/90-day absolute session policy unless you explicitly authorise changes.
5. **Zero/TBA-price rule:** recommended that products may display “price to be announced” but cannot be ordered until a positive price is set. This currently affects no live product because none has a null/zero price.
6. **Tracking ownership:** recommended for now to keep order number + email, fix trusted proxy handling and strengthen identifiers. An emailed OTP/magic link would change the workflow and should be separately approved.
7. **Sanity/Studio:** recommended to keep Sanity disabled and the existing JSON/database catalogue active, while returning a controlled unavailable response for unconfigured `/studio`. Removing Sanity dependencies would be a separate decision.
8. **Public bank instructions:** confirm whether customers may continue receiving bank-transfer instructions through the current public configuration path, while private administrative settings remain protected.
9. **Testing and documents:** approve creation of the four required reports later and isolated automated security tests. Any real end-to-end order/proof test will require separate explicit approval.

**No changes have been made. I will wait for your approval before starting Phase 0 or any fix.**
