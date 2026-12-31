# DG CLOSET — Fresh Re-Audit Report

**Audit date: 30 December 2026 · Project: `D:\dg-closet-dresses`**

**Short answer:** Kaafi kaam complete hai aur core storefront/admin functional hai, lekin website abhi production launch ke liye fully ready nahi hai. Sabse bara baqi kaam: **dedicated Collections workflow, product colour confirmations, homepage card requirements, atomic order/inventory handling, security and dependency fixes, production URL/domain/email setup, authenticated end-to-end testing, aur cleanup approval.**

No application source, database records, settings, accounts, prices, stock, products, collections, policies or customer data were changed. Build caches were refreshed by the requested checks. The C: backup was untouched.

## A. Completed and verified

| Task | Previous Status | Current Verified Status | Evidence | Remaining Work |
|---|---|---|---|---|
| Original requirements located and reviewed | Requested | **PASS** | `dg_closet_prompt.md` exists and was read completely, including all 516 lines. | None |
| Complete storefront pages and navigation | Reported complete | **PASS — implemented and browser-smoked** | Home, Collections, Shop, Products, Cart, Checkout, Tracking, About, Contact, FAQ, Wishlist, all four policies and confirmation/404 pages exist. Automated browser completed 25 route checks. | Physical-device and complete customer-flow testing |
| Official business contact configuration | Confirmed by you | **PASS** | Live database and rendered pages show `dgclosetofficial@gmail.com`, no business phone, Instagram DM/FAQ contact, no fixed hours and no walk-in location. | Incorrect About image alt text is listed separately |
| Instagram links and approved policies | Confirmed/approved | **PASS** | Approved Instagram links are configured and rendered. Shipping, Returns, Privacy and Terms pages all return 200. Policies were not changed. | None |
| Delivery charges | Reported complete | **PASS** | Live configuration: Karachi Rs. 500, outside Karachi Rs. 700. Browser checkout calculated the correct totals for Karachi and Lahore. Server-side pricing tests pass. | FAQ hard-codes the correct values instead of reading configuration |
| Online payment only; no COD | Reported complete | **PASS** | Checkout and product pages state online payment only. No COD option exists. Server validation rejects COD in tests. | Full real order/proof workflow still needs controlled testing |
| Existing bank/payment details | Preserve and verify | **PASS — values withheld** | All bank fields are configured in the live database and bank-transfer instructions render at checkout. Sensitive values are omitted from this report. | Confirm whether the unauthenticated `/api/store-config` response should continue returning bank instructions directly |
| About image corners and developer footer credit | Requested | **PASS** | Both About images have 20px rounded corners in the rendered browser. Developer credit links exactly to `https://ayesha-dev-portfolio.vercel.app/`. | Founder content and incorrect `DG Closet studio` alt text remain |
| Hero video carousel core behaviour | Requested | **PASS — automated browser verified** | `hero1.mp4 → hero2.mp4 → hero3.mp4` play in order, autoplay advances, loop returns to slide 1, both CTAs remain on every slide, and reduced-motion starts paused. | Burned-in Reels overlays need a media-cleanup decision |
| JHILK, Qurbat E QALB and LAMELIA colours | Requested | **PASS** | Live database contains exactly the approved colour sets. Product pages render them. Qurbat/JHILK selection worked in an isolated browser cart; LAMELIA options render correctly. | Admin-editor and full checkout compatibility still need authenticated/end-to-end testing |
| Database connectivity and catalogue consistency | Reported complete | **PASS** | Live Supabase connection succeeded in read-only mode. There are 28 products and 25 collections; no duplicate slugs/names, orphan products, empty required fields or missing referenced media were found. All 28 products are published and currently have stock 10. | Atomic writes and real inventory handling remain incomplete |
| Admin accounts and baseline authorisation | Reported complete | **PASS — baseline verified** | Exactly three active accounts exist: Fabiha Amir/Owner, Nashra/Manager and Ayesha/Developer. No duplicates. Admin pages and APIs have server-side guards; sampled unauthenticated APIs returned 401. Session cookies, hashed tokens, expiry, logout and revocation code are present. | Authenticated role testing and security hardening remain |
| Sanity remains optional and disabled | Requested | **PASS** | No Sanity environment variables are configured. The build and live storefront use the JSON/database catalogue. | Migration remains unapproved; dormant dependency advisories remain |
| Current automated quality checks | Reported complete | **PASS — current results reproduced** | 79/79 tests passed; lint passed; typecheck passed; production build passed. Fresh client-bundle scan found no configured secret names, secret values or credential patterns. | Coverage, accessibility, security and dependency gaps remain |

## B. Implemented but not fully tested

