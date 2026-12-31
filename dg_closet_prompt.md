# DG Closet --- Complete E-commerce Website Build Prompt

You are a senior full-stack engineer, UI/UX designer, and software
architect. Build a real, production-ready e-commerce website for **DG
Closet**, a feminine premium clothing brand.

The project will be developed locally in **VS Code using OpenCode**.
Work in small, testable phases. Do not generate a superficial frontend
demo: every implemented feature must work end-to-end or be clearly
marked as awaiting real credentials/configuration.

------------------------------------------------------------------------

## 1. Core goals

Build a polished, modern, responsive clothing store with:

-   A premium, feminine, classy visual identity.
-   Product catalogue and product detail pages.
-   Cart and checkout.
-   **Online payment only --- no Cash on Delivery.**
-   Payment instructions and payment-proof screenshot upload at
    checkout.
-   Customer order confirmation and order tracking.
-   Transactional email notifications.
-   A secure admin dashboard for the owner and manager.
-   Mobile-friendly product and order management.
-   Persistent admin access so authorized devices do not require
    repeated logins.
-   New-order notifications for both owner and manager.

Never invent business details, payment credentials, courier tracking,
customer reviews, stock, discounts, delivery promises, or order
statuses. Use clearly labelled configuration placeholders until the
client supplies real information.

## 2. Visual direction and brand identity

Create a refined, editorial fashion-store aesthetic. The design should
feel premium, feminine, calm, and timeless --- not loud, childish, or
overly decorative.

### Colour palette

Use tasteful, muted shades such as:

-   Warm ivory / off-white
-   Soft blush pink
-   Nude beige
-   Muted taupe
-   Warm chocolate brown
-   Soft charcoal / near-black

Avoid neon colours, saturated pink, harsh gradients, and bold colour
blocks. Use colours consistently through design tokens/CSS variables.

### Typography and UI

-   Pair an elegant editorial serif for selected headings with a clean,
    readable sans-serif for body text.
-   Use generous whitespace and balanced layouts.
-   Keep buttons, inputs, cards, and navigation visually consistent.
-   Use subtle borders, soft shadows, refined corner radii, and
    restrained motion.
-   Ensure excellent readability and accessibility.
-   Avoid excessive animations, clutter, generic templates, and
    AI-looking design patterns.

### Signature interactions and details

Include: - A stylish **floating/sticky navbar** with a refined
translucent or softly blurred background when appropriate. - Elegant
hover states and smooth page transitions. - A branded, stylish
**preloader** using the DG Closet identity. It should be quick,
lightweight, and never trap users on a loading screen. - Polished
skeleton loaders for product and dashboard data. - Tasteful toast
notifications and confirmation dialogs. - Smooth but restrained reveal
animations. - A mobile navigation menu that is easy to use. - Clear
empty, loading, success, and error states.

Respect `prefers-reduced-motion`. Do not sacrifice performance for
visual effects.

## 3. Existing public assets

Use the following asset structure. Do not rename assets or invent
image/video filenames. Check which files actually exist before
referencing them.

``` text
public/
  videos/
    hero.mp4
    dg1.mp4
    ...
  images/
    logo.png
    dg1.png
    dg2.png
    ...
```

Requirements: - Use `public/videos/hero.mp4` for the homepage hero when
the file exists. - Use product images/videos from `public/images/` and
`public/videos/` where appropriate. - Use `public/images/logo.png` for
the brand logo when present. - Add graceful fallbacks when an asset is
missing. - Optimise image delivery and use appropriate video settings,
poster/fallback imagery, and mobile-friendly behaviour. - Do not use
unrelated stock photos as if they were DG Closet products.

## 4. Customer-facing website

### Main pages

Create a complete storefront with:

1.  Home
2.  Shop / All Products
3.  Collections or categories
4.  Individual product detail page
5.  Cart
6.  Checkout
7.  Order confirmation
8.  Track My Order
9.  About the Brand
10. Contact
11. FAQ
12. Shipping, Returns, Privacy Policy, and Terms pages

Only publish policy text after the client provides or approves the
actual business policy. Until then, show clearly marked editable
placeholders in the CMS/admin configuration rather than inventing terms.

### Homepage

Include: - Hero video with a refined brand headline and clear shopping
CTA. - New arrivals / featured collection. - Best sellers only when real
sales data supports that label. - Product/category sections managed by
the admin. - Brand story section. - Editorial image/video sections. -
Instagram/social links only when real account URLs are supplied. - A
polished footer with real contact and policy links.

### Product catalogue

