# OMS SaaS Ecommerce Platform — Master Architecture & Product Plan

> **Document Owner:** Platform Architecture Team
> **Status:** Living document — v1.0 (Inception)
> **Audience:** Backend, Frontend, DevOps, QA, UI/UX, Product, Founders, Investors
> **Companion:** `.claude/CLAUDE.md` (engineering standards, AI rules)

---

## Table of Contents

1. [Product Vision](#1-product-vision)
2. [Core Features](#2-core-features)
3. [Store Management](#3-store-management)
4. [Catalog](#4-catalog)
5. [Inventory](#5-inventory)
6. [Orders](#6-orders)
7. [Customers](#7-customers)
8. [Marketing](#8-marketing)
9. [CMS](#9-cms)
10. [Reports & Analytics](#10-reports--analytics)
11. [Integrations](#11-integrations)
12. [Super Admin](#12-super-admin)
13. [Subscription System](#13-subscription-system)
14. [Website Builder](#14-website-builder)
15. [Security](#15-security)
16. [Architecture](#16-architecture)
17. [Database Design](#17-database-design)
18. [API Design](#18-api-design)
19. [Folder Structure](#19-folder-structure)
20. [Development Roadmap](#20-development-roadmap)
21. [Future Features](#21-future-features)
22. [Recommended Tech Stack](#22-recommended-tech-stack)
23. [Milestones](#23-milestones)
24. [Engineering Best Practices](#24-engineering-best-practices)

---

# 1. Product Vision

## 1.1 Problem Statement

Today's commerce landscape forces merchants into a painful trade-off:

- **Shopify / BigCommerce** are easy to start but expensive at scale, restrictive in customization, and lock merchants into proprietary ecosystems.
- **WooCommerce / Magento / OpenCart** are flexible but require self-hosting, dev expertise, and constant maintenance.
- **Headless platforms (CommerceTools, commercetools, Saleor)** are powerful but inaccessible to SMBs.
- **Regional players** in India, MENA, SEA, LATAM lack the polish and ecosystem of global giants.

Merchants — especially SMBs in emerging markets — need a platform that is:

- **Affordable** at the bottom (free + low-cost tiers).
- **Extensible** for developers and agencies.
- **AI-native** for content, search, support, and analytics.
- **Multi-store** from day one (a single account can run unlimited brands).
- **Multi-currency, multi-language, multi-region** without painful add-ons.

**OMS SaaS Ecommerce Platform** solves this by providing a Shopify-class experience with CommerceTools-level composability at a price point accessible to global SMBs.

## 1.2 Business Goals

| # | Goal | Year 1 Target | Year 3 Target |
|---|------|---------------|---------------|
| B1 | Active merchants | 5,000 | 100,000 |
| B2 | Active stores | 8,000 | 200,000 |
| B3 | GMV processed | $50M | $2B |
| B4 | ARR | $2M | $40M |
| B5 | Uptime SLA | 99.9% | 99.95% |
| B6 | NPS (merchants) | 35 | 55 |
| B7 | App marketplace partners | 0 | 500 |

## 1.3 Target Users

| Segment | Description | Plan Fit |
|---------|-------------|----------|
| **Aspiring entrepreneur** | First-time seller, single product | Free / Starter |
| **SMB merchant** | 1–50 SKUs, $5K–$100K/mo GMV | Starter / Growth |
| **D2C brand** | Established, omnichannel, multi-store | Growth / Enterprise |
| **Agency / Developer** | Builds stores for clients | Growth + Partner program |
| **Enterprise** | $1M+/mo GMV, headless, custom | Enterprise + bespoke |
| **App / Theme developers** | Extend the platform | Free tier with revenue share |

## 1.4 Expected Scale

| Metric | Year 1 | Year 2 | Year 3 | Year 5 |
|--------|--------|--------|--------|--------|
| Merchants | 5K | 30K | 100K | 500K |
| Stores | 8K | 50K | 200K | 1.2M |
| Concurrent users (peak) | 25K | 150K | 500K | 2M |
| Requests/sec (peak) | 5K | 25K | 80K | 400K |
| Orders/day | 50K | 500K | 3M | 20M |
| Storage (S3) | 5 TB | 50 TB | 300 TB | 2 PB |
| DB size (per shard) | 200 GB | 1 TB | 5 TB | 20 TB |

## 1.5 Revenue Model

- **Subscription** (primary): monthly/annual recurring per merchant account, with store count + feature gating.
- **Transaction fee** (optional): 0.5%–2% on GMV for merchants who do *not* use our preferred payment gateways.
- **Payment processing margin**: when merchants use our integrated payments, we earn a slice of the interchange spread.
- **App marketplace revenue share**: 20% of third-party app revenue.
- **Theme marketplace revenue share**: 30% of theme sales.
- **Premium add-ons**: AI, advanced analytics, B2B module, POS, dedicated infra.
- **Professional services**: migration, onboarding, custom development (enterprise).

## 1.6 Subscription Plans

| Feature | Free | Starter ($29/mo) | Growth ($79/mo) | Enterprise (Custom) |
|---------|------|------------------|------------------|---------------------|
| Stores | 1 | 1 | 3 | Unlimited |
| Products | 50 | Unlimited | Unlimited | Unlimited |
| Staff accounts | 1 | 3 | 10 | Unlimited |
| Custom domain | ❌ | ✅ | ✅ | ✅ |
| Abandoned cart recovery | ❌ | ✅ | ✅ | ✅ |
| Discount codes | Basic | ✅ | ✅ + Auto | ✅ + Auto + Bulk |
| Reports | Basic | Standard | Advanced | Custom + Export |
| API access | 100 req/min | 500 req/min | 2K req/min | 10K req/min |
| Transaction fee | 2% | 1% | 0.5% | 0% |
| Multi-currency | ❌ | 1 extra | 5 extra | Unlimited |
| Multi-language | ❌ | 1 extra | 5 extra | Unlimited |
| AI features | ❌ | ❌ | Basic | Full |
| B2B / Wholesale | ❌ | ❌ | Add-on | ✅ |
| POS | ❌ | Add-on | Add-on | ✅ |
| Support | Community | Email | Priority email + chat | Dedicated CSM + 24/7 |
| SLA | None | 99.0% | 99.9% | 99.95% |

## 1.7 Future Expansion

- **Marketplace mode** — merchants can host third-party sellers (Amazon-style multi-vendor).
- **POS** — Android/iOS app for in-store sales, hardware integration.
- **B2B / Wholesale** — net-terms, quotes, customer-specific pricing.
- **Headless storefront SDKs** — React, Vue, Swift, Kotlin.
- **AI commerce** — predictive analytics, dynamic pricing, AI agents for support and content.
- **Embedded finance** — merchant cash advance, BNPL, instant payouts.
- **Local marketplaces** — vertical regional plays (India fashion, MENA grocery, etc.).

---

# 2. Core Features

## 2.1 Authentication & Identity

### Registration
- Email + password (Argon2id hashing).
- OAuth providers: Google, Apple, Facebook, Microsoft.
- Phone number with OTP for emerging markets.
- Merchant accounts are *organizations* — a user can belong to multiple merchant orgs.
- Mandatory CAPTCHA (hCaptcha or Turnstile) on signup.
- Anti-fraud signals on signup: device fingerprint, IP geolocation, email reputation.

### Email Verification
- Verification email sent on signup; account in `pending` state until verified.
- 24-hour expiry. Re-send throttled (max 3/hour).
- Email service: Postmark or SES with bounce/complaint webhooks.

### Forgot Password
- Single-use, 30-minute expiry token.
- Tokens are random 256-bit, hashed in DB (never stored in plaintext).
- Notification email after successful reset.
- Old sessions invalidated on password change.

### Two-Factor Authentication (2FA)
- TOTP (RFC 6238) via authenticator apps.
- SMS as fallback (with cost guardrails — disabled on certain plans).
- WebAuthn / Passkeys for staff and admin (mandatory in Year 2).
- Recovery codes (10 single-use codes, downloadable once).
- Mandatory 2FA for `merchant_owner` and `super_admin` roles.

## 2.2 Dashboards

### Merchant Dashboard
- Global view across all stores owned by the merchant.
- KPIs: total GMV, orders, customers, conversion, plan usage.
- Quick actions: create store, manage billing, switch store.

### Admin Dashboard (Super Admin)
- Tenant management, billing oversight, support tools, system health.

### Store Dashboard
- Per-store view: products, orders, customers, marketing, reports, settings.
- The default "operational" surface a merchant lives in daily.

### Customer Dashboard
- On the storefront: orders, addresses, wishlist, loyalty points, returns.

## 2.3 Role & Permission Model

| Role | Scope | Permissions |
|------|-------|-------------|
| `super_admin` | Platform | Everything |
| `support_agent` | Platform | Read-only + impersonation (audited) |
| `merchant_owner` | Merchant | Everything within merchant scope |
| `merchant_admin` | Merchant | Configurable (delegated by owner) |
| `store_manager` | Store | Manage catalog, orders, customers |
| `store_staff` | Store | Limited (e.g., fulfillment only) |
| `customer` | Storefront | Their own data |
| `app` (machine) | Merchant | OAuth-scoped API access |

- Permissions are **granular** (e.g., `orders:read`, `orders:refund`, `products:write`).
- Stored as JSONB role definitions with inheritance.
- Custom roles supported on Growth+ plans.

## 2.4 Store Switching

- Header dropdown lists all stores the user has access to.
- Switching reloads context client-side, swaps `X-Store-Id` on all subsequent requests.
- Recently visited stores cached locally.

## 2.5 Team Members

- Invite by email; role assigned at invitation.
- Invitations expire in 7 days.
- Invitee accepts → joins the merchant organization.
- Activity log per team member.

---

# 3. Store Management

## 3.1 Store Lifecycle

| State | Description | Transitions |
|-------|-------------|-------------|
| `draft` | Created, not yet published | → `active`, `deleted` |
| `active` | Live and accepting orders | → `suspended`, `archived` |
| `suspended` | Disabled by admin (payment failure, ToS) | → `active`, `archived` |
| `archived` | Soft-deleted; data retained 90 days | → `deleted` |
| `deleted` | Hard-deleted (PII purged) | terminal |

## 3.2 Create / Delete / Suspend

- **Create:** merchant chooses subdomain, currency, base country. Default theme provisioned. Sample data optional.
- **Delete:** confirmation flow with downloadable data export. Soft-delete with 30-day grace.
- **Suspend:** super-admin tool; storefront returns 503 with branded "store unavailable" page.

## 3.3 Custom Domain & Subdomain

- Default: `<store-handle>.omsaas.shop`.
- Custom domain: merchant adds CNAME to their domain → we auto-issue SSL via ACME (Let's Encrypt + ZeroSSL fallback).
- SNI-based routing in the edge layer.
- Automatic HTTPS redirect, HSTS headers.

## 3.4 Theme, Logo, Favicon, Branding

- Theme catalog with free + paid themes.
- Each store has one *active* theme; previous theme retained for rollback.
- Brand assets stored in S3, served via CDN with on-the-fly resize.
- Color tokens, fonts, logos surfaced in the theme editor.

## 3.5 Languages & Localization

- Storefront supports multiple languages per store.
- Language fallback chain (e.g., `fr-CA` → `fr` → `en`).
- Translations stored per resource (`product_translations`, `page_translations`).
- AI-assisted translation (Phase 8 add-on).

## 3.6 Timezone & Currency

- Store-level timezone (IANA).
- Base currency + multiple display currencies with FX from a daily-refreshed source (e.g., openexchangerates.org).
- Customer-facing currency selection on storefront.

## 3.7 Taxes

- Tax engine supports:
  - Manual tax rules per region.
  - Origin-based vs destination-based taxation.
  - Tax-inclusive vs exclusive pricing.
  - Integration with TaxJar / Avalara (Phase 8).
- VAT, GST, sales tax flavors.
- Tax exemption support (certificates uploaded by customer).

## 3.8 Shipping

- Shipping zones (countries / regions).
- Rate types: flat, weight-based, price-based, carrier-calculated.
- Carrier integrations: Shiprocket, Delhivery, FedEx, UPS, DHL, USPS, India Post.
- Pickup-in-store option.
- Free shipping thresholds & promotions.

## 3.9 Notifications

- Transactional email templates (order placed, shipped, refunded).
- SMS templates (OTP, order updates).
- WhatsApp via WhatsApp Business API.
- Push notifications via web push / FCM.
- Per-event customization with handlebars/Liquid-style templating.

## 3.10 SEO

- Per-page meta title, description, OG tags.
- Auto-generated XML sitemap per store.
- Schema.org markup (Product, Offer, Review, Article).
- Canonical URL handling.
- 301 redirect manager.
- AI SEO add-on (auto-generate meta from product copy).

## 3.11 Store-Level Analytics

- Pixel-based tracking (first-party).
- Funnel: visit → product view → add to cart → checkout → purchase.
- UTM tracking.
- Integration with GA4, Facebook Pixel, TikTok Pixel.

---

# 4. Catalog

## 4.1 Products

- Title, description (rich text), handle (URL slug).
- Status: `draft`, `active`, `archived`.
- Pricing: base, compare-at, cost (for margin), per-variant overrides.
- Inventory tracking toggle, SKU, barcode.
- Tax class.
- Media (images, video, 3D models).
- SEO metadata.
- Custom JSONB metadata for app-extension data.

## 4.2 Variants

- Up to 3 option dimensions by default (e.g., size × color × material).
- Configurable per-variant: SKU, price, inventory, weight, image.
- Variant matrix UI in admin.

## 4.3 Attributes

- Custom attributes per product type (e.g., "Material", "Thread Count").
- Attribute groups (e.g., "Fashion attributes") for templating.
- Used for filtering/faceted search on storefront.

## 4.4 Collections

- Manual collections (curated product list).
- Smart collections (rule-based: `price < 100 AND tag = "summer"`).
- Used in storefront navigation and merchandising.

## 4.5 Categories

- Hierarchical (parent/child).
- SEO-friendly URLs (`/category/men/shoes`).
- Category landing pages.

## 4.6 Tags & Brands

- Free-form tags for organization and discovery.
- Brand as a first-class entity with its own page (logo, description).

## 4.7 Inventory

- Tracked per variant per location.
- "Continue selling when out of stock" toggle.
- Low-stock alerts.

## 4.8 Media

- Images stored in S3, served via CDN, on-the-fly transforms (WebP/AVIF).
- Video transcoding via MediaConvert.
- Alt-text fields for accessibility.
- AI alt-text suggestion (Phase 8).

## 4.9 Digital Products & Gift Cards

- Digital products: downloadable files, license keys.
- Delivery via signed URLs (24-hour expiry).
- Gift cards: code-based, balance-tracked, expiry-configurable.

## 4.10 Bulk Import / Export

- CSV/XLSX import with column mapping UI.
- Validation pre-import (dry run shows errors).
- Async background job, progress tracked, email on completion.
- Export the catalog in CSV/XLSX/JSON for backups & migrations.

---

# 5. Inventory

## 5.1 Warehouses & Locations

- A store can have multiple physical/virtual locations.
- Each location has address, type (warehouse, retail, dropshipper, virtual).
- Default location per store.

## 5.2 Transfers

- Move stock between locations.
- States: `draft`, `in_transit`, `received`, `cancelled`.
- Inventory in transit not available for sale.

## 5.3 Stock Movement & Adjustment

- Every change to inventory is recorded as an immutable movement:
  - `sale`, `return`, `transfer_in`, `transfer_out`, `adjustment`, `purchase`, `damage`.
- Adjustments require reason code and (optionally) approval.

## 5.4 Purchases

- Purchase orders to suppliers.
- States: `draft`, `placed`, `partial_received`, `received`, `closed`.
- Auto-create inbound movement on receipt.

## 5.5 Suppliers

- Supplier directory: name, contact, lead time, payment terms.
- Linked to products and purchase orders.

## 5.6 Inventory Logs

- Append-only audit log of all inventory operations.
- Filterable by SKU, location, date, actor.
- 7-year retention by default.

---

# 6. Orders

## 6.1 Checkout

- One-page checkout by default (configurable to multi-step).
- Guest checkout supported.
- Express checkout: Apple Pay, Google Pay, Shop Pay-style accelerated.
- Real-time tax + shipping calculation.
- Discount code field.
- Order summary with line-item breakdown.

## 6.2 Draft Orders

- Merchant creates orders on behalf of customers (phone sales, B2B quotes).
- Send payment link to customer.

## 6.3 Abandoned Cart Recovery

- Cart abandonment detected after 1 hour of inactivity.
- Recovery email sequence: 1h, 24h, 72h.
- One-click resume link (signed URL).
- Tracked recovery rate per store.

## 6.4 Order Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Pending: Created
    Pending --> Authorized: Payment authorized
    Authorized --> Paid: Payment captured
    Pending --> Cancelled: Customer/Merchant cancel
    Paid --> Fulfilled: Shipment created
    Fulfilled --> Delivered: Carrier confirms delivery
    Paid --> PartiallyRefunded: Partial refund
    Paid --> Refunded: Full refund
    Delivered --> Returned: Return processed
    Returned --> Refunded
    Cancelled --> [*]
    Refunded --> [*]
    Delivered --> [*]
```

## 6.5 Order Timeline

- Append-only event log per order (created, payment, fulfillment, note, status change).
- Visible to merchant; customer-facing version shows simplified events.

## 6.6 Returns & Refunds

- Customer-initiated return requests via storefront.
- RMA (Return Merchandise Authorization) workflow.
- Refund types: full, partial, item-level, store credit.
- Auto-restock toggle.

## 6.7 Invoices, Packing Slips, Shipping Labels

- Auto-generated PDFs (using puppeteer or pdfkit).
- Customizable templates per store.
- Branded with merchant logo.

## 6.8 Tracking

- Carrier tracking number captured at fulfillment.
- Tracking page (branded) showing real-time status.
- Customer email + SMS on each status update.

## 6.9 Order Notes

- Internal notes (not visible to customer).
- Customer-visible notes (e.g., personalization, gift message).

---

# 7. Customers

## 7.1 Customer Accounts

- Optional account creation (guest checkout allowed).
- Single sign-on across stores (per merchant) — opt-in.
- GDPR-compliant: data export and right-to-be-forgotten flows.

## 7.2 Addresses

- Multiple addresses per customer (home, work).
- Default shipping + default billing.
- Address validation via Google Places / SmartyStreets.

## 7.3 Wishlist

- Per-customer, per-store wishlist.
- Shareable wishlist (signed link).
- "Back in stock" notifications for wishlisted items.

## 7.4 Reviews & Ratings

- 1–5 star rating + text review with photo uploads.
- Moderation queue (auto-approve based on rules).
- Verified purchase badge.
- Review prompts emailed 7 days post-delivery.

## 7.5 Reward Points / Loyalty

- Configurable accrual (1 point per $ spent, etc.).
- Redemption rules (e.g., 100 points = $1 off).
- Tier system (Bronze/Silver/Gold) with multipliers.
- Birthday bonuses, referral bonuses.

## 7.6 Segments & Tags

- Customer segmentation: rule-based (e.g., "spent > $500 in last 90 days").
- Tags for manual classification ("VIP", "wholesale").
- Used in marketing campaigns and discount targeting.

---

# 8. Marketing

## 8.1 Discounts & Coupons

- Types: percentage, fixed amount, free shipping, BOGO, tiered.
- Conditions: minimum purchase, specific products, customer segment, first order only.
- Stacking rules.
- Usage limits (per customer, total).
- Expiry dates.

## 8.2 Automatic Discounts

- No code required; applied at checkout when conditions met.
- E.g., "10% off when cart > $100".

## 8.3 Email Campaigns

- Drag-and-drop email builder.
- Audience selection (all customers, segment, manual list).
- A/B testing on subject/content.
- Scheduling + send-time optimization.

## 8.4 SMS Campaigns

- Template builder with character counter and link shortening.
- Opt-in compliance (double opt-in for some regions).

## 8.5 Push Notifications

- Web push via service workers.
- Mobile push if merchant has the customer mobile app.

## 8.6 Referral Program

- Customer gets a unique referral code/link.
- Reward both referrer and referee.
- Anti-abuse: device fingerprint, fraud rules.

## 8.7 Popups, Landing Pages

- Popup builder (exit-intent, on-scroll, time-based).
- Landing page builder using the website builder.

---

# 9. CMS

## 9.1 Pages, Blogs, Menus

- Static pages (About, Contact, etc.) with rich-text editor.
- Blog with categories, tags, scheduled publishing.
- Menu builder (drag-drop hierarchy).

## 9.2 Navigation

- Header navigation, footer navigation, mobile navigation defined independently.
- Mega-menu support.
- Smart links (auto-update when products/collections change).

## 9.3 Theme Builder, Widgets, Forms, FAQ

- See Section 14 (Website Builder) for details.

---

# 10. Reports & Analytics

## 10.1 Sales & Revenue

- Total sales, net sales, gross sales.
- By time period, by product, by channel, by location, by customer segment.

## 10.2 Orders

- Order count, average order value, refund rate, fulfillment time.

## 10.3 Customers

- New vs returning, LTV, CAC, repeat purchase rate, cohort retention.

## 10.4 Inventory Reports

- Stock value, low-stock alerts, sell-through rate, days of inventory remaining.

## 10.5 Traffic & Conversion

- Sessions, unique visitors, bounce rate, conversion rate.
- Funnel analysis.

## 10.6 Top Products

- By units, revenue, margin.
- Filterable by date range.

## 10.7 Real-Time Dashboard

- WebSocket-powered live view: current visitors, today's sales, recent orders.

---

# 11. Integrations

## 11.1 Payment Gateways

- Stripe, PayPal, Razorpay, PayU, Adyen, Mollie, Square, Authorize.net.
- Cryptocurrency (Coinbase Commerce, BitPay) — optional.
- BNPL: Klarna, Afterpay, Affirm, Simpl.
- Each gateway implements a `PaymentGateway` interface.

## 11.2 Shipping

- Shippo, EasyPost, Shiprocket, Delhivery, ShipStation.
- Direct: FedEx, UPS, DHL, USPS, India Post.

## 11.3 Messaging

- **SMS:** Twilio, MessageBird, Plivo, MSG91 (India).
- **Email:** SES, Postmark, SendGrid, Mailgun.
- **WhatsApp:** Meta WhatsApp Business API, Gupshup.

## 11.4 Analytics & Marketing Pixels

- Google Analytics 4, Facebook Pixel, TikTok Pixel, Pinterest Tag, Snapchat Pixel.
- Server-side tracking via Conversions API.

## 11.5 Social

- Instagram Shopping, Facebook Shop, TikTok Shop, Pinterest, Google Merchant Center.

## 11.6 ERP & CRM

- QuickBooks, Xero, SAP, Zoho, Salesforce, HubSpot.
- Two-way sync via webhooks + scheduled jobs.

## 11.7 Webhooks

- Per-event subscriptions.
- HMAC signing.
- Retry with exponential backoff (1m, 5m, 30m, 2h, 12h, 24h).
- Dead-letter queue for failed deliveries.

## 11.8 REST API & GraphQL

- Public REST API (OpenAPI 3.1 spec).
- GraphQL for advanced use cases (Apollo Federation in Phase 9).
- OAuth 2.1 app authorization flow for third-party apps.

---

# 12. Super Admin

## 12.1 Merchant Management

- List, search, filter merchants.
- View merchant detail: contact, plan, GMV, stores, support tickets.
- Impersonation (with audit log + time limit + reason capture).

## 12.2 Subscription Management

- Adjust plan, apply credits, change billing cycle, comp accounts.

## 12.3 Billing & Invoices

- Generate invoices, track payments, send dunning emails.
- Tax-compliant invoice formats per country.

## 12.4 Plan Management

- Define plans, features, limits, pricing.
- Versioned (existing merchants stay on legacy pricing).

## 12.5 Store Approval

- Optional manual review on store creation (anti-fraud, certain regions).
- KYC/KYB flows for payments enablement.

## 12.6 Support

- Built-in ticketing.
- Knowledge base / help center.
- Live chat (intercom-style).

## 12.7 System Logs & Settings

- Platform-wide configuration: feature flags, maintenance windows, announcement banners.
- Audit log of admin actions.

## 12.8 Announcements

- Banner / modal / email broadcasts to merchants.
- Targetable by plan, region, signup date.

---

# 13. Subscription System

## 13.1 Plans

- Free, Starter, Growth, Enterprise (see Section 1.6).
- Add-ons: AI, B2B, POS, advanced analytics, additional stores.

## 13.2 Trial

- 14-day free trial on paid plans, no card required.
- Trial → automatic downgrade to Free unless converted.

## 13.3 Usage Limits

- Soft limits with warning at 80%, hard limits at 100%.
- Overage billing on certain dimensions (API requests, bandwidth) for Enterprise.

## 13.4 Billing Cycle

- Monthly or annual (annual = 2 months free).
- Pro-rated upgrades/downgrades.

## 13.5 Coupons

- Discount codes for subscription (% or $ off, time-limited).

## 13.6 Invoices

- PDF invoices auto-generated; downloadable from merchant dashboard.

## 13.7 Renewals

- Auto-renew with card on file.
- Notification 7 days before renewal.

## 13.8 Failed Payments (Dunning)

- Attempt 1 immediately.
- Attempt 2 at +3 days, +7 days, +14 days.
- Email at each attempt.
- After final failure: suspend store, give 14-day grace, then archive.

---

# 14. Website Builder

## 14.1 Themes

- Catalog of pre-built themes (free + paid).
- Each theme defines:
  - Templates (homepage, product, collection, blog, etc.).
  - Sections (hero, featured products, testimonials).
  - Blocks (text, image, button).
  - Global settings (colors, fonts).

## 14.2 Theme Editor (No-Code)

- Live preview side-by-side with editor.
- Drag-and-drop section ordering.
- Block-level edits (text, images, buttons).
- Mobile/tablet/desktop responsive preview.
- Undo/redo, autosave, draft vs published states.

## 14.3 Drag-and-Drop Builder

- React-based canvas (using `dnd-kit`).
- JSON-based page schema; rendered both on the editor and on the storefront.

## 14.4 Sections, Blocks, Templates

- **Section:** reusable horizontal slice (e.g., "Featured Products").
- **Block:** atomic component (e.g., "Button").
- **Template:** page layout composed of sections (e.g., "Product Template").

## 14.5 Reusable Components

- Saved blocks/sections re-used across templates.

## 14.6 Header, Footer, Homepage Builder

- Header & footer edited once; rendered on every page.
- Homepage uses the same builder, with starter templates per industry.

## 14.7 Custom Code Injection

- Per-store custom CSS, custom JS (Liquid-style scripting allowed).
- Sandboxed; subject to CSP.

---

# 15. Security

## 15.1 Authentication

- Argon2id password hashing (memory cost 64MB, parallelism 4).
- Mandatory 2FA for privileged roles.
- Account lockout after 10 failed attempts (15-min lockout).

## 15.2 Authorization

- RBAC + ABAC hybrid.
- Permissions checked at three layers: API gateway, controller guards, repository.

## 15.3 JWT & OAuth

- Access tokens: 15-min expiry, RS256-signed.
- Refresh tokens: opaque, 30-day expiry, rotated on use, stored hashed.
- OAuth 2.1 Authorization Code flow with PKCE for apps.

## 15.4 Encryption

- TLS 1.3 in transit.
- AES-256-GCM at rest for sensitive fields (PII columns).
- KMS-managed encryption keys with rotation.

## 15.5 Audit Logs

- Append-only `audit_logs` table partitioned by month.
- Fields: actor, action, resource, before/after, IP, UA, trace ID.
- 7-year retention for compliance.

## 15.6 Rate Limiting

- Token-bucket algorithm in Redis.
- Per-IP, per-user, per-API-key, per-tenant limits.
- 429 response with `Retry-After` header.

## 15.7 OWASP Mitigations

| Threat | Mitigation |
|--------|------------|
| **Injection** | Parameterized queries via Prisma. No string-concat SQL. |
| **XSS** | Output escaping in React. CSP headers. Sanitization of rich text via DOMPurify. |
| **CSRF** | Same-site cookies; CSRF tokens on cookie-auth admin endpoints. |
| **Broken Auth** | Strong hashing, 2FA, session invalidation. |
| **Sensitive Data Exposure** | Field-level encryption, TLS, no PII in logs. |
| **XXE / SSRF** | URL allow-listing on outbound requests. Disable XML external entities. |
| **Broken Access Control** | Tenant scoping at three layers, permission guards. |
| **Security Misconfig** | IaC reviewed, default-deny firewall, hardened AMIs. |
| **Vulnerable Dependencies** | Snyk + Dependabot. SBOM tracking. |
| **Insufficient Logging** | Structured logs + alerts on anomalies. |

## 15.8 Tenant Isolation

- **Layer 1:** Prisma middleware injects `tenant_id` in every query.
- **Layer 2:** PostgreSQL RLS policies enforce `tenant_id = current_setting('app.tenant_id')`.
- **Layer 3:** Application guards validate tenant context.
- **Verification:** automated tests prove cross-tenant reads return 0 rows.

---

# 16. Architecture

## 16.1 High-Level System Architecture

```mermaid
flowchart TB
    subgraph Edge["Edge Layer"]
        CDN[CloudFront / Cloudflare CDN]
        WAF[Web Application Firewall]
        LB[Application Load Balancer]
    end

    subgraph Frontend["Frontend Applications"]
        ADMIN[Admin Dashboard\nNext.js SSR]
        STORE[Storefront\nNext.js SSR/ISR]
        SUPER[Super Admin\nNext.js]
    end

    subgraph Gateway["API Gateway"]
        APIGW[Kong API Gateway\nAuth + Rate Limit + Tenant Resolution]
    end

    subgraph Services["Application Layer (NestJS Modular Monolith)"]
        AUTH[Auth Module]
        CATALOG[Catalog Module]
        ORDER[Order Module]
        PAY[Payment Module]
        INV[Inventory Module]
        CUST[Customer Module]
        MKT[Marketing Module]
        CMS[CMS Module]
        BILL[Billing Module]
        WH[Webhook Module]
    end

    subgraph Async["Async Workers (BullMQ)"]
        EMAIL[Email Worker]
        IMP[Import/Export Worker]
        IMG[Image Processor]
        WEBHOOK[Webhook Dispatcher]
        ANALYTICS[Analytics Aggregator]
    end

    subgraph Data["Data Layer"]
        PG[(PostgreSQL\nPrimary + Replica)]
        REDIS[(Redis\nCache + Sessions + Queue)]
        OS[(OpenSearch\nProduct + Order Search)]
        S3[(S3-Compatible\nObject Storage)]
    end

    subgraph External["External Services"]
        PG_GW[Payment Gateways]
        SHIP[Shipping Carriers]
        MAIL[Email Provider]
        SMS_P[SMS Provider]
        WAPI[WhatsApp API]
    end

    CDN --> WAF --> LB
    LB --> ADMIN
    LB --> STORE
    LB --> SUPER
    ADMIN --> APIGW
    STORE --> APIGW
    SUPER --> APIGW
    APIGW --> AUTH
    APIGW --> CATALOG
    APIGW --> ORDER
    APIGW --> PAY
    APIGW --> INV
    APIGW --> CUST
    APIGW --> MKT
    APIGW --> CMS
    APIGW --> BILL
    APIGW --> WH
    AUTH --> PG
    CATALOG --> PG
    CATALOG --> OS
    CATALOG --> S3
    ORDER --> PG
    PAY --> PG_GW
    PAY --> PG
    INV --> PG
    CUST --> PG
    MKT --> PG
    CMS --> PG
    BILL --> PG
    AUTH --> REDIS
    ORDER --> REDIS
    ORDER -.events.-> EMAIL
    ORDER -.events.-> WEBHOOK
    CATALOG -.events.-> IMG
    CATALOG -.events.-> ANALYTICS
    EMAIL --> MAIL
    EMAIL --> SMS_P
    EMAIL --> WAPI
    WEBHOOK --> External
    IMP --> PG
    IMG --> S3
```

## 16.2 Frontend Architecture

- Next.js 14 App Router; React Server Components by default.
- Tailwind + Shadcn UI for the admin.
- Storefront themes packaged as Next.js apps with Liquid-like templating.
- Edge-rendered for marketing pages (Vercel-style edge or CloudFront Lambda@Edge).
- Storefront uses **ISR (Incremental Static Regeneration)** for product/category pages, revalidated on inventory/price/content events.
- Critical user flows (checkout, cart) are SSR for freshness.

## 16.3 Backend Architecture

- **Modular Monolith** in NestJS — modules per bounded context.
- Communication between modules: synchronous service calls within process **or** asynchronous via in-process event bus → published to BullMQ.
- Each module exposes:
  - Public REST controllers.
  - Internal service classes.
  - Repositories (Prisma).
  - Event handlers.
- Modules can be split into independent services (microservices) when a clear scaling/team boundary exists.

## 16.4 Database Architecture

- **Single primary PostgreSQL** with one or more read replicas.
- **Logical separation by tenant**, not physical (single database, RLS-enforced).
- **Sharding strategy (Phase 9+)**: hash by `tenant_id` into N shards as scale requires.
- **Connection pooling:** PgBouncer in `transaction` mode.
- **Backups:** continuous WAL archiving + daily snapshots; tested restores monthly.
- **PITR:** 35-day point-in-time recovery window.

## 16.5 Microservices vs Modular Monolith

| Aspect | Modular Monolith (Phase 1–8) | Microservices (Phase 9+) |
|--------|------------------------------|--------------------------|
| Deployment | Single binary | Per-service |
| Latency | In-process calls | Network calls |
| Complexity | Low | High |
| Team scale | < 30 engineers | 30+ |
| When to extract | Hot path needs independent scaling; team owns the module | After clear seams emerge |

**Likely extractions in Phase 9:**
- Storefront API (read-heavy, cacheable).
- Search service (OpenSearch-backed).
- Webhook dispatcher (independent scaling for fanout).
- Media processing (CPU-heavy).
- Reporting / analytics (separate OLAP store).

## 16.6 Caching

- **L1 (in-process):** LRU cache for hot config (theme settings, store metadata) — 60s TTL.
- **L2 (Redis):** read-through cache for product detail, collection listings, customer cart, session — minutes-to-hours TTL.
- **L3 (CDN):** edge cache for storefront pages, images, CSS/JS — long TTLs with surrogate keys for invalidation.
- **Invalidation:** event-driven. On product update → publish `product.updated` → workers invalidate Redis + CDN surrogate keys.

## 16.7 Queue (BullMQ)

- Queues per concern: `email`, `webhook`, `image`, `import`, `export`, `analytics`, `billing`, `notification`.
- Workers run in separate process from API.
- Priorities + delayed jobs supported.
- Dead-letter queue + alerting on persistent failures.

## 16.8 Search Engine (OpenSearch)

- Product index per tenant (or shared with filter for smaller tenants).
- Real-time indexing via event handlers.
- Synonyms, stemming, language analyzers per store language.
- Faceted search (price, brand, attributes).
- Search-as-you-type via edge n-grams.

## 16.9 Object Storage

- S3 with per-tenant prefixes.
- Signed URLs for uploads (presigned PUT) and downloads (presigned GET for private content).
- Lifecycle policies: archive to Glacier after 1 year for cold data.

## 16.10 CDN & Load Balancer

- CloudFront / Cloudflare in front of everything.
- ALB inside VPC for service routing.
- Path-based routing for `*/api/*` vs storefront.
- Geo-routing for low-latency reads (Phase 9 multi-region).

## 16.11 Horizontal Scaling

- All services stateless → behind autoscaling groups.
- Scale signals: CPU, request rate, queue depth.
- Workers scale independently from API.
- Database scaled vertically first, then via read replicas, then sharding.

## 16.12 Monitoring

- Prometheus scraping per pod.
- Grafana dashboards: golden signals (latency, traffic, errors, saturation), business KPIs (orders/min, GMV).
- Alertmanager → PagerDuty.
- SLOs defined per service; error-budget burn alerts.

## 16.13 Logging

- Structured JSON logs.
- Shipped via Fluentd → Elasticsearch.
- Visible in Kibana, with tenant_id / trace_id / user_id filters.
- 30-day hot retention, 1-year cold.

## 16.14 Deployment Architecture (Diagram)

```mermaid
flowchart LR
    subgraph AWS["AWS Region (us-east-1)"]
        subgraph VPC["VPC"]
            subgraph Public["Public Subnets"]
                ALB[Application Load Balancer]
                NAT[NAT Gateway]
            end
            subgraph Private["Private Subnets"]
                subgraph K8S["EKS Cluster"]
                    APIPOD[api pods]
                    WORKERPOD[worker pods]
                    ADMINPOD[admin pods]
                    STOREPOD[storefront pods]
                end
                RDS[(RDS Postgres\nMulti-AZ)]
                ELASTI[(ElastiCache Redis)]
                OPENS[(OpenSearch Cluster)]
            end
        end
        S3B[(S3 Buckets)]
        SECRETS[Secrets Manager]
        KMS[KMS]
    end
    CFN[CloudFront] --> ALB
    ALB --> K8S
    K8S --> RDS
    K8S --> ELASTI
    K8S --> OPENS
    K8S --> S3B
    K8S --> SECRETS
    SECRETS --> KMS
```

---

# 17. Database Design

## 17.1 Schema Overview

A simplified high-level ER diagram of major tables (full list runs to 100+ tables):

```mermaid
erDiagram
    TENANTS ||--o{ STORES : owns
    TENANTS ||--o{ USERS : has
    USERS }o--o{ TENANTS : "member of"
    TENANTS ||--o{ SUBSCRIPTIONS : has
    PLANS ||--o{ SUBSCRIPTIONS : "instances of"
    STORES ||--o{ PRODUCTS : contains
    STORES ||--o{ COLLECTIONS : contains
    STORES ||--o{ ORDERS : receives
    STORES ||--o{ CUSTOMERS : has
    PRODUCTS ||--|{ PRODUCT_VARIANTS : "has"
    PRODUCTS }o--o{ COLLECTIONS : "in"
    PRODUCTS ||--o{ PRODUCT_MEDIA : has
    PRODUCT_VARIANTS ||--o{ INVENTORY_LEVELS : "stocked at"
    LOCATIONS ||--o{ INVENTORY_LEVELS : holds
    STORES ||--o{ LOCATIONS : has
    ORDERS ||--|{ ORDER_LINE_ITEMS : contains
    ORDER_LINE_ITEMS }o--|| PRODUCT_VARIANTS : "of"
    ORDERS ||--o{ ORDER_EVENTS : logs
    ORDERS ||--o{ PAYMENTS : has
    ORDERS ||--o{ FULFILLMENTS : has
    ORDERS ||--o{ REFUNDS : has
    CUSTOMERS ||--o{ ORDERS : places
    CUSTOMERS ||--o{ ADDRESSES : has
    CUSTOMERS ||--o{ WISHLISTS : has
    CUSTOMERS ||--o{ REVIEWS : writes
    STORES ||--o{ DISCOUNTS : has
    STORES ||--o{ CAMPAIGNS : has
    STORES ||--o{ PAGES : contains
    STORES ||--o{ BLOG_POSTS : contains
    STORES ||--o{ THEMES : has
    STORES ||--o{ WEBHOOKS : configures
    TENANTS ||--o{ AUDIT_LOGS : generates
```

## 17.2 Major Tables (Selected)

### Identity & Tenancy

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `tenants` | Merchant organization | `id`, `name`, `plan_id`, `status`, `billing_email` |
| `users` | Platform users | `id`, `email`, `password_hash`, `phone`, `mfa_enabled` |
| `tenant_memberships` | Many-to-many users ↔ tenants | `tenant_id`, `user_id`, `role`, `permissions` |
| `stores` | Individual storefronts | `id`, `tenant_id`, `handle`, `name`, `currency`, `timezone`, `status` |
| `domains` | Custom domains per store | `id`, `store_id`, `domain`, `ssl_status` |

### Catalog

| Table | Purpose |
|-------|---------|
| `products` | Product master record |
| `product_variants` | SKU-level variants |
| `product_options` | Option definitions (size, color) |
| `product_option_values` | Option values |
| `product_media` | Images, videos |
| `product_translations` | Multi-language content |
| `collections` | Curated/smart collections |
| `collection_products` | Many-to-many join |
| `categories` | Hierarchical taxonomy |
| `tags`, `brands` | Tagging |
| `attributes`, `attribute_values` | Custom attributes |

### Inventory

| Table | Purpose |
|-------|---------|
| `locations` | Warehouse / store locations |
| `inventory_levels` | Stock per variant per location |
| `inventory_movements` | Append-only ledger |
| `transfers`, `transfer_items` | Inter-location moves |
| `purchase_orders`, `po_items` | Supplier orders |
| `suppliers` | Supplier directory |

### Orders & Payments

| Table | Purpose |
|-------|---------|
| `carts` | Active shopping carts |
| `cart_items` | Cart line items |
| `orders` | Confirmed orders |
| `order_line_items` | Order line items (snapshot pricing) |
| `order_events` | Append-only order timeline |
| `payments` | Payment attempts/captures |
| `refunds` | Refunds |
| `fulfillments`, `fulfillment_items` | Shipment tracking |
| `returns`, `return_items` | RMA |
| `tax_lines` | Tax computation snapshot |
| `discount_applications` | Discounts applied to order |
| `shipping_lines` | Shipping rates chosen |

### Customers

| Table | Purpose |
|-------|---------|
| `customers` | Customer master |
| `addresses` | Per-customer addresses |
| `wishlists`, `wishlist_items` | Wishlist |
| `reviews` | Product reviews |
| `loyalty_accounts`, `loyalty_transactions` | Loyalty points |
| `customer_segments`, `customer_segment_memberships` | Segmentation |

### Marketing

| Table | Purpose |
|-------|---------|
| `discounts` | Discount definitions |
| `discount_codes` | Coupon codes |
| `campaigns` | Email/SMS/push campaigns |
| `campaign_recipients` | Sent log |
| `referrals` | Referral tracking |

### CMS

| Table | Purpose |
|-------|---------|
| `pages` | Static pages |
| `blog_posts` | Blog entries |
| `menus`, `menu_items` | Navigation |
| `themes`, `theme_settings` | Theme config |
| `templates`, `sections`, `blocks` | Builder content |
| `forms`, `form_submissions` | Custom forms |

### Billing & Platform

| Table | Purpose |
|-------|---------|
| `plans` | Subscription plans |
| `subscriptions` | Tenant subscription |
| `invoices`, `invoice_items` | Invoicing |
| `payment_methods` | Stored payment methods |
| `usage_records` | Metered usage |

### Integrations & System

| Table | Purpose |
|-------|---------|
| `webhooks`, `webhook_deliveries` | Webhook config + log |
| `api_keys` | API key registry |
| `oauth_apps`, `oauth_tokens` | App store auth |
| `audit_logs` | Append-only audit (partitioned monthly) |
| `feature_flags` | Per-tenant flag overrides |
| `notifications` | In-app notifications |

## 17.3 Tenant Isolation in DB

Every business table includes:

```sql
tenant_id UUID NOT NULL REFERENCES tenants(id),
INDEX idx_<table>_tenant (tenant_id),
-- Row-Level Security
ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON <table>
  USING (tenant_id = current_setting('app.tenant_id')::uuid);
```

At the start of each transaction:

```sql
SET LOCAL app.tenant_id = '<tenant-uuid>';
```

## 17.4 Indexing Strategy

| Pattern | Index |
|---------|-------|
| All FKs | B-tree |
| Hot listing queries (`store_id`, `status`, `created_at DESC`) | Composite |
| Search-friendly columns | `pg_trgm` or `GIN` |
| JSONB attribute lookups | `GIN` on the JSONB column |
| Full-text fallback | `tsvector` columns + GIN |

## 17.5 Partitioning

| Table | Partitioning |
|-------|--------------|
| `orders` | Hash by `tenant_id` (16 partitions) + range by month |
| `order_events` | Range by month |
| `audit_logs` | Range by month |
| `inventory_movements` | Hash by `tenant_id` |
| `webhook_deliveries` | Range by week |

## 17.6 Multi-Tenant Database Diagram

```mermaid
flowchart LR
    subgraph App["Application Layer"]
        REQ[HTTP Request]
        MW[Tenant Resolver Middleware]
        REQ --> MW
        MW --> SVC[Service]
        SVC --> REPO[Repository]
        REPO --> PRISMA[Prisma Client]
    end
    subgraph DB["PostgreSQL"]
        PRISMA --SET LOCAL app.tenant_id--> CONN[(Connection)]
        CONN --> RLS{RLS Policy}
        RLS -- match --> ROWS[Rows]
        RLS -- no match --> EMPTY[Empty Set]
    end
```

---

# 18. API Design

## 18.1 REST Structure

```
/api/v1/
  /auth/
    POST  /login
    POST  /signup
    POST  /forgot-password
    POST  /reset-password
    POST  /verify-email
    POST  /mfa/enable
    POST  /mfa/verify
    POST  /refresh
  /me/
    GET   /
    PATCH /
  /tenants/
    GET   /
    POST  /
    GET   /:id
    PATCH /:id
  /stores/
    GET   /
    POST  /
    GET   /:id
    PATCH /:id
    DELETE /:id
  /stores/:storeId/products
    GET   /
    POST  /
    GET   /:id
    PATCH /:id
    DELETE /:id
    POST  /bulk-import
  /stores/:storeId/orders
    GET   /
    POST  /draft
    GET   /:id
    POST  /:id/cancel
    POST  /:id/refund
    POST  /:id/fulfill
  /stores/:storeId/customers
  /stores/:storeId/collections
  /stores/:storeId/discounts
  /stores/:storeId/campaigns
  /stores/:storeId/pages
  /stores/:storeId/themes
  /stores/:storeId/webhooks
  /stores/:storeId/reports
  /admin/
    /tenants
    /plans
    /announcements
    /system
```

## 18.2 Versioning

- URL versioning: `/api/v1/`, `/api/v2/`.
- Minor changes (additive) within same major.
- Breaking changes → new major. Deprecation policy: 12 months minimum overlap with announcements 6 months in advance.

## 18.3 Authentication

| Method | Use case | Header |
|--------|----------|--------|
| JWT (Bearer) | User-facing UIs and SDKs | `Authorization: Bearer <jwt>` |
| API Key | Server-to-server integrations | `X-Api-Key: <key>` |
| OAuth 2.1 token | Third-party apps | `Authorization: Bearer <oauth-token>` |
| Webhook signature | Inbound webhooks | `X-OmsSaas-Signature: t=<ts>,v1=<hmac>` |

## 18.4 Response Format

```json
{
  "data": { "id": "...", "name": "..." },
  "meta": {
    "request_id": "req_01J9X...",
    "took_ms": 42
  },
  "errors": null
}
```

For lists:

```json
{
  "data": [ { ... }, { ... } ],
  "meta": {
    "request_id": "req_01J9X...",
    "page": {
      "cursor_next": "eyJpZCI6Ii4uLiJ9",
      "cursor_prev": null,
      "has_more": true,
      "limit": 50
    }
  }
}
```

## 18.5 Error Format

```json
{
  "data": null,
  "errors": [
    {
      "code": "VALIDATION_ERROR",
      "message": "Email is required",
      "field": "email",
      "trace_id": "0af7651916cd43dd8448eb211c80319c"
    }
  ]
}
```

Error code taxonomy:

| Code | HTTP | Meaning |
|------|------|---------|
| `VALIDATION_ERROR` | 400 | Bad input |
| `AUTH_REQUIRED` | 401 | Missing/invalid token |
| `FORBIDDEN` | 403 | Authenticated but unauthorized |
| `NOT_FOUND` | 404 | Resource missing |
| `CONFLICT` | 409 | State conflict (e.g., duplicate) |
| `UNPROCESSABLE` | 422 | Business rule violation |
| `RATE_LIMITED` | 429 | Throttled |
| `INTERNAL_ERROR` | 500 | Bug |
| `SERVICE_UNAVAILABLE` | 503 | Maintenance / downstream |

## 18.6 Pagination

- **Cursor-based** for public APIs (`?limit=50&cursor=...`).
- **Page-based** allowed for admin lists (`?page=2&per_page=25`).

## 18.7 Filtering, Sorting, Sparse Fields

- Filter: `?filter[status]=active&filter[price][gte]=100`.
- Sort: `?sort=-created_at,name` (minus = desc).
- Fields: `?fields=id,name,price`.
- Includes: `?include=variants,images`.

## 18.8 Request Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    participant C as Client (Admin/Store/App)
    participant CDN as CDN
    participant WAF as WAF
    participant GW as API Gateway
    participant AUTH as Auth Service
    participant API as NestJS API
    participant DB as PostgreSQL
    participant CACHE as Redis
    participant Q as BullMQ
    participant W as Worker

    C->>CDN: HTTPS request
    CDN->>WAF: pass-through
    WAF->>GW: forward
    GW->>AUTH: validate JWT
    AUTH-->>GW: tenant_id, user_id, perms
    GW->>API: forward with tenant context
    API->>CACHE: GET cached?
    alt cache hit
        CACHE-->>API: cached value
    else cache miss
        API->>DB: SET LOCAL app.tenant_id; SELECT ...
        DB-->>API: rows
        API->>CACHE: SET cached value
    end
    API-->>GW: 200 + JSON envelope
    API->>Q: enqueue side effects
    Q->>W: dispatch job
    W->>DB: writes / external calls
    GW-->>CDN: response
    CDN-->>C: response
```

---

# 19. Folder Structure

## 19.1 Monorepo Layout

```
omsaas/
├── apps/
│   ├── api/                           # NestJS modular monolith
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── common/                # Guards, interceptors, pipes
│   │   │   ├── config/                # Env loading, schema validation
│   │   │   ├── tenancy/               # Tenant resolver, RLS helpers
│   │   │   ├── modules/
│   │   │   │   ├── auth/
│   │   │   │   │   ├── auth.module.ts
│   │   │   │   │   ├── auth.controller.ts
│   │   │   │   │   ├── auth.service.ts
│   │   │   │   │   ├── auth.repository.ts
│   │   │   │   │   ├── dto/
│   │   │   │   │   ├── strategies/
│   │   │   │   │   ├── events/
│   │   │   │   │   └── tests/
│   │   │   │   ├── catalog/
│   │   │   │   ├── inventory/
│   │   │   │   ├── orders/
│   │   │   │   ├── payments/
│   │   │   │   ├── customers/
│   │   │   │   ├── marketing/
│   │   │   │   ├── cms/
│   │   │   │   ├── billing/
│   │   │   │   ├── webhooks/
│   │   │   │   ├── reports/
│   │   │   │   ├── integrations/
│   │   │   │   └── admin/
│   │   │   └── infrastructure/        # Prisma, Redis, S3, OpenSearch clients
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── migrations/
│   │   ├── test/
│   │   └── package.json
│   ├── admin/                          # Next.js merchant dashboard
│   │   ├── app/
│   │   │   ├── (auth)/
│   │   │   ├── (dashboard)/
│   │   │   │   ├── stores/
│   │   │   │   ├── products/
│   │   │   │   ├── orders/
│   │   │   │   ├── customers/
│   │   │   │   ├── marketing/
│   │   │   │   ├── reports/
│   │   │   │   └── settings/
│   │   │   └── api/                    # Next.js route handlers (BFF only)
│   │   ├── components/
│   │   ├── lib/
│   │   └── package.json
│   ├── storefront/                     # Default storefront template (Next.js)
│   │   ├── app/
│   │   ├── themes/
│   │   ├── components/
│   │   └── package.json
│   ├── super-admin/                    # Platform operator dashboard
│   └── worker/                         # BullMQ workers (NestJS)
│       └── src/
│           ├── main.ts
│           └── processors/
├── packages/
│   ├── shared-types/                   # Zod schemas, generated DTOs
│   ├── sdk/                            # Generated TS SDK
│   ├── ui/                             # Shared Shadcn-based components
│   ├── config/                         # eslint, tsconfig, tailwind presets
│   ├── utils/
│   └── theme-kit/                      # Theme dev kit (for partners)
├── infra/
│   ├── terraform/
│   │   ├── modules/
│   │   ├── envs/
│   │   │   ├── dev/
│   │   │   ├── staging/
│   │   │   └── production/
│   │   └── README.md
│   ├── helm/
│   │   ├── api/
│   │   ├── worker/
│   │   ├── admin/
│   │   └── storefront/
│   ├── docker/
│   │   ├── api.Dockerfile
│   │   ├── admin.Dockerfile
│   │   ├── storefront.Dockerfile
│   │   └── worker.Dockerfile
│   └── kubernetes/
│       └── manifests/
├── scripts/
│   ├── seed.ts
│   ├── migrate.sh
│   ├── load-test.k6.js
│   └── tenant-purge.ts
├── docs/
│   ├── adr/
│   ├── api/                            # OpenAPI specs
│   ├── runbooks/
│   ├── onboarding.md
│   └── env.md
├── .github/
│   └── workflows/
│       ├── ci.yml
│       ├── deploy-staging.yml
│       ├── deploy-production.yml
│       └── security-scan.yml
├── .claude/
│   └── CLAUDE.md
├── plan/
│   └── omssaasplan.md
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── README.md
```

## 19.2 Module Internal Structure (Example: `catalog`)

```
modules/catalog/
├── catalog.module.ts
├── controllers/
│   ├── product.controller.ts
│   ├── collection.controller.ts
│   └── category.controller.ts
├── services/
│   ├── product.service.ts
│   ├── product-import.service.ts
│   └── search-indexer.service.ts
├── repositories/
│   ├── product.repository.ts
│   └── collection.repository.ts
├── dto/
│   ├── create-product.dto.ts
│   └── update-product.dto.ts
├── events/
│   ├── product-created.event.ts
│   └── handlers/
│       └── reindex-on-product-update.handler.ts
├── README.md
└── tests/
    ├── product.service.spec.ts
    └── product.e2e-spec.ts
```

---

# 20. Development Roadmap

> Durations assume a team of 12 engineers (6 backend, 3 frontend, 2 DevOps, 1 QA), 2 designers, 1 PM, and an architect. Adjust proportionally.

## Phase 1 — Authentication & Foundations

- **Duration:** 6 weeks
- **Objectives:** Stand up the monorepo, CI/CD, auth, identity, tenant resolver, RLS, base admin shell.
- **Deliverables:**
  - Monorepo skeleton with Turborepo + pnpm.
  - NestJS API with `auth`, `users`, `tenants` modules.
  - Prisma schema + migrations; RLS policies.
  - Next.js admin shell with login, signup, 2FA, password reset.
  - Email verification flow (Postmark).
  - OAuth (Google) integration.
  - CI pipeline (lint, type-check, unit, integration).
  - Dev/staging environments on AWS via Terraform.
- **Risks:** RLS misconfiguration leaking data → mitigated by automated cross-tenant tests.
- **Dependencies:** AWS account, domain, Postmark account, hCaptcha keys.
- **Acceptance Criteria:**
  - Two test tenants cannot read each other's data via API or DB.
  - 100% E2E coverage on the auth journey.
  - Lint, type-check, tests green on every PR.

## Phase 2 — Tenant & Store Management

- **Duration:** 5 weeks
- **Objectives:** Multi-store per tenant, store lifecycle, settings (currency, timezone, taxes, shipping), team & permissions.
- **Deliverables:**
  - Stores CRUD, store switcher in admin.
  - Custom domain + SSL provisioning (ACME).
  - Team invites with roles.
  - Permission system (RBAC + custom roles).
  - Store-level settings (timezone, currency, languages, taxes, shipping zones).
  - Super-admin: tenant list, view, suspend.
- **Risks:** Domain SSL provisioning races → use ACME challenge tokens + retries.
- **Dependencies:** Phase 1.
- **Acceptance Criteria:**
  - A merchant can create 5 stores, invite team members, configure settings, and switch context.
  - Custom domain `example.com` provisions SSL and routes traffic within 5 minutes.

## Phase 3 — Products & Catalog

- **Duration:** 8 weeks
- **Objectives:** Full product, variant, inventory, media, categorization, search.
- **Deliverables:**
  - Products, variants, options, attributes, media (with S3 + CDN + transforms).
  - Collections (manual + smart), categories, tags, brands.
  - Bulk import/export (CSV) with async workers.
  - OpenSearch indexing pipeline; product search API.
  - Inventory levels per location; movements ledger.
  - Admin UI for catalog.
- **Risks:** Image-processing CPU spikes → autoscale image worker; throttle uploads.
- **Dependencies:** Phase 2.
- **Acceptance Criteria:**
  - Import 10,000 products in < 5 minutes.
  - Search returns < 200ms p95.
  - Product detail page loads < 1s on storefront.

## Phase 4 — Orders & Fulfillment

- **Duration:** 8 weeks
- **Objectives:** Cart, checkout, order lifecycle, fulfillment, returns/refunds, abandoned cart.
- **Deliverables:**
  - Cart service, checkout flow on storefront.
  - Order state machine + event timeline.
  - Draft orders (admin).
  - Abandoned cart detection + recovery emails.
  - Fulfillments (manual + via integration in Phase 8).
  - Returns / RMA workflow.
  - PDF invoices, packing slips.
- **Risks:** Tax & shipping calc bugs → comprehensive snapshot tests.
- **Dependencies:** Phase 3.
- **Acceptance Criteria:**
  - End-to-end order: cart → checkout → paid → fulfilled → delivered with all events.
  - Abandoned cart conversion measurable in reports.

## Phase 5 — Payments & Billing

- **Duration:** 6 weeks
- **Objectives:** Payment gateway integration, subscription billing, dunning.
- **Deliverables:**
  - Payment gateway abstraction; Stripe, Razorpay, PayPal adapters.
  - Subscription billing for the SaaS itself (Stripe Billing or self-managed).
  - Plan management, trial, upgrades/downgrades.
  - Dunning emails + suspension flow.
  - Tax-compliant invoices.
- **Risks:** PCI scope creep → never touch raw card data; tokenization only.
- **Dependencies:** Phase 4.
- **Acceptance Criteria:**
  - End-to-end purchase via Stripe in test mode (with 3DS).
  - Tenant on trial converts to paid; failed payment triggers correct dunning.

## Phase 6 — CMS & Theme Builder

- **Duration:** 10 weeks
- **Objectives:** Pages, blogs, menus, theme architecture, drag-and-drop builder.
- **Deliverables:**
  - Page & blog post CRUD with rich editor.
  - Menu/navigation builder.
  - Theme registry; theme installer.
  - Drag-and-drop section editor (live preview).
  - 3 starter themes (Minimal, Modern, Bold).
- **Risks:** Builder complexity → ship MVP with limited section types; expand iteratively.
- **Dependencies:** Phase 3, Phase 4.
- **Acceptance Criteria:**
  - Merchant can change theme, edit homepage sections, publish in < 5 minutes.
  - Theme changes do not break storefront performance budgets.

## Phase 7 — Reports & Analytics

- **Duration:** 5 weeks
- **Objectives:** Sales, customers, inventory, traffic reports; real-time dashboard.
- **Deliverables:**
  - Reporting service with materialized views.
  - Real-time WebSocket dashboard.
  - Cohort retention, LTV/CAC, conversion funnels.
  - CSV exports.
- **Risks:** Heavy aggregations slowing the primary DB → use read replicas and pre-aggregated tables.
- **Dependencies:** Phase 4, Phase 5.
- **Acceptance Criteria:**
  - Reports load < 2s for stores with 100K orders/year.
  - Real-time dashboard updates within 5s of an event.

## Phase 8 — Integrations & Marketing

- **Duration:** 8 weeks
- **Objectives:** Shipping carriers, email/SMS/WhatsApp, ERPs, social pixels, marketing tools, webhooks, public API/SDK.
- **Deliverables:**
  - Shipping carrier integrations (Shiprocket, Delhivery, FedEx).
  - Email/SMS/WhatsApp providers via abstracted interfaces.
  - Marketing tools: discounts (auto + code), campaigns, abandoned cart, popups.
  - Social pixels (GA4, Meta, TikTok).
  - Outbound webhooks + delivery dashboard.
  - Public REST API + OpenAPI; auto-generated TS SDK.
  - OAuth 2.1 app store scaffolding.
- **Risks:** Carrier API instability → circuit breakers + cached rates.
- **Dependencies:** Phase 4, Phase 5.
- **Acceptance Criteria:**
  - A merchant can ship via Shiprocket end-to-end.
  - A test app can authenticate via OAuth and read/write products.

## Phase 9 — Scaling, Hardening, Headless

- **Duration:** 8 weeks
- **Objectives:** Performance, multi-region readiness, headless storefront SDK, microservice extraction of hot paths.
- **Deliverables:**
  - Storefront API extracted as separate service.
  - Search service extracted.
  - Read replicas + CQRS for hot endpoints.
  - PgBouncer + tuned connection pools.
  - CDN tuning + ISR strategies.
  - Headless React SDK + GraphQL endpoint.
  - SOC 2 Type 1 readiness audit.
  - Load test: 10K RPS sustained.
- **Risks:** Premature extraction → only extract proven hotspots with metrics.
- **Dependencies:** Phases 1–8.
- **Acceptance Criteria:**
  - 10K RPS sustained at < 200ms p95.
  - Cross-region failover within 5 minutes.

## Phase 10 — Production Release

- **Duration:** 4 weeks
- **Objectives:** Public launch, marketing site, onboarding, support tooling, observability polish.
- **Deliverables:**
  - Public marketing site.
  - In-app onboarding (checklist, sample data).
  - Support tooling (impersonation, ticketing).
  - Status page (Statuspage.io or built-in).
  - PagerDuty rotations + on-call runbooks.
  - Public docs site (Docusaurus / Mintlify).
- **Risks:** Launch-day overload → soft launch + invite ramp.
- **Dependencies:** Phase 9.
- **Acceptance Criteria:**
  - 99.9% uptime in 30 days post-launch.
  - First 100 paying merchants onboarded without P0 incidents.

## Roadmap Gantt

```mermaid
gantt
    title OMS SaaS — 10 Phase Roadmap
    dateFormat  YYYY-MM-DD
    section Foundations
    P1 Auth & Foundations           :p1, 2026-01-01, 42d
    P2 Tenant & Store               :p2, after p1, 35d
    section Commerce Core
    P3 Catalog                      :p3, after p2, 56d
    P4 Orders & Fulfillment         :p4, after p3, 56d
    P5 Payments & Billing           :p5, after p4, 42d
    section Experience
    P6 CMS & Theme Builder          :p6, after p4, 70d
    P7 Reports & Analytics          :p7, after p5, 35d
    P8 Integrations & Marketing     :p8, after p6, 56d
    section Scale & Launch
    P9 Scaling & Headless           :p9, after p8, 56d
    P10 Production Release          :p10, after p9, 28d
```

---

# 21. Future Features

## 21.1 AI-Native

| Feature | Description | Phase |
|---------|-------------|-------|
| **AI Product Description** | Generate copy from images and key attributes. Bulk + on-demand. | 12 mo |
| **AI SEO** | Auto-generate meta titles, descriptions, schema markup, alt-text. | 12 mo |
| **AI Chatbot** | On-store assistant trained on the merchant's catalog & FAQs. | 12 mo |
| **AI Customer Support** | Triage tickets, draft replies, hand off to human. | 18 mo |
| **AI Analytics** | Natural-language queries over store data ("Why did sales drop last week?"). | 18 mo |
| **AI Personalization** | Per-visitor product recommendations & landing pages. | 24 mo |
| **AI Pricing** | Dynamic pricing recommendations based on demand & competition. | 24 mo |

## 21.2 Ecosystem

| Feature | Description |
|---------|-------------|
| **Marketplace** | Multi-vendor: merchants host third-party sellers (Etsy/Amazon-style). |
| **Plugin / App Store** | Third-party developers ship apps; revenue share. |
| **Theme Marketplace** | Designers ship paid themes. |

## 21.3 Commerce Surfaces

| Feature | Description |
|---------|-------------|
| **POS** | iOS/Android app; barcode scan; receipts; inventory sync. |
| **B2B / Wholesale** | Net-terms, customer-specific pricing, quote workflow, tax exemption. |
| **Mobile App for Customers** | White-labeled mobile app per merchant. |
| **Headless Commerce** | First-class GraphQL/REST + React/Vue/Swift/Kotlin SDKs. |
| **Marketplace Seller System** | Onboarding, payouts, ratings for third-party sellers. |
| **Live Shopping** | Live video + cart integration. |
| **Subscriptions** | Recurring orders, subscribe-and-save. |
| **PWA Storefront** | Installable, offline-capable storefront experience as a default theme option. |

> **All items in 21.4 – 21.7 below are EXPLICITLY out of scope for Phases 1–10 (the current build).**
> They are recorded here so the architecture, database, and APIs we build now do not paint us into a corner. Each item lists the *seam* it will hook into when we eventually build it.

## 21.4 Additional Commerce Models (Future)

The current build is **B2C-first with B2B/Wholesale as a near-term add-on (Section 21.3)**. The models below extend the platform into adjacent verticals. They are *not* in the current roadmap.

| Model | Description | Future Phase | Seam in Current Design |
|-------|-------------|--------------|------------------------|
| **Hyperlocal** | Zone/pincode-based delivery, time-slot booking, rider/agent app, distance-based pricing. | 18–24 mo | Shipping zones (Sec 3.8) extend to delivery zones; orders model can carry `delivery_slot` + `agent_id`; new `riders` and `delivery_zones` tables. |
| **Affiliate** | Affiliates earn commission for driving sales via tracking links. | 12–18 mo | Reuses existing `referrals` table + adds `affiliate_accounts`, `affiliate_links`, `affiliate_commissions`, payout pipeline. |
| **B2B2C** | Brand sells to distributors who sell to end consumers, with per-tier visibility. | 18–24 mo | Tenant model already supports multi-store; add `customer_tiers`, tier-scoped pricing, and tier-scoped catalogs. |
| **Distributor / Dealer Network** | Multi-tier distribution with assigned territories and dealer-specific pricing. | 18–24 mo | Builds on B2B; introduces `territories`, `dealer_assignments`, dealer-portal app. |
| **Service Marketplace** | Sell *services* (bookings, appointments) instead of (or alongside) goods. | 24+ mo | Catalog gets a `product_type = service` variant; new `service_slots`, `bookings`, `providers` tables; checkout adapts to time-slot reservation. |
| **Multi-Vendor Marketplace** | Already listed in 21.2 — restated here as a "commerce model" for clarity. | 18–24 mo | Vendor onboarding, payout splits, vendor portal, commission engine. |

**Design implication for the current build:** the `orders`, `products`, `customers`, and `shipping` modules must keep their schemas **extensible** (JSONB metadata fields, polymorphic line-item types) so these models can be layered on without breaking changes.

## 21.5 Conversational & Omnichannel Commerce (Future)

| Feature | Description | Future Phase | Seam in Current Design |
|---------|-------------|--------------|------------------------|
| **WhatsApp Commerce** | Customers browse, add to cart, and check out *inside* WhatsApp (not just notifications). | 12–18 mo | The WhatsApp integration already planned for notifications (Sec 11.3) extends with WhatsApp Business catalog sync, interactive messages, and a WhatsApp-checkout flow. |
| **Voice Commerce** | Multilingual voice shopping via Alexa/Google Assistant or a built-in voice agent on the storefront. | 24+ mo | New voice gateway service; reuses cart & checkout APIs; speech-to-intent layer on top of LLM. |
| **Unified Conversation Dashboard** | Single inbox where merchant sees AI bot, WhatsApp, voice, SMS, email, and live chat threads. | 18–24 mo | New `conversations` and `messages` tables; integrations write to a common schema; admin UI subscribes via WebSocket. |
| **SMS Conversational Commerce** | Two-way SMS commerce for emerging markets. | 18–24 mo | Reuses SMS integration (Sec 11.3) + intent parser. |
| **In-App Chat Commerce** | Storefront-embedded chat that can transact (price quote → cart → pay). | 18 mo | Powered by AI Chatbot (Sec 21.1) + cart APIs. |

## 21.6 Advanced AI Tooling (Future)

These extend the AI features in Section 21.1.

| Feature | Description | Future Phase | Seam in Current Design |
|---------|-------------|--------------|------------------------|
| **AI Magic Edit (Images)** | Background removal, model swap, scene generation, batch enhancement for product images. | 12–18 mo | Plugs into the image-processing worker (Sec 16.7); outputs versioned media assets. |
| **AI Auto-Cataloging** | Bulk image → product attributes + description + categorization. | 12–18 mo | Background job in `import` queue; writes to `products`, `attributes`, `product_media`. |
| **Agentic AI Shopping Assistant** | Goal-driven assistant ("find me a gift under ₹2000 for a 30-year-old man") that can browse, compare, and place orders. | 18–24 mo | Tool-using LLM agent calling our public APIs with scoped customer tokens. |
| **Industry-Specific AI Assistants** | Vertical packs (fashion sizing, electronics specs, grocery substitutions, beauty match). | 24+ mo | Configurable prompt + RAG packs per vertical. |
| **AI Merchandising** | Auto-arrange collection grids, hero banners, and homepage sections based on real-time conversion data. | 24+ mo | Reads from analytics service; writes via theme builder API. |
| **AI Fraud & Risk Scoring** | Per-order risk score using device, IP, behavior, and historical signals. | 18–24 mo | New risk-scoring service consumed by checkout + payment modules. |

## 21.7 Storefront & Fulfillment Evolution (Future)

| Feature | Description | Future Phase | Seam in Current Design |
|---------|-------------|--------------|------------------------|
| **PWA Storefront** | Installable, push-enabled, offline-capable storefront. | 12–18 mo | Default Next.js theme adds service worker + manifest; cart persists offline. |
| **Cross-Border Fulfillment** | Multi-warehouse routing across countries, duty/tax calculation at checkout (DDP), customs documentation. | 18–24 mo | Extends inventory locations across regions; tax engine integrates Avalara/Zonos; new `customs_documents` table. |
| **Buy Online, Pick Up In Store (BOPIS)** | Reserve online, collect in store. | 12–18 mo | Inventory locations already support stores; checkout adds `fulfillment_method = pickup`. |
| **Same-Day / Scheduled Delivery** | Time-slot delivery with carrier integration. | 18 mo | Hyperlocal model (21.4) extends this. |
| **Returns Portal (Self-Service)** | Branded portal for customers to initiate returns, print labels, track refunds. | 12–18 mo | Returns workflow (Sec 6.6) already exists; UI surface added. |
| **Headless SDKs (Mobile)** | Swift and Kotlin SDKs for native mobile storefronts. | 18 mo | Generated from OpenAPI + GraphQL schema (Sec 18). |

## 21.8 Future-Features Summary (At a Glance)

```mermaid
mindmap
  root((Future<br/>Roadmap))
    AI Native
      Product Description
      SEO
      Chatbot
      Customer Support
      Analytics
      Personalization
      Pricing
      Magic Edit
      Auto-Cataloging
      Agentic Assistant
      Fraud Scoring
    Commerce Models
      Hyperlocal
      Affiliate
      B2B2C
      Distributor Network
      Service Marketplace
      Multi-Vendor Marketplace
    Conversational
      WhatsApp Commerce
      Voice Commerce
      Unified Inbox
      SMS Commerce
      In-App Chat
    Surfaces
      POS
      Mobile App
      PWA
      Headless SDKs
      Live Shopping
    Fulfillment
      Cross-Border
      BOPIS
      Same-Day
      Returns Portal
    Ecosystem
      App Marketplace
      Theme Marketplace
      Plugin Store
```

## 21.9 Out-of-Scope Confirmation

For absolute clarity on the **current** build (Phases 1–10):

- ✅ **In current scope:** everything in Sections 1–20 (B2C SaaS, multi-tenant, multi-store, catalog, orders, payments, CMS, reports, integrations, public APIs, basic AI hooks).
- ❌ **NOT in current scope (deferred to future phases):** everything in Sections 21.4 – 21.7. Engineers should not implement any of these in Phases 1–10; PMs should not promise them in launch marketing.

The job of the current build is to make these *possible later* without rework — via extensible schemas, event-driven architecture, API-first design, and a modular monolith that can be split when a future module demands it.

---

# 22. Recommended Tech Stack

| Layer | Tool | Why |
|-------|------|-----|
| Runtime | Node.js 20 LTS | Mature, vast ecosystem, async-friendly. |
| Language | TypeScript 5.x | Type safety at scale. |
| Backend Framework | NestJS 10 | Modular, opinionated, DI, decorators, easy to grow into microservices. |
| ORM | Prisma 5 | Type-safe, migration-first, great DX. |
| RDBMS | PostgreSQL 16 | Battle-tested, RLS, JSONB, partitioning, GIN, FTS. |
| Cache / Queue | Redis 7 | Sessions, hot reads, BullMQ backend. |
| Job Queue | BullMQ | Mature, Redis-native, schedules + priorities. |
| Search | OpenSearch 2.x | Open, scalable, ELK-compatible. |
| Object Storage | S3 (AWS) / MinIO (dev) | Cheap, durable, signed URLs. |
| Frontend | Next.js 14 + React 18 | SSR/ISR, RSC, large community. |
| Styling | Tailwind CSS 3 | Utility-first, fast iteration. |
| UI Library | Shadcn UI (Radix) | Accessible, customizable, owns the code. |
| Containers | Docker | Standard. |
| Orchestration | Kubernetes (EKS) | Industry standard, scalable. |
| CI/CD | GitHub Actions | Tight repo integration. |
| IaC | Terraform | Multi-cloud, mature. |
| Monitoring | Prometheus + Grafana | Open, integrates with K8s. |
| Logging | ELK (OpenSearch flavor) | Familiar, queryable. |
| Tracing | OpenTelemetry → Tempo | Open standard. |
| Errors | Sentry | Excellent UX. |
| Hosting | AWS (EKS, RDS, ElastiCache, S3, CloudFront) | Compliance, breadth. |

---

# 23. Milestones

## 23.1 3-Month Milestone

- Monorepo + CI/CD live.
- Auth, tenant, store management complete (Phase 1 + 2).
- Internal dogfooding: team can create stores, invite members, configure settings.

## 23.2 6-Month Milestone

- Catalog + Orders complete (Phase 3 + 4).
- Closed beta with 50 hand-picked merchants.
- Storefront live with default theme.

## 23.3 12-Month Milestone

- Payments, CMS/Theme Builder, Reports, Integrations complete (Phase 5–8).
- Open beta with 5,000 merchants.
- App marketplace v1 launched (10 partner apps).
- Public REST API + SDK.
- $2M ARR.

## 23.4 24-Month Milestone

- Scaling complete (Phase 9 + 10): 100K merchants, multi-region, SOC 2 Type II.
- AI features GA (product descriptions, SEO, chatbot).
- POS launched.
- B2B / Wholesale launched.
- $15M+ ARR.

## 23.5 Milestone Diagram

```mermaid
timeline
    title OMS SaaS Roadmap
    section 3 Months
      Foundation : Auth, Tenants, Stores
    section 6 Months
      Commerce MVP : Catalog, Orders, Closed Beta
    section 12 Months
      GA Launch : Payments, CMS, Reports, Integrations, Open Beta, $2M ARR
    section 24 Months
      Scale : 100K Merchants, AI, POS, B2B, SOC 2 II, $15M+ ARR
```

---

# 24. Engineering Best Practices

## 24.1 Code Review

- Every PR requires at least 2 approvals (one must be a senior).
- Architectural changes require an ADR + architect review.
- Reviewers check: correctness, tests, security, performance, docs, naming, observability.
- Use suggestion comments for trivial nits.
- Reviews completed within 1 business day (SLA).

## 24.2 Testing

- **Unit tests:** required for all services and business logic.
- **Integration tests:** required for all repositories and event handlers; run against real Postgres + Redis via Testcontainers.
- **E2E tests:** required for critical user journeys; run on every PR (Playwright).
- **Contract tests (Pact):** required for any public API; verifies provider/consumer compatibility.
- **Load tests (k6):** run on every release candidate to staging.
- **Cross-tenant isolation tests:** explicit tests for every repository.

## 24.3 Documentation

- README at every app + package + module.
- ADRs for non-trivial design decisions.
- OpenAPI for all public endpoints, generated from code.
- Runbooks for every on-call alert.
- Onboarding guide that a new engineer can follow to ship within 2 days.

## 24.4 Branch Strategy

- Trunk-based with short-lived branches.
- Feature flags for incomplete features merged to main.
- Hotfix branches off `main` for production fixes.
- Release branches (`release/v1.4.x`) only if hotfix patches required after release.

## 24.5 Release Strategy

- Cadence: continuous to staging; weekly to production (with hotfix as needed).
- Blue/green for API; rolling for workers; canary for storefront.
- Release notes auto-generated from Conventional Commits.
- Feature flags retired within 30 days of full rollout.
- Post-mortems within 5 business days of any P0/P1 incident.

## 24.6 Performance Optimization

| Lever | Practice |
|-------|----------|
| DB | EXPLAIN ANALYZE on every new query path; no N+1; index every FK. |
| Cache | Read-through cache for hot reads; event-driven invalidation. |
| CDN | ISR for product/category pages; long-cache static assets with hashed filenames. |
| Frontend | Code-split per route; lazy-load below-the-fold; image optimization. |
| API | Pagination defaults; sparse fieldsets; gzip/brotli compression. |
| Workers | Idempotent jobs; batch small jobs; backoff on failures. |
| Bundles | Bundle analyzer in CI; budgets enforced (admin < 250KB gzipped per route). |

## 24.7 Security Checklist

- [ ] All inputs validated with Zod / class-validator.
- [ ] All DB queries parameterized (Prisma).
- [ ] Tenant scoping verified at three layers.
- [ ] No secrets in code, env files, or logs.
- [ ] 2FA required for privileged roles.
- [ ] CSP, HSTS, X-Frame-Options, X-Content-Type-Options headers set.
- [ ] CSRF tokens on cookie-auth admin endpoints.
- [ ] Rate limiting on all public endpoints.
- [ ] Audit log entry for every privileged action.
- [ ] Dependency vulnerabilities triaged within 7 days (Snyk).
- [ ] Penetration test annually + before any major launch.
- [ ] Incident response plan documented and rehearsed quarterly.

## 24.8 Observability Checklist

- [ ] Structured JSON logs with `trace_id`, `tenant_id`, `user_id`.
- [ ] RED metrics (Rate, Errors, Duration) per endpoint.
- [ ] USE metrics (Utilization, Saturation, Errors) per resource.
- [ ] Business KPIs in Grafana (orders/min, GMV, signups).
- [ ] SLOs and error budgets per service.
- [ ] Alerts route to PagerDuty with runbook links.
- [ ] Distributed traces sampled at 10% (100% for errors).

---

## Appendix A — Glossary

| Term | Meaning |
|------|---------|
| **Tenant** | A merchant organization (can own multiple stores). |
| **Store** | A storefront with its own catalog, customers, theme. |
| **GMV** | Gross Merchandise Value. |
| **RLS** | Row-Level Security (PostgreSQL). |
| **ABAC** | Attribute-Based Access Control. |
| **ISR** | Incremental Static Regeneration (Next.js). |
| **ADR** | Architecture Decision Record. |
| **PITR** | Point-In-Time Recovery. |
| **SLO** | Service Level Objective. |
| **Idempotency Key** | Client-supplied key ensuring a request is applied at most once. |

## Appendix B — ADR Template

```markdown
# ADR-NNNN: <Title>

- **Status:** Proposed | Accepted | Deprecated | Superseded
- **Date:** YYYY-MM-DD
- **Authors:** ...

## Context
What is the problem? Why now?

## Decision
What did we decide?

## Consequences
Positive, negative, neutral.

## Alternatives Considered
What else did we evaluate and why was it rejected?
```

## Appendix C — Reference SLOs

| Service | SLI | SLO |
|---------|-----|-----|
| API | Availability | 99.95% / 30 days |
| API | p95 latency | < 200ms read, < 500ms write |
| Storefront | TTFB | < 200ms |
| Storefront | Availability | 99.99% / 30 days |
| Workers | Job completion (p95) | < 60s |
| Search | p95 latency | < 200ms |

---

*End of Master Plan v1.0. This document is a living artifact — update as decisions evolve and as new ADRs are accepted.*