| Task | Previous Status | Current Verified Status | Evidence | Remaining Work |
|---|---|---|---|---|
| Checkout, order creation, proof upload and tracking | Reported complete | **Implemented; end-to-end NOT VERIFIED** | Server validation, server pricing, private proof storage, idempotency and private lookup have passing unit tests. Checkout UI and delivery calculations worked without submitting an order. | Controlled test order with an approved test proof, admin review and customer tracking |
| Authenticated admin modules | Reported complete | **Implemented; authenticated runtime NOT VERIFIED** | Overview, orders, payment verification, products, media, team, settings, audit and session modules exist and build. No admin activation/login was performed during this audit. | Owner, manager, developer and team permission walkthrough using existing accounts |
| Notifications, push and transactional email | Reported complete | **Implemented; delivery NOT VERIFIED** | Dashboard notification, unread counts and email logs exist. Four email records are `dev_logged`; none were sent. No push subscriptions exist and all three users currently have push disabled. | Controlled notification/push tests and live email testing only after domain verification |
| Search, filters, sorting, wishlist, gallery and cart persistence | Reported complete | **Implemented; partially browser-tested** | Catalogue, product galleries, colour/size selection, cart persistence and totals rendered correctly. Cart logic has 17 passing tests. | Full wishlist/search/filter/sorting journeys and physical-device testing |
| Responsive admin and Add Product form | Reported complete | **Code present; authenticated mobile testing NOT VERIFIED** | Responsive form and admin layouts exist and compile. | Test on real admin mobile sessions after collection/form fixes |

## C. Partially completed

| Task | Previous Status | Current Verified Status | Evidence | Remaining Work |
|---|---|---|---|---|
| Homepage collection cards and “Featured Products” requirement | Requested | **PARTIAL / wording needs clarification** | New Arrivals, Festive and Winter product cards show product names inside and actual prices in the top-left corner, with wishlist/add icons and no video-play overlay. However, literal collection names are not inside those cards. “Featured Collections” cards show names and wishlist/add icons but no prices. No section labelled “Featured Products” exists. | Confirm intended card set and implement the missing prices/section/label behaviour |
| Remaining product colour corrections | Requested | **PARTIAL** | Every remaining product has one colour option, but Carnation/Tulip/Xenia still use `Multi`. MAHTAB, DAIZY and Zardkaari need naming decisions based on their images. | Approve exact colour labels, update database and reverify all surfaces |
| Existing collection rename/delete management | Previously reported alongside products | **PARTIAL** | Rename/delete works in code and persistence exists. Deletion protects collections containing products. However, duplicate-name prevention is incomplete and non-Latin names can produce an empty slug. | Strengthen validation and complete the separate creation workflow |
| Add Product form | Requested | **PARTIAL** | Name, auto-slug, collection, price, stock, description, media, sizes, colours, published/featured and notifications are present. Existing-product slug changes are silently discarded, the inline new-collection field remains, and “Featured (homepage New Arrivals)” does not actually control the hard-coded homepage list. | Fix slug persistence, collection flow and featured behaviour; then perform authenticated testing |
| Original catalogue and inventory requirements | Reported complete | **PARTIAL** | Stock is checked at checkout but never reserved/decremented. All products currently show stock 10. There are no inventory movements or per-variant stock. Sale price and separate SKU/internal code are absent. Care/fabric are stored but not displayed to customers. | Implement inventory integrity and decide whether sale price/SKU/care/fabric display are launch requirements |
| Transactional database integrity | Reported complete | **PARTIAL** | The live application uses only `store_documents`. Order and catalogue writes use unlocked read-all/write-all operations. The relational migration is reference-only. Order-number/idempotency uniqueness is not protected by database constraints. | Use atomic transactions/row locks, protect uniqueness and stock updates |
| Email system | Reported complete | **PARTIAL / correctly disabled** | Resend integration, all required templates, reply-to and event dedupe exist. Sending is off. Dedupe can race under concurrency and disappear after the 1,000-entry log cap; there is no automatic retry queue. | Harden dedupe/retries; live delivery remains domain-dependent |
| SEO | Reported complete | **PARTIAL** | Sitemap, robots and Product JSON-LD exist. However, production `NEXT_PUBLIC_SITE_URL` is missing, so canonical/sitemap/OG URLs currently resolve to localhost. Several pages lack canonicals and `metadataBase` is absent. | Fix production URL handling, metadata and JSON-LD escaping |
| Accessibility and performance | Reported fixed | **PARTIAL** | Good labels, focus states and reduced-motion support exist. Contrast, marquee controls, small hero-dot targets, admin drawer/dropdown accessibility and heavy unthrottled videos remain. | Fix listed gaps and perform manual keyboard/screen-reader/device testing |
| Security hardening | Reported fixed | **PARTIAL** | Server guards, CSRF checks, private proof access and upload validation are present. Authentication, RBAC, payment-state, email-injection and dependency gaps remain. | Prioritised security remediation is listed below |
| New-order notification reliability | Reported complete | **PARTIAL** | Dashboard/email/push code exists, but processing is inline rather than queued. Push subscriptions are not correctly tied to user/device revocation and push preferences are ignored. | Make delivery reliable and respect user/device preferences |
| Cleanup | Requested | **AUDIT COMPLETE; cleanup not performed** | Unused media, a component, scripts, test artefacts and unused environment declarations were identified. Nothing was deleted. | Approve the cleanup list |