Each product should support: - Product name and slug - Description -
Price and optional sale price - Multiple images - Optional product
video - Available sizes - Available colours - SKU or internal product
code - Stock quantity / availability - Collection/category -
Featured/published status - Optional care and fabric details

Customers must be able to browse, filter, sort, and view products.
Product availability must reflect real inventory data.

### Product detail page

Show: - Product image gallery and video when available - Product title
and price - Description - Size selection - Colour selection - Quantity -
Stock/availability - Size guide when supplied - Add to cart and Buy Now
actions - Clear validation if a required size/colour is not selected

Do not allow customers to order unavailable variants or quantities
beyond available stock.

## 5. Cart and checkout

Checkout must be mobile-first, clear, and reliable.

Collect only the information needed to fulfil the order, such as: -
Customer full name - Email address - Phone number - Complete delivery
address - City/area - Product, size, colour, and quantity - Delivery
instructions (optional)

Show an order summary with item subtotals, delivery charges, and total.
Delivery charges must come from real client configuration; do not make
up a rate.

### Payment policy --- mandatory

**Cash on Delivery (COD) is NOT available. Online payment is the only
payment method.**

At checkout: - Clearly display "Online Payment Only". - Clearly state
that COD is unavailable. - Show the real payment methods and payment
instructions supplied by the client. - Support configurable bank
transfer / Easypaisa / JazzCash details if those are the methods the
client chooses. - Do not display fake bank names, account titles, IBANs,
phone numbers, or payment credentials. - Allow the customer to upload a
payment screenshot/receipt. - Validate file type and size, store the
file securely, and associate it with the correct order. - Show a clear
upload confirmation and allow replacement before submission. - Never
expose payment-proof files publicly.

### Payment verification and order creation

For manual payments: - A submitted screenshot is **not proof that
payment is verified**. - Create the order with a clear status such as
`payment_pending_verification`. - The owner/authorised manager reviews
the payment proof. - Only an authorised admin can mark payment as
verified or rejected. - Send the appropriate customer email after the
status changes. - Prevent duplicate orders caused by repeated clicks or
network retries using idempotency. - Do not mark an order as paid merely
because a screenshot was uploaded.

If the client later selects a supported payment gateway, implement it
using the provider's official server-side integration and verified
payment webhooks. Never trust a client-side success screen as proof of
payment. Keep manual and gateway payment flows clearly separated.

## 6. Customer accounts and order tracking

Customers should be able to receive and access their order information
without relying only on an email inbox.

Implement a secure order lookup / tracking experience. Choose a safe
verification method, such as an emailed one-time link or verification
code, so knowing an order number alone does not reveal private customer
information.

Each order should have: - A unique, human-readable order number
generated on the server. - Order date. - Customer's order summary. -
Items, sizes, colours, and quantities. - Amount and payment status. -
Fulfilment status. - Courier name, when supplied. - Tracking number and
official tracking URL, when supplied. - Status history / timeline.

The customer should be able to view the order number, order details,
payment state, and current fulfilment status through the secure tracking
page.

Never fabricate a courier, tracking number, delivery scan, or delivered
status. If no courier API is available, allow the admin to enter the
courier and tracking details manually and send those details to the
customer.

## 7. Transactional email system

Set up transactional email using a provider such as **Resend**, subject
to the client supplying and verifying a sending domain and API
credentials.

Use a consistent, elegant DG Closet email template. Emails should be
responsive and include the brand identity.

Send appropriate emails for: - Order received / order placed. - Payment
verified. - Payment rejected or further action required. - Order
confirmed. - Order dispatched, including courier and tracking link when
available. - Order delivered, only when the status is genuinely
confirmed. - Cancellation/refund updates, if those workflows are
enabled.

The order confirmation email must include: - Customer name - Real order
number - Order date - Items and selected variants - Order total -
Payment status - Secure order tracking link

Requirements: - Send emails from verified sender identities only. - Keep
API keys on the server, never in client-side code. - Log email delivery
attempts and handle failures/retries safely. - Avoid duplicate emails
when a webhook or status update is retried. - Do not claim an email was
sent if the provider reports a failure.

## 8. Owner and manager admin dashboard

Create a dedicated admin area, for example:

``` text
/admin
```

It must be a polished, branded, responsive dashboard that works
comfortably on mobile and desktop. It is not a public customer page.

### Shared access for owner and manager

The owner and manager must both be able to access the dashboard from
their own authorised devices.

**Important user requirement: once a device has been authorised, the
admin dashboard should remain accessible without repeatedly asking for
an email/password every time the website is reopened.**