## D. Not implemented

| Task | Previous Status | Current Verified Status | Evidence | Remaining Work |
|---|---|---|---|---|
| Dedicated Admin Collections creation workflow | Requested | **NOT IMPLEMENTED** | No Collections nav item, `/admin/collections` page or `POST /api/admin/collections` route exists. There is no independent Add New Collection flow or editable collection slug on creation. | Implement the complete workflow and remove “…or new collection name” afterwards |
| Stock reservation/decrement and inventory movement ledger | Original prompt requirement | **NOT IMPLEMENTED** | `createOrder()` validates stock but does not mutate it; no inventory movement records exist. | Implement with atomic order creation |
| Per-variant inventory | Original prompt/variant requirement | **NOT IMPLEMENTED** | Stock is one scalar per product, not per size/colour. | Implement or explicitly approve product-level-only stock |
| Sale price and separate SKU/internal code | Original catalogue requirement | **NOT IMPLEMENTED** | The product model has neither field; JSON-LD merely reuses the slug as SKU. | Add if required for launch |
| Admin-controlled homepage sections and literal Featured Products section | Original prompt/current checklist | **NOT IMPLEMENTED** | Homepage membership is hard-coded in four slug arrays. No “Featured Products” section or dedicated brand-story/editorial block exists. | Clarify and implement |
| Dedicated email/shipping settings modules and automatic email retry queue | Original prompt requirement | **NOT IMPLEMENTED as dedicated/reliable modules** | Per-user notification toggles and manual per-order courier entry exist, but no dedicated modules or retry queue. | Implement or approve the current simpler design |
| Root loading/global-error files and Content-Security-Policy | Technical completeness | **NOT IMPLEMENTED** | Route-specific loading/error pages exist, but no root loading/global-error and no CSP header. | Add as hardening work |
| Roman Urdu–English tutorial saved in the project | Requested | **NOT FOUND in project; tutorial supplied below** | Existing documentation is English-only. | Approve saving the tutorial after the Collections workflow is implemented |

## E. Waiting for your information or approval

| Task | Previous Status | Current Verified Status | Evidence | Remaining Work |
|---|---|---|---|---|
| Exact colour labels for remaining products | Your instruction requires clarification where needed | **WAITING FOR YOU** | Images show clear issues, but some supplied names conflict with visible dress colours. | Answer the colour questions below |
| Homepage card interpretation | Requested | **WAITING FOR YOU** | Current implementation has both product cards and a separate Featured Collections section. | Confirm which cards must contain collection names and prices |
| About/Founder content and studio alt text | Requested | **WAITING FOR CONTENT/APPROVAL** | Visible founder/history placeholder remains. The second image is a tag/fabric flat-lay but its alt text says “DG Closet studio”. | Supply founder content if wanted and approve the alt-text correction |
| Men’s Collection “coming soon” page | Not specified in original brief | **WAITING FOR YOU** | `/collections/mens` is linked in navigation/footer and included in the sitemap. | Confirm whether to keep or remove it |
| Admin permission scope | Existing accounts already created | **WAITING FOR CONFIRMATION** | Manager currently has `products.manage` and `payment.verify` by default. Developer can also verify payments, manage products and view settings/audit. | Confirm these permissions or approve changes; no credentials need changing |
| Cleanup approval | Requested | **WAITING FOR APPROVAL** | Exact unused files/scripts/test artefacts are listed below. | Approve each deletion/archive category |
| Sanity/dependency strategy | Sanity optional | **WAITING FOR APPROVAL** | Sanity is dormant, but its dependency chain contributes significantly to the audit findings. | Decide whether to keep and upgrade it or remove/gate the dormant integration |
| Hero media cleanup | Requested | **WAITING FOR APPROVAL** | Actual playback contains visible Reels handle/timestamp overlays; superseded hero files also remain on disk. | Approve clean video exports and/or old-file deletion |
| Bank-detail API exposure | Security decision | **WAITING FOR YOU** | Bank instructions correctly render at checkout, but the public config API also returns them directly. | Confirm whether this exposure is intended |
| Saving the tutorial and stopping the temporary audit server | Audit housekeeping | **WAITING FOR APPROVAL** | The tutorial is provided in this report. A temporary production audit server remains running on port 3000 because you instructed me not to kill processes without approval. | Approve any documentation change and server shutdown |
| Phase 4/domain/deployment | Explicitly postponed | **NOT STARTED** | No domain was purchased, deployment started or production email enabled. | Explicit approval required |

### Product-colour decisions required

1. **Carnation, Tulip and Xenia:** `Multi` is a generic placeholder, but each image shows one printed outfit. I propose:
   - Carnation: **Cream Floral Print**
   - Tulip: **White Floral Print**
   - Xenia: **Ivory Floral Print**  
   Please approve these labels or provide your preferred exact wording.

2. **MAHTAB:** The dress body appears pale blush pink/white, while the dupatta is sky baby blue. Should the selectable colour remain **Sky Baby Blue** as the supplied ensemble name, or should it describe the dress as **Light Pink**?

3. **DAIZY:** The image appears pale sage/mint grey-green rather than neutral grey. Please choose **Grey**, **Silver Grey**, or **Pale Sage Green**. I am not guessing.

4. **Zardkaari:** The supplied value is **Vibrant Yellow**, while the image appears mustard yellow. Keep the supplied wording or change it to **Mustard Yellow**?

5. **Compound colour wording:** I treated “exactly one colour per product” as **one selectable colour option**. Therefore Raqs=`Black & Beige`, Gul=`Black with Red Floral Print`, and HEER=`Ivory Gold` remain one accurate option each. If you meant one plain colour word, these three need your decision. MEHR currently says `Blue`; the image looks navy, so confirm whether to keep `Blue` or refine it to `Navy Blue`.

The other remaining products have one colour option and were broadly consistent with their supplied descriptions and inspected images.

## F. Phase 4 deployment tasks — not started

| Task | Previous Status | Current Verified Status | Evidence | Remaining Work |
|---|---|---|---|---|
| Domain and hosting | Explicitly postponed | **NOT STARTED** | No domain or deployment was created. | Approve domain purchase, choose hosting and configure DNS |
| Production environment and HTTPS | Required for launch | **NOT CONFIGURED** | `NEXT_PUBLIC_SITE_URL` is absent; secure cookies/HSTS only operate properly with production HTTPS. | Set the real production URL and verify HTTPS, cookies and headers |
| Resend production sending | Domain-dependent | **NOT ENABLED** | API key is present, but sender/domain settings are absent and effective email mode is off. | Verify sending domain, DKIM/SPF/DMARC, set `EMAIL_FROM`, then enable and test only with approval |
| Durable payment-proof storage | Required for reliable hosting | **NOT PRODUCTION-READY** | Product uploads use Supabase Storage, but payment proofs remain on local disk. | Approve private Supabase storage or persistent hosting storage and migration/recovery procedure |
| Database security and recovery | Required for launch | **PARTIAL** | Live database works, but application writes are non-atomic and RLS is disabled. | Fix transactional integrity, review grants/RLS, configure backups and document recovery |
| Dependency/security remediation | Required before safe launch | **NOT COMPLETE** | Production dependency audit reports 30 advisories. | Apply compatible fixes/removals without blindly running forced upgrades |
| Production QA | Required | **NOT PERFORMED** | Current testing is local and automated. | Production smoke tests, real mobile/tablet checks, keyboard/accessibility review, CWV/performance measurement |
| Final controlled transaction and handover | Required | **NOT PERFORMED** | No order was submitted and no live email was sent during this audit. | Approved end-to-end order/payment/tracking test, verify sitemap/robots/canonicals, backup/rollback plan and final sign-off |

---

# Homepage requirements — separate verdicts

| Requirement | Verdict | Evidence |
|---|---|---|
| Three specified videos in the correct order | **PASS** | Actual browser playback: hero1, hero2, hero3 |
| Looping carousel | **PASS** | Automatic wrap from slide 3 to slide 1 verified |
| Old hero image removed from the rendered homepage | **PASS** | No old hero image is rendered; unused duplicate files still await deletion approval |
| Accompanying text matches actual video content | **PASS — sampled playback** | Pastel/friends, ivory embroidery and floral/lace footage broadly match their captions |
| Existing hero buttons preserved on all slides | **PASS for current behaviour; historical identity NOT VERIFIED** | “Shop the collection” and “Our story” appear on all three slides. No Git history exists to prove the exact previous wording. |
| Autoplay | **PASS** | Active videos played without user interaction in headless Chrome |
| Transitions | **PASS** | Slide transitions and active-heading changes worked |
| Mobile behaviour | **PASS in automated 390px viewport; real device NOT VERIFIED** | No horizontal overflow; video/text layout rendered correctly |
| Reduced-motion support | **PASS** | Videos and carousel started paused with reduced-motion emulation |
| Winter/New Arrivals/Festive product names inside cards | **PASS** | Rendered product names appear inside the cards |
| Literal collection names inside those cards | **FAIL if interpreted literally** | Those names are section headings, not inside each product card |
| Actual prices on Winter/New Arrivals/Festive product cards | **PASS** | Real database prices render in the top-left corner |
| Actual prices on Featured Collections cards | **FAIL** | Featured Collections currently show no price |
| No unnecessary video-play icons beside collection videos | **PASS** | Product/collection card videos have no play-triangle overlay |
| Wishlist/Add to Cart icons on “Featured Products” | **FAIL as a named section; equivalent functionality PASS** | No “Featured Products” section exists. Featured Collections uses the same wishlist/quick-add components as other cards. |
| Happy Customers subtle oval images | **PASS** | Oval containers and visible lazy-loaded images verified; existing responsive layout remains |
| About image corners rounded | **PASS** | Both About images computed to 20px border radius |