Implement this safely: - One-time initial authentication/device
authorisation for each person/device. - Secure persistent sessions using
appropriate server-managed session cookies and refresh/rotation
strategy. - Session should survive ordinary browser closes and device
restarts, subject to the configured security policy. - Do not store raw
passwords, long-lived bearer tokens, or privileged credentials in
localStorage. - Provide a secure logout and revoke-device/session
feature. - Owner can revoke the manager's access and revoke lost/old
devices. - Use role-based access control, e.g. `owner` and `manager`. -
Keep an audit trail for important admin actions. - Protect every admin
page, server action, API route, and data operation on the server. Hiding
a frontend link is not security. - Ask for re-authentication for
especially sensitive actions where appropriate (e.g. changing
payment/bank details, changing owner credentials, or granting/revoking
admin access). - Never make the dashboard publicly accessible just to
avoid repeated login.

The goal is **persistent authorised access**, not an insecure login-free
admin URL.

### Suggested permissions

Owner: - Full dashboard access. - Add/edit/archive products. - Manage
collections, sizes, colours, pricing, and inventory. - View and manage
all orders. - Verify/reject payment proofs. - Update order status and
shipping details. - Manage payment instructions and business settings. -
Invite/remove manager and revoke devices. - View audit history.

Manager: - Access dashboard from their own authorised device. - View and
process orders according to permissions assigned by the owner. - Review
payment screenshots and update permitted order statuses. - Add
courier/tracking information if permitted. - Manage products only if the
owner grants that permission. - No ability to remove the owner or take
over owner-level security settings.

Make permissions configurable and enforce them server-side.

### Dashboard modules

Create: - Overview with real metrics only. - New / pending orders. -
Payment verification queue. - All orders with search and filters. -
Order detail view. - Product management. - Add/edit product form. -
Image/video upload. - Size and colour management. - Inventory
management. - Collections/categories. - Customer/order information with
appropriate privacy controls. - Payment settings. - Shipping/courier
settings. - Email notification settings. - Owner/manager access and
device management. - Audit log.

The owner must be able to manage products and orders from a mobile phone
without needing to edit code or open Sanity Studio for routine tasks.

## 9. New-order notifications for owner and manager

When a new order is successfully created, notify both the owner and
manager.

Preferred notification channels: - In-dashboard live notification /
badge. - Email notification to both configured admin addresses. -
Browser/mobile push notification where supported and explicitly enabled
by each device.

Requirements: - Ask for notification permission only when appropriate;
do not repeatedly prompt. - Support notification preferences per
admin/device. - Use a reliable event/queue or server-side notification
process. - Avoid duplicate alerts for the same order. - Include a secure
link to open the order in the admin dashboard. - Do not include
sensitive payment or customer data in lock-screen notification text. -
Show unread/new-order counts in the dashboard. - If push notifications
are unavailable or denied, email and in-dashboard notifications must
still work.

## 10. Recommended technical architecture

Use the existing project setup if one already exists. Otherwise, use a
maintainable, production-suitable stack such as:

-   **Next.js 15** with App Router and TypeScript.
-   **Tailwind CSS** for styling and design tokens.
-   **Sanity CMS** for product content, collections, descriptions, and
    editorial media where appropriate.
-   **PostgreSQL** for transactional data such as orders, order items,
    inventory transactions, payment records, admin users, sessions, and
    audit events.
-   **Supabase** may be used for managed PostgreSQL, authentication
    primitives, and private file storage if configured correctly.
-   **Resend** or another verified transactional email provider.
-   A suitable push-notification solution / Web Push for supported
    devices.
-   **Vercel** or another compatible production host.

Keep the architecture modular. Sanity should not be treated as the
transactional order database. Store orders, payment verification,
inventory changes, admin sessions, and audit logs in the transactional
database.

### Suggested data entities

Design appropriate schemas/migrations for: - Admin users and roles -
Authorised devices / sessions - Products - Product variants
(size/colour) - Collections - Inventory and inventory movements -
Customers (only necessary fields) - Orders - Order items - Payment
records - Private payment-proof file references - Order status history -
Courier/tracking information - Notification preferences and delivery
records - Email delivery logs - Audit events - Store configuration

Use database constraints and transactions to protect order creation,
stock updates, payment-state transitions, and other critical operations.

## 11. Security, privacy, and reliability

Treat this as a real client's business: - Validate all input on the
server. - Enforce authentication and authorisation server-side. -
Protect against common web vulnerabilities. - Rate-limit sensitive
endpoints and order lookup. - Use secure, HTTP-only, same-site cookies
over HTTPS in production. - Keep secrets in environment variables. -
Never commit `.env` files or real credentials. - Use private storage and
signed access for payment screenshots. - Restrict upload MIME types,
file size, and file names. - Add CSRF protection where applicable. - Use
safe error messages that do not expose secrets or internal stack
traces. - Keep customer information private. - Add backups and document
recovery considerations. - Handle network failures and retries safely. -
Do not silently discard orders or payment evidence. - Add audit logs for
payment verification, order status changes, inventory edits, and access
changes.