---

# Requested audit results

## 1. Automated tests

- **7 test files passed.**
- **79 tests passed, 79 total.**
- Coverage: delivery, permissions, cart logic, checkout validation, order creation/idempotency/proof security, private order lookup and admin-session authorisation.
- Older “30/57/54-point smoke test” claims in `ARCHITECTURE.md` were not independently verifiable from the current repository.
- Important untested areas include authenticated admin mutations, activation/lockout, CSRF, notifications/push, email sending, collection CRUD, UI components and complete browser journeys.

## 2. Lint

**PASS:** `npm run lint` completed with no reported errors or warnings.

## 3. Typecheck

**PASS:** `npx tsc --noEmit --incremental false` completed with no errors. The first attempt collided with the production build regenerating `.next/types`; rerunning after the build completed successfully.

## 4. Build

**PASS:** `npm run build` completed successfully using **Next.js 15.5.29**, generating the application routes and 28 static pages. Sanity Studio remains a very large route at approximately 1.75 MB for that route’s output.

## 5. Database verification

- Live Supabase/PostgreSQL connection: **successful**.
- Public application table: `store_documents`.
- Catalogue: **28 products, 28 published, 12 featured, 25 collections**.
- No duplicate product/collection slugs, duplicate collection names, orphan products, empty required colour/size fields or missing referenced media.
- Delivery and official contact configuration: **correct**.
- Bank configuration: **present and complete**, values withheld.
- Existing order: one payment-pending order with an existing private proof file; identifying data withheld.
- Email logs: four `dev_logged`, zero sent, zero failed.
- Notifications: one existing notification, currently read.
- Admin accounts: three active, no duplicates. One active session exists, currently valid.
- Database hardening: RLS disabled and zero policies, but current `anon` and `authenticated` SELECT/INSERT table privileges are false. A public anon-key breach was **not demonstrated**; RLS/grants should still be reviewed as defence-in-depth.
- Product-media storage: Supabase bucket exists and is reachable. It is public, which is consistent with public product images, but bucket-level MIME and file-size restrictions are absent. Application-level upload checks exist. Payment proofs remain local/private.

## 6. Manual/browser testing result

**No manual or physical-device testing was performed.**

**Automated headless-Chrome browser testing performed:**

- 25 desktop route checks, including sitemap, robots and a real 404.
- 10 mobile-layout checks at 390×844, with no horizontal overflow or broken loaded images.
- Hero autoplay, slide order, loop, CTAs, mobile layout and reduced-motion behaviour.
- Mobile menu open/close/Escape behaviour.
- Qurbat and JHILK size/colour selection and browser-local cart persistence.
- Cart rendering and Karachi/Lahore delivery calculations at checkout.
- Contact copy, policy pages, About corners and developer footer link.
- Unauthenticated admin API protection.

No order was submitted, no email was sent, no admin account was activated, and no real phone/tablet or assistive technology was used. `/studio` returned a Sanity error screen while Sanity was unconfigured.

## 7. Security gaps

**High priority**

1. **Non-atomic order and catalogue writes:** concurrent orders/updates can overwrite each other; idempotency and order-number uniqueness lack database-level protection.  
   Evidence: `src/lib/orders.ts:123-140,202-277,306-318`, `src/lib/server/db.ts`.

2. **Inventory overselling:** stock is never reserved or decremented when orders are created.  
   Evidence: `src/lib/orders.ts:182-275`.

3. **Production dependency advisories:** `npm audit --omit=dev` reports **30 vulnerabilities: 12 high and 18 moderate**, including the Next/PostCSS chain and dormant Sanity dependencies. Reachability was not fully assessed, but they require a compatible upgrade/removal plan. No `npm audit fix --force` was run.

4. **Admin activation/RBAC hardening:** disabling the activation key can be reversed by the bootstrap environment variable; activation trusts a spoofable leftmost `X-Forwarded-For` value; a delegated `team.manage` user could potentially alter their own role/permissions.  
   Evidence: `src/app/api/admin/activate/route.ts:34-80`, `src/app/api/admin/team/[id]/route.ts:43-78`.

**Medium priority**

5. **Email HTML injection:** customer names, notes and courier/tracking values are interpolated into HTML templates without escaping.  
   Evidence: `src/lib/server/email-templates.ts:21-45,66-149`.

6. **Payment decision state discipline:** verify/reject actions do not consistently enforce proof presence or the allowed order-status transition table.  
   Evidence: `src/app/api/admin/orders/[orderNumber]/route.ts:83-108`.

7. **Audit/re-authentication gaps:** team deletion lacks the same key re-confirmation as edits; product create/update and payment-proof viewing lack corresponding audit entries.

8. **Push lifecycle:** subscriptions are not correctly associated with revoked devices, and per-user push preferences are ignored.

9. **Missing CSP and exposed optional Studio route:** `/studio` is publicly reachable and currently shows an error screen.

10. **Additional correctness issues:** JSON-LD script escaping, partial product PATCH field loss, possible zero-price orders, unsafe courier tracking URL schemes, email dedupe races/log truncation and notification failures incorrectly reporting a saved order as failed.

**Hardening/not-confirmed exposure:** RLS is disabled without policies, although current anonymous/authenticated table privileges are false; the product-media bucket has no bucket-level limits; public store configuration includes bank-transfer instructions.

## 8. Accessibility gaps

- Contrast: `mauve-deep` on `rose` is **4.389:1** and `taupe` on `rose` is **4.478:1**, below 4.5:1 for normal text. Other inspected ivory combinations pass.
- Happy Customers has an indefinitely moving marquee but no independent pause/stop control.
- Hero dots have very small click/tap targets.
- Admin notification dropdown lacks complete expanded-state/Escape/focus handling; admin mobile drawer lacks a focus trap.
- Some collection/wishlist/product card headings skip from H1 to H3.
- Checkout fields display required asterisks but some inputs do not expose the HTML `required` attribute.
- Full keyboard, screen-reader, colour-contrast, real mobile and assistive-technology testing remains **NOT VERIFIED**.

## 9. Exact files requiring changes

**Collections and product administration**

- `src/components/admin/AdminShell.tsx`
- `src/components/admin/CollectionManager.tsx`
- `src/components/admin/ProductForm.tsx`
- `src/app/admin/products/page.tsx`
- New: `src/app/admin/collections/page.tsx`
- New: `src/app/api/admin/collections/route.ts`
- `src/app/api/admin/collections/[slug]/route.ts`
- `src/app/api/admin/products/route.ts`
- `src/app/api/admin/products/[slug]/route.ts`
- `src/lib/catalog/types.ts`
- `src/lib/catalog/validate.ts`
- `src/lib/catalog/json-store.ts`
- `src/lib/catalog/sanity-store.ts`, if optional Sanity support is retained

**Homepage and approved business content**

- `src/components/home/FeaturedCollections.tsx`
- `src/components/home/NewArrivals.tsx`
- `src/components/home/FestiveCollection.tsx`
- `src/components/home/WinterCollection.tsx`
- `src/components/ProductCard.tsx`
- `src/components/home/Hero.tsx` and `HeroCarousel.tsx`, if media/timing changes are approved
- `src/components/home/HappyCustomers.tsx`
- `src/app/about/page.tsx`
- `src/app/faq/page.tsx`
- `src/app/policies/[slug]/page.tsx` only if you approve making delivery rates runtime-driven; approved policy wording itself must not change
- `public/video/hero1.mp4`, `hero2.mp4`, `hero3.mp4` and their posters, if clean re-exports are approved
- `public/hero.jpg`, `public/hero/01-hero.jpg`, `public/video/hero.mp4`, if deletion is approved

**Product colours and catalogue integrity**

- `data/products.ts`
- Approved live database product records, changed only after your answers
- `src/lib/orders.ts`
- `src/lib/server/db.ts`
- `src/lib/server/store.ts`
- `src/lib/catalog/types.ts` and relevant product/admin UI for SKU/sale price if approved

**Security, email and notifications**

- `src/app/api/admin/activate/route.ts`
- `src/app/api/admin/team/[id]/route.ts`
- `src/app/api/admin/orders/[orderNumber]/route.ts`
- `src/app/api/admin/orders/[orderNumber]/proof/route.ts`
- `src/app/api/orders/route.ts`
- `src/lib/server/email.ts`
- `src/lib/server/email-templates.ts`
- `src/lib/server/order-events.ts`
- `src/lib/server/push.ts`
- `src/app/api/admin/push/route.ts`
- `src/app/studio/[[...studio]]/page.tsx`

**SEO, accessibility and technical quality**

- `src/app/layout.tsx`
- `src/app/sitemap.ts`
- `src/lib/seo.ts`
- `src/app/products/[slug]/page.tsx`
- `src/components/HeroCarousel.tsx`
- `src/components/shop/ShopClient.tsx`
- `src/components/Navbar.tsx`
- `src/components/admin/AdminShell.tsx`
- `src/app/globals.css`
- `src/components/ProductCard.tsx` and `MotionVideo.tsx`
- `src/components/Placeholder.tsx`, if removal is approved
- `next.config.ts`
- `package.json` and `package-lock.json`, after a compatible dependency plan