## 12. SEO, accessibility, and performance

-   Responsive from small mobile screens to large desktops.
-   Semantic HTML and accessible labels.
-   Keyboard navigation and visible focus states.
-   Good colour contrast.
-   Descriptive page titles and metadata.
-   Product structured data where accurate.
-   Sitemap and robots configuration.
-   Optimised images and lazy loading where appropriate.
-   Video should not block the page from becoming usable.
-   Good Core Web Vitals.
-   Avoid unnecessary client-side JavaScript.

## 13. Environment configuration

Create a documented `.env.example` with placeholder variable names only.
Never insert real secrets.

Document all required configuration, for example: - Database
connection. - Sanity project/dataset/token as required. -
Authentication/session secrets. - Storage configuration. - Email
provider API key and verified sender. - Admin notification recipients. -
Push notification keys/configuration. - Public site URL. - Payment
method configuration. - Courier/tracking configuration.

Do not pretend integrations are live until valid credentials, domain
verification, and provider setup have been completed.

## 14. Development workflow for OpenCode

Work step by step. Before coding: 1. Inspect the existing repository and
package versions. 2. Inspect the `public/images` and `public/videos`
folders. 3. Identify existing code and preserve useful work. 4. Explain
the proposed architecture and any missing client information. 5. Create
a phased implementation plan.

Then implement in small phases: 1. Project foundation, design tokens,
fonts, and responsive layout. 2. Navbar, preloader, homepage, and asset
integration. 3. Product catalogue and product detail pages. 4. Sanity
product/collection management. 5. Cart and checkout validation. 6.
Online-only payment instructions and secure proof upload. 7.
Transactional order creation and inventory handling. 8. Customer
confirmation and secure order tracking. 9. Transactional email templates
and event handling. 10. Admin authentication, owner/manager roles, and
persistent device sessions. 11. Admin product/order/payment management.
12. New-order email, dashboard, and push notifications. 13. Security
review, responsive testing, accessibility, and deployment documentation.

After each phase: - Run lint/type checks and relevant tests. - Fix
errors before moving on. - Explain which features are genuinely
working. - List credentials or client decisions still required. - Do not
replace real functionality with fake hardcoded data. - Use seed/demo
data only in an explicitly labelled development environment, never as
real production orders or reviews.

## 15. Acceptance checklist

The project is not complete until these flows have been tested:

### Customer

-   [ ] Browse products and view variants.
-   [ ] Add valid items to cart.
-   [ ] Checkout with required customer details.
-   [ ] No Cash on Delivery option is shown.
-   [ ] View real configured online payment instructions.
-   [ ] Upload payment proof securely.
-   [ ] Receive a real order number after successful order creation.
-   [ ] Receive appropriate transactional emails.
-   [ ] Securely view order details and tracking status.
-   [ ] Receive dispatch email with genuine courier/tracking details
    when entered.

### Owner and manager

-   [ ] Owner can authorise their device.
-   [ ] Manager can separately authorise their device.
-   [ ] Both can reopen the dashboard without repeated routine login.
-   [ ] Owner can revoke manager access and individual devices.
-   [ ] Role permissions are enforced server-side.
-   [ ] Both receive new-order notifications.
-   [ ] Admin can review payment screenshots privately.
-   [ ] Admin can verify/reject payment.
-   [ ] Admin can manage products, images, videos, descriptions, sizes,
    colours, prices, and stock from mobile.
-   [ ] Admin can update order status and enter real tracking details.
-   [ ] Customer receives the corresponding email updates.

### Quality

-   [ ] Premium, consistent DG Closet visual identity.
-   [ ] Floating navbar and branded preloader work smoothly.
-   [ ] Mobile, tablet, and desktop layouts are tested.
-   [ ] Loading, empty, success, and error states are handled.
-   [ ] No fake business data or fake production orders.
-   [ ] Secrets are not exposed in client bundles or committed files.
-   [ ] Setup, deployment, and owner/manager usage instructions are
    documented.

------------------------------------------------------------------------

## Final instruction

Build DG Closet as a real, maintainable e-commerce product --- not just
a pretty landing page. Prioritise correctness, security, usability, and
mobile admin management alongside the premium visual design.

When a required client decision or credential is missing, do not guess.
Use a clearly labelled placeholder/configuration field, explain exactly
what is needed, and continue with the parts that can be implemented
safely.