**Documentation, configuration and tests**

- `.env.local` and `.env.example` only with approval; no secrets in documentation
- `README.md`
- New beginner tutorial document, if saving is approved
- `tests/` additions for collections, admin mutations, authentication lifecycle, order transitions, email/push, CSRF, metadata and UI smoke tests

## 10. Prioritised genuinely remaining tasks

**P0 — must resolve before calling the store production-ready**

1. Implement the separate Collections workflow and correct Add Product behaviour.
2. Obtain your colour/homepage/About decisions and apply only approved corrections.
3. Fix atomic order creation, idempotency uniqueness and the inventory/stock policy.
4. Remediate authentication/RBAC, payment-transition, email-injection and dependency-audit findings.
5. Fix production SEO URLs/canonicals and set the eventual production environment correctly. Keep email disabled until domain verification.

**P1 — required confidence and usability work**

6. Test authenticated admin roles and complete order/proof/tracking/notification workflows without contaminating customer data.
7. Perform real mobile/tablet, keyboard, screen-reader and performance/CWV testing; fix accessibility gaps.
8. Harden email/push delivery, proof persistence, audit coverage and notification failure handling.

**P2 — approved cleanup and launch**

9. Delete/archive unused assets, scripts and test artefacts only after approval; update documentation and save the tutorial.
10. Start Phase 4 domain/deployment work only after your explicit approval.

---

# Resend audit

- `RESEND_API_KEY` is present; its value is not disclosed.
- `EMAIL_FROM` is absent and has not been invented.
- `EMAIL_ENABLED` is absent from `.env.local`, so the effective mode is false. It was not changed.
- **Seven events exist:** order received, payment verified, payment rejected, order confirmed, order dispatched, order delivered and admin new order.
- Dedupe keys exist per order/event/recipient; reply-to uses `dgclosetofficial@gmail.com`.
- Current database logs contain four `dev_logged` entries and no sent emails.

**Must wait for domain purchase and verification:** sending-domain DNS setup, SPF, DKIM and recommended DMARC; verified sender identity; real `EMAIL_FROM`; `NEXT_PUBLIC_SITE_URL=https://…`; production HTTPS; controlled delivery tests; and only then `EMAIL_ENABLED=true`.

# Environment and Sanity audit

| Status | Variables | Result |
|---|---|---|
| Set in `.env.local` | `DATABASE_URL`, `ADMIN_ACTIVATION_KEY`, `RESEND_API_KEY`, `SUPABASE_STORAGE_URL`, `SUPABASE_STORAGE_BUCKET`, `SUPABASE_SERVICE_ROLE_KEY` | Presence verified; values withheld |
| Missing and required for production | `NEXT_PUBLIC_SITE_URL` | Currently falls back to `http://localhost:3000`, affecting sitemap, canonicals and links |
| Missing and optional/domain-dependent | `EMAIL_FROM`, `EMAIL_ENABLED` | Email is effectively disabled; no sender invented |
| Missing and optional | All `SANITY_*` variables | JSON/database catalogue is active |
| Declared but unused in source | `ACTIVATION_KEY_PEPPER`, `ADMIN_NOTIFY_EMAILS`, `PAYMENT_PROOF_STORAGE_BUCKET`, `COURIER_NAME_DEFAULT` | Documented as reserved/unread; not removed |

Push keys are designed to auto-generate on first use; no push document/subscriptions currently exist. Database and storage connectivity were verified.

# Cleanup report — nothing deleted

| Category | Findings |
|---|---|
| Dependencies | No clearly unused runtime dependency was proven. Sanity packages are dormant but support the optional integration. Security advisories require a separate upgrade/removal decision. |
| Old/unused media | `public/hero.jpg` and `public/hero/01-hero.jpg` are identical and unreferenced; `public/video/hero.mp4` is superseded/unreferenced; default `file.svg`, `globe.svg`, `next.svg`, `vercel.svg` and `window.svg` are unreferenced. |
| Unused/redundant code | `src/components/Placeholder.tsx` has no imports; the policy placeholder branch is unreachable; the relational migration is reference-only; `updateJson()` is unused; `/shop` is a harmless redirect. |
| Test payment proofs/media | Seven tiny stub-like proof files plus one larger proof artefact; seven tiny media files. Contents were not opened. The existing pending order and its proof must not be deleted without specific approval. |
| Database test/dev records | One pending order, one notification and four dev email logs exist. They may include a real order; no identifying information was printed. |
| Temporary scripts | `apply-colours.mjs`, `apply-contact-email.mjs`, `apply-description-colours.mjs`, `apply-size-chart.mjs` are one-off mutation scripts. |
| Environment declarations | Four declared-but-unread variables listed above. |
| Build artefacts | `.next/` and `tsconfig.tsbuildinfo` are regenerable and already ignored. |

---

# Beginner-friendly tutorial — Roman Urdu-English

Yeh tutorial **abhi mojuda actual workflow** ke mutabiq hai. Dedicated Collections section abhi implement nahi hua, is liye filhal new collection product form ke andar se banti hai.

## 1. Admin login aur dashboard

1. Browser mein `/admin` kholein.
2. **Admin access key**, apna **full name**, aur admin ke liye authorised email enter karein.
3. **Activate Device** dabayein. Access key kisi ko send ya share na karein.
4. Aapko role ke mutabiq Overview, Orders, Products, Team & Access, Audit log aur Settings options milenge.

## 2. Collection banana aur manage karna — abhi ka tareeqa

1. **Admin → Products** kholein.
2. Upar **Collections** list mein existing collections nazar aayengi.
3. **Rename** se collection ka label badal sakte hain; URL slug abhi same rehta hai.
4. **Delete** sirf empty collection par kaam karta hai. Agar products assigned hain to pehle un products ko doosri collection mein move karein.
5. New collection banane ke liye **Add product** kholein.
6. **Collection** dropdown mein existing collection select karein, ya **…or new collection name** mein naya naam likhein. Dono kaam ek saath na karein.
7. Product save hote hi nayi collection database mein create ho jayegi.
8. Collection slug auto generate hota hai, lekin abhi create karte waqt separately show/edit nahi hota. Yeh requested feature pending hai.

## 3. Add Product form — har field

- **Name:** Product ka actual naam sirf ek dafa enter karein.
- **Slug (URL):** Name se automatically banta hai. Naya product create karne se pehle edit kar sakte hain. Current bug ki wajah se existing product ka slug change abhi save nahi hota; fix hone tak existing slug na badlein.
- **Collection:** Existing collection select karein, ya current workaround ke mutabiq new collection name enter karein.
- **Price (PKR):** Actual price enter karein. Empty ka matlab “price to be announced” hai, lekin zero-price issue fix hone tak price empty na chhorein.
- **Stock:** Actual available quantity enter karein. Abhi stock manually manage hota hai; size/colour ke hisaab se alag stock nahi hai.
- **Description:** Dress ka fabric, outfit details, style aur useful information likhein.
- **Featured:** Abhi homepage New Arrivals products ki list hard-coded hai, is liye yeh checkbox homepage placement guarantee nahi karta. Iska fix pending hai.
- **Published:** On hone par product shop mein visible hoga; off hone par draft rahega.
- **Sizes:** XS/S/M/L etc select karein. Custom size bhi add kar sakte hain. Kam azkam ek size zaroori hai.
- **Colours:** Actual available colours add karein. Single-colour dress ke liye ek accurate option; JHILK, Qurbat E QALB aur LAMELIA ke liye aapke approved options use karein.
- **Media → Upload images:** JPG, PNG ya WEBP upload karein, maximum 6 MB per image.
- **Add image URL:** Existing image path bhi add kar sakte hain.
- **↑ / ↓:** Images ki gallery order change hoti hai.
- **Cover:** Kisi non-video image ko thumbnail banane ke liye use karein.
- **Remove image:** Galat image hata dein.
- **Product video:** Optional MP4/WEBM upload karein, maximum 80 MB.
- **Fabric / Care:** Optional details save hoti hain, lekin abhi product page par customers ko display nahi hotin; yeh gap pending hai.
- **Size chart image URL:** Jaise `/size-chart.png` enter karein to product gallery mein size chart show hoga.
- **Create product:** Save dabayein. Success toast aaye to Products list mein product check karein. Error aaye to message parhein aur fields correct karke dobara save karein.
- Baad mein **Edit** se details update aur **Delete** se galat product remove kar sakte hain.

## 4. Requested separate Collections workflow — implement hone ke baad

1. **Admin → Collections** kholein.
2. **Add New Collection** dabayein.
3. Collection name likhein.
4. Automatically generated slug check karein aur zaroorat ho to edit karein.
5. Optional cover/description enter karein aur save karein. Duplicate name/slug par error aana chahiye.
6. Collection list se Edit karein; Delete sirf empty collection par allow hona chahiye.
7. **Admin → Products → Add Product** mein Collection dropdown se newly created collection immediately select karein.
8. Purana **…or new collection name** field remove hoga.
9. Baqi product steps upar diye gaye tareeqe se same rahenge.

Yeh separate workflow **abhi code mein implement nahi hai**. Iske complete hone par tutorial ko final workflow ke mutabiq update karke project documentation mein save karne ki approval chahiye hogi.

**Audit complete. Ab aapke decisions aur approval ka wait rahega; koi implementation, deletion, domain purchase ya deployment start nahi hua.**
