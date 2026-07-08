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

## Phase 11 — Theme Marketplace & Storefront

- **Duration:** 8 weeks
- **Objectives:** Give merchants a gallery of built-in themes they can install, customize, and publish to create their customer-facing storefront — without writing a single line of code.
- **Dependencies:** Phase 6 (CMS + ThemeSettings), Phase 9 (Headless Storefront API).
- **Risks:** Storefront ISR cache invalidation complexity → use tag-based revalidation via Next.js `revalidateTag`. Customization iframe preview latency → debounce edits and stream CSS variable updates.

### 11.1 What gets built

#### A. Theme Registry (DB + API)

Two new tables:

**`themes`** — platform-level theme catalog (super-admin managed):
```
id, slug (unique, e.g. "minimal"), name, description,
thumbnail_url, preview_url (live demo link),
version, config_schema (JSONB — declares all customizable fields + defaults),
is_default (ships pre-seeded), is_active, created_at, updated_at
```

**`store_themes`** — per-store theme installations:
```
id, store_id, tenant_id, theme_id,
is_active (only one true per store at a time),
customizations (JSONB — overrides for config_schema fields),
installed_at, published_at (when customizations last went live)
```

RLS on `store_themes` (tenant-scoped). No RLS on `themes` (platform-global, read by all).

#### B. Theme Registry API endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/themes` | List all active themes — public, no auth |
| GET | `/api/v1/themes/:id` | Theme detail + full `config_schema` |
| POST | `/api/v1/admin/themes` | Super-admin: create/seed a theme |
| PATCH | `/api/v1/admin/themes/:id` | Super-admin: update theme metadata |

#### C. Store Theme Management API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/stores/:id/themes` | List installed themes for store |
| POST | `/api/v1/stores/:id/themes/:themeId/install` | Install a theme |
| POST | `/api/v1/stores/:id/themes/:themeId/activate` | Set as active theme |
| GET | `/api/v1/stores/:id/themes/active` | Active theme + current customizations |
| PATCH | `/api/v1/stores/:id/themes/active/customize` | Save draft customizations |
| POST | `/api/v1/stores/:id/themes/active/publish` | Publish draft → live storefront |
| DELETE | `/api/v1/stores/:id/themes/:themeId` | Uninstall a non-active theme |

The `customize` endpoint saves to `store_themes.customizations` without publishing (draft mode). The `publish` endpoint copies the draft to a `published_customizations` field and stamps `published_at`, which is what the live storefront reads.

#### D. 3 Built-in Default Themes (seeded at migration)

| Slug | Name | Aesthetic | Best for |
|------|------|-----------|----------|
| `minimal` | Minimal | White/black, whitespace-heavy, clean sans-serif | Tech, beauty, jewelry |
| `bold` | Bold | Full-width hero, vibrant accent color, large CTAs | Fashion, lifestyle brands |
| `classic` | Classic | Traditional grid, sidebar filters, breadcrumbs | General merchandise, multi-category |

Each theme ships with a `config_schema` that declares every customizable setting and its default value:

```json
{
  "colors": {
    "primary":    { "type": "color", "default": "#111111", "label": "Primary" },
    "accent":     { "type": "color", "default": "#3b82f6", "label": "Accent" },
    "background": { "type": "color", "default": "#ffffff", "label": "Background" },
    "text":       { "type": "color", "default": "#111111", "label": "Body text" }
  },
  "typography": {
    "heading_font": { "type": "font",   "default": "Inter",  "label": "Heading font" },
    "body_font":    { "type": "font",   "default": "Inter",  "label": "Body font" },
    "base_size":    { "type": "select", "default": "16px",   "options": ["14px","16px","18px"] }
  },
  "layout": {
    "max_width":            { "type": "select", "default": "1280px", "options": ["1024px","1280px","1440px","full"] },
    "header_style":         { "type": "select", "default": "sticky", "options": ["sticky","static","transparent"] },
    "product_grid_columns": { "type": "select", "default": "3",      "options": ["2","3","4"] },
    "show_breadcrumbs":     { "type": "boolean","default": true }
  },
  "content": {
    "hero_title":       { "type": "text", "default": "Welcome to our store" },
    "hero_subtitle":    { "type": "text", "default": "Discover our latest collection" },
    "hero_button_text": { "type": "text", "default": "Shop Now" }
  }
}
```

The storefront converts these to CSS custom properties at render time: `--color-primary`, `--font-heading`, etc.

#### E. Storefront App — `apps/storefront/` (new package)

A new Next.js 14 App Router application, port `:3001`.

**Route map:**

| Route | Page | Data source |
|-------|------|-------------|
| `/` | Homepage: hero, featured collections, top products | Headless API + active theme |
| `/products` | Product listing: filter by category/brand, sort | `/storefront/v1/:handle/products` |
| `/products/[handle]` | PDP: images, title, price, variants, add to cart | `/storefront/v1/:handle/products/:handle` |
| `/collections/[handle]` | Collection grid | `/storefront/v1/:handle/collections/:handle/products` |
| `/cart` | Cart drawer/page | Client-side cart state (localStorage + API) |
| `/checkout` | Address → Shipping → Payment (Stripe Elements) | Orders + Payments API |
| `/pages/[handle]` | CMS static pages | `/storefront/v1/:handle/pages` |
| `/blogs` | Blog post listing | `/storefront/v1/:handle/blog-posts` |
| `/blogs/[handle]` | Blog post detail | CMS API |
| `/order-confirmation` | Post-checkout thank-you page | Order API |

**Storefront rendering pipeline:**
1. Resolve store by handle (from URL path prefix or subdomain)
2. Fetch active theme + published customizations
3. Generate CSS variables from customizations → inject into `<style>` tag
4. ISR: product/collection pages revalidate every 60s or on `revalidateTag('catalog')`
5. Static page content revalidates on publish events from CMS

**Store URL scheme:**
- Path-based (MVP): `localhost:3001/<store-handle>/` → resolves store from URL segment
- Subdomain (future): `<store-handle>.yoursaas.com` → resolved at CDN/API Gateway

#### F. Theme Customization Editor (Admin UI)

New page: `/stores/:id/themes`

**Theme Gallery tab:**
- Grid of theme cards (thumbnail + name + description + "Install" / "Active" badge)
- Clicking "Install" calls the install endpoint then shows "Activate" button
- One-click "Activate" sets the theme as active

**Customize tab** (visible once a theme is active):
- Left panel: categorized settings (Colors / Typography / Layout / Content) rendered from `config_schema`
  - Color fields → `<input type="color">`
  - Font fields → select dropdown (Google Fonts list)
  - Select fields → dropdown
  - Boolean fields → toggle
  - Text fields → `<input type="text">`
- Right panel: `<iframe src="http://localhost:3001/<handle>?preview=true&draft=true">` — live preview
- "Save Draft" → `PATCH /stores/:id/themes/active/customize`
- "Publish" → `POST /stores/:id/themes/active/publish` (goes live immediately)
- Preview refreshes on each Save Draft via `postMessage` to the iframe (injects updated CSS variables without full reload)

#### G. SDK additions

New methods on `OmsaasClient`:
- `listThemes()` — public theme catalog
- `listStoreThemes(storeId)` — installed themes
- `installTheme(storeId, themeId)` — install
- `activateTheme(storeId, themeId)` — activate
- `getActiveTheme(storeId)` — active theme + customizations
- `saveThemeCustomizations(storeId, customizations)` — draft save
- `publishThemeCustomizations(storeId)` — publish

New types in `@omsaas/shared-types`:
- `Theme`, `StoreTheme`, `ThemeCustomizations`, `ThemeConfigSchema`

### 11.2 Acceptance Criteria

- Merchant can browse the theme gallery, install and activate a theme in under 3 clicks.
- Customization editor shows a live preview that reflects color/font changes within 500ms of interaction.
- "Publish" makes changes visible on the public storefront within 5 seconds.
- Storefront homepage loads in < 1s (ISR cached, CDN hit).
- Cart → checkout → Stripe payment → order confirmation works end-to-end in test mode.
- All 3 built-in themes render correctly across mobile (375px), tablet (768px), and desktop (1280px).
- Storefront public API endpoints respond in < 200ms (cache warm).
- Changing a theme does not lose previously saved customizations for the old theme (each `store_theme` row preserves its own `customizations`).

### 11.3 Build order

1. **Migration** — add `themes` and `store_themes` tables + seed 3 default themes
2. **Themes API module** — registry endpoints (admin) + store theme management endpoints
3. **Storefront app scaffold** — `apps/storefront/` Next.js 14, base layout, CSS variable system, theme resolver
4. **Storefront pages** — home → PLP → PDP → collection → cart → checkout → CMS pages → blog
5. **SDK + shared-types** — new types and methods
6. **Admin UI — Theme gallery + customization editor**
7. **Wire everything** — integration test full flow

---

## Roadmap Gantt

```mermaid
gantt
    title OMS SaaS — 11 Phase Roadmap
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
    section Storefront
    P11 Theme Marketplace           :p11, after p10, 56d
    P12 Cart, Checkout & Orders     :p12, after p11, 35d
```

---

## Phase 12 — Customer Cart, Checkout & Order Purchase Flow

- **Duration:** 5 weeks
- **Objectives:** Complete the end-to-end purchase flow on the public storefront — persistent cart, multi-step checkout with **Cash on Delivery (COD)** and **Stripe card payment**, real guest order creation, inventory management, and a confirmation screen.
- **Dependencies:** Phase 11 (Storefront app), Phase 5 (Payments), Phase 4 (Orders).
- **Risks:** Inventory race conditions on checkout → optimistic lock with Prisma transactions. Stripe webhook reliability in dev → use Stripe CLI listener (optional, only needed for card payments).

### 12.1 Payment methods supported

| Method | Flow | Order status after placement |
|--------|------|------------------------------|
| **Cash on Delivery (COD)** | Customer places order → order confirmed immediately, payment collected on delivery | `confirmed` |
| **Card (Stripe)** | Customer enters card via Stripe Elements → PaymentIntent confirmed → order marked paid | `paid` |

COD is the **default and primary** payment method. Stripe card is optional (requires `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` + `STRIPE_SECRET_KEY` in env). If Stripe keys are absent, only COD is offered.

### 12.2 What gets built

#### A. Guest Checkout API endpoint

New **public** endpoint in `StorefrontModule` (no auth required):

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/storefront/v1/:handle/checkout` | Place a guest order (COD or card) |
| GET  | `/api/storefront/v1/:handle/orders/:id` | Get order status (for confirmation page) |

**Request body:**
```json
{
  "customer": { "name": "Jane Doe", "email": "jane@example.com", "phone": "+91-9876543210" },
  "shipping_address": {
    "line1": "123 Main St", "line2": null,
    "city": "Mumbai", "state": "MH",
    "postal_code": "400001", "country": "IN"
  },
  "line_items": [
    { "variant_id": "uuid", "quantity": 2 }
  ],
  "shipping_rate_id": "uuid",
  "payment_method": "cod"
}
```

`payment_method` is `"cod"` or `"card"`. When `"card"`, the API returns a Stripe `client_secret`; when `"cod"`, it returns `null`.

**Server logic (shared for both payment methods):**
1. Resolve store by handle + tenant
2. Validate all `variant_id`s exist and belong to this store
3. Check `inventory_quantity >= quantity` for each item — throw `422 INSUFFICIENT_INVENTORY` otherwise
4. Upsert customer by email (find or create within tenant context)
5. Calculate subtotal, shipping cost, and total amount
6. **Wrap steps 7–9 in a single Prisma transaction:**
   - Create `order` row with all fields + appropriate initial status
   - Create `order_line_items` rows
   - Decrement `product_variants.inventory_quantity` for each line item
7. **If COD:** set order `status = confirmed`, `payment_method = cod` → return `{ order_id, order_number }`
8. **If card:** set order `status = pending_payment`, create Stripe `PaymentIntent` → return `{ order_id, order_number, client_secret }`

#### B. Shipping rates public endpoint

New **public** endpoint:

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/storefront/v1/:handle/shipping-rates?country=IN` | List applicable shipping rates |

Returns rates from the store's `shipping_zones` whose `countries` array includes the requested country. If no shipping zones are configured, returns a single default "Standard Shipping — Free" rate.

#### C. Storefront cart page (upgrade)

Current cart page is built but needs upgrades:
- Product thumbnail image in each row
- Quantity `+` / `−` controls with live total update
- Order summary card (subtotal, shipping placeholder, total)
- "Proceed to Checkout" button
- "Continue Shopping" link
- Empty cart state with illustration and CTA

#### D. Storefront checkout page (full implementation)

Three-step checkout replacing the current stub:

**Step 1 — Contact & Shipping address:**
- Fields: Full name, Email, Phone, Address line 1, Address line 2 (optional), City, State, Postal code, Country (dropdown)
- Client-side validation (all required fields) before proceeding
- On "Continue" → fetch shipping rates for the entered country

**Step 2 — Shipping method + Payment method:**
- Shipping rate radio buttons (name + estimated days + price)
- Payment method selector:
  - **"Cash on Delivery"** — always available
    - Shows: "Pay ₹{total} when your order arrives"
    - "Place Order" → submit to API with `payment_method: "cod"`
  - **"Pay by Card"** _(shown only if `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` is set)_
    - Stripe Elements card form loads inline
    - "Place Order" → submit to API with `payment_method: "card"` → get `client_secret` → `stripe.confirmCardPayment()`
- Order summary sidebar: items, qty, subtotal, shipping, **total**

**Step 3 — Confirmation:**
- Fetches order via `GET /storefront/v1/:handle/orders/:order_id`
- Shows: order number, items ordered, delivery address, payment method, estimated status
- "Continue Shopping" button

#### E. Order status endpoint

`GET /api/storefront/v1/:handle/orders/:orderId` — public:
- Returns `{ id, order_number, status, payment_method, line_items, shipping_address, total_amount, created_at }`
- Security: order ID (UUID) acts as the unguessable token — no additional auth required
- Only returns orders belonging to the resolved store

#### F. Inventory management

On order creation (inside DB transaction):
- Decrement `product_variants.inventory_quantity` for each line item
- On `payment_intent.payment_failed` (card only) → compensating transaction restores inventory + sets `order.status = payment_failed`
- COD orders never need rollback (merchant handles cancellation manually)

#### G. Stripe webhook handler (card payments only)

Extend `PaymentsModule`:

| Stripe event | Action |
|---|---|
| `payment_intent.succeeded` | Set `order.status = paid`, stamp `paid_at` |
| `payment_intent.payment_failed` | Set `order.status = payment_failed`, restore inventory |

Webhook secret: `STRIPE_WEBHOOK_SECRET` env var. In dev, use `stripe listen --forward-to localhost:4000/api/v1/payments/webhook`.

#### H. COD order management in admin

Extend the existing Orders admin page (`/stores/:id/orders`):
- Filter by `payment_method` (COD / card)
- COD orders show status badge: `Confirmed → Processing → Shipped → Delivered`
- Admin can mark COD order as "Payment Collected" (sets `paid_at`) from the order detail page
- Action button: "Mark as Shipped" → sets `status = shipped`, prompts for tracking number

#### I. `lib/api.ts` additions (storefront)

```typescript
storefrontApi.listShippingRates(handle, country)   → ShippingRate[]
storefrontApi.checkout(handle, body)               → { order_id, order_number, client_secret: string | null }
storefrontApi.getOrder(handle, orderId)            → StorefrontOrder
```

### 12.3 Acceptance Criteria

**COD (must-have):**
- [ ] Customer places a COD order → order created with `status = confirmed`, `payment_method = cod`
- [ ] COD order appears in merchant's admin Orders list immediately
- [ ] Merchant can mark a COD order as "Payment Collected" from the order detail page
- [ ] COD order confirmation page shows order number, items, delivery address, and "Pay on delivery" label

**Cart:**
- [ ] Customer adds products to cart → cart persists across page refreshes (localStorage + Zustand persist)
- [ ] Quantity `+`/`−` controls update cart totals in real time
- [ ] Out-of-stock variants show "Out of stock" on PDP and cannot be added to cart

**Checkout:**
- [ ] Checkout form validates all required fields client-side before proceeding
- [ ] Shipping rates load dynamically based on the country entered in the address form
- [ ] Selecting a shipping rate updates the order total in real time
- [ ] Guest checkout works without requiring account creation
- [ ] Duplicate "Place Order" submission is safe (Idempotency-Key header prevents duplicate orders)

**Inventory:**
- [ ] Inventory is decremented on successful order creation (COD or card)
- [ ] If any variant has insufficient stock, checkout returns `422` and no order is created

**Card payments (optional / needs Stripe keys):**
- [ ] Stripe card form accepts test card `4242 4242 4242 4242` and completes payment
- [ ] Order is created with `status = paid` after successful Stripe payment
- [ ] Inventory is restored on `payment_intent.payment_failed`

### 12.4 Build order

1. **Shipping rates public endpoint** — `GET /storefront/v1/:handle/shipping-rates?country=`
2. **Guest checkout endpoint** — `POST /storefront/v1/:handle/checkout`
   - COD path: validate → create order (`status=confirmed`) → decrement inventory → return `{ order_id, order_number }`
   - Card path: validate → create order (`status=pending_payment`) → create Stripe PaymentIntent → return `{ order_id, order_number, client_secret }`
3. **Order status endpoint** — `GET /storefront/v1/:handle/orders/:id`
4. **Cart page upgrade** — product images, quantity controls, order summary, proceed-to-checkout CTA
5. **Checkout page** — Step 1 (contact + address) → Step 2 (shipping rate + payment method) → Step 3 (confirmation)
   - COD: "Place Order" → POST → show confirmation immediately
   - Card: "Place Order" → POST → confirm Stripe payment → redirect to confirmation
6. **Order confirmation page** — fetch order, show details + payment method label
7. **Admin: COD order actions** — "Mark Payment Collected" + "Mark as Shipped" buttons on order detail page
8. **Stripe webhook handler** _(optional, card only)_ — `payment_intent.succeeded` + `payment_intent.payment_failed`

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

## Phase 13 — Order Management: Invoices, Fulfillment, Tracking & Delivery

- **Duration:** 4 weeks
- **Objectives:** Transform the basic order list into a full post-purchase operations hub — invoice generation, shipment creation, carrier tracking, delivery status updates, and a customer-facing order tracking page on the storefront.
- **Dependencies:** Phase 12 (orders exist in DB), Phase 4 (Fulfillment model already in schema).
- **Risks:** PDF generation can be heavy — run in a BullMQ worker, not in-request. Carrier API credentials are per-tenant secrets — never store in code.

---

### 13.1 Feature Overview

| Feature | Who uses it | Where |
|---------|-------------|-------|
| Invoice PDF generation | Merchant | Admin → Order detail |
| Shipment creation | Merchant | Admin → Order detail → Fulfill |
| Carrier tracking number entry | Merchant | Admin → Order detail → Shipment |
| Delivery status management | Merchant | Admin → Order detail |
| Customer order tracking page | Customer | Storefront → `/track` |
| Email notifications | Automatic | On fulfillment + delivery |
| Bulk fulfillment | Merchant | Admin → Orders list |

---

### 13.2 Database changes (new migration)

#### A. `fulfillments` table (already in schema — extend)
Add columns:
- `carrier VARCHAR(80)` — e.g. `"delhivery"`, `"bluedart"`, `"dtdc"`, `"custom"`
- `tracking_number VARCHAR(160)` — carrier AWB / tracking number
- `tracking_url VARCHAR(500)` — direct tracking link
- `shipped_at TIMESTAMPTZ` — when shipped
- `delivered_at TIMESTAMPTZ` — when delivered
- `estimated_delivery_date DATE` — merchant-entered EDD

#### B. `invoices` table (new)
```sql
CREATE TABLE invoices (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES tenants(id),
  store_id        UUID NOT NULL REFERENCES stores(id),
  order_id        UUID NOT NULL REFERENCES orders(id),
  invoice_number  VARCHAR(80) NOT NULL,
  issued_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  due_at          TIMESTAMPTZ,
  pdf_url         VARCHAR(500),        -- S3/MinIO path
  status          VARCHAR(40) NOT NULL DEFAULT 'draft', -- draft | issued | paid | void
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ,
  UNIQUE(store_id, invoice_number)
);
```
RLS policy: `tenant_id = current_setting('app.tenant_id')`.

#### C. `order_status` enum additions
Add: `shipped`, `out_for_delivery`, `delivered` (alongside existing `fulfilled`).

---

### 13.3 API endpoints (AdminModule / OrdersModule)

All routes are authenticated and tenant-scoped under `/api/v1/stores/:storeId/orders/:orderId/`.

#### Fulfillment

| Method | Path | Description |
|--------|------|-------------|
| POST | `…/orders/:orderId/fulfillments` | Create a new shipment (partial or full) |
| GET  | `…/orders/:orderId/fulfillments` | List all shipments for an order |
| PATCH | `…/orders/:orderId/fulfillments/:fId` | Update tracking info, status, delivery date |
| POST | `…/orders/:orderId/fulfillments/:fId/mark-shipped` | Mark shipment as shipped → sets `shipped_at`, order status → `shipped` |
| POST | `…/orders/:orderId/fulfillments/:fId/mark-delivered` | Mark delivered → sets `delivered_at`, order status → `delivered` |

**Create fulfillment request body:**
```json
{
  "line_items": [{ "order_line_item_id": "uuid", "quantity": 1 }],
  "carrier": "delhivery",
  "tracking_number": "DEL1234567890",
  "tracking_url": "https://www.delhivery.com/track/DEL1234567890",
  "notify_customer": true
}
```

#### Invoices

| Method | Path | Description |
|--------|------|-------------|
| POST | `…/orders/:orderId/invoices` | Generate invoice (creates DB row + queues PDF job) |
| GET  | `…/orders/:orderId/invoices` | List invoices for the order |
| GET  | `…/orders/:orderId/invoices/:invId/download` | Stream PDF (from MinIO/S3 or generate on-the-fly) |
| PATCH | `…/orders/:orderId/invoices/:invId` | Update status (void, mark paid) |

#### Bulk actions (orders list)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/stores/:storeId/orders/bulk-fulfill` | Mark multiple orders as fulfilled with shared tracking |

#### Public tracking (StorefrontModule)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/storefront/v1/:handle/track?email=&order=` | Lookup order by number + email, return tracking info |

---

### 13.4 Admin UI changes

#### A. Order detail page upgrades (`stores/[id]/orders/[orderId]/page.tsx`)

**New sections:**

1. **Fulfillment panel** (below line items)
   - Shows existing fulfillments (carrier, tracking number, status, items)
   - "Fulfill Items" button → opens modal:
     - Checkboxes for unfulfilled line items + quantities
     - Carrier dropdown (DHL, FedEx, Delhivery, BlueDart, DTDC, Custom)
     - Tracking number input
     - Tracking URL input (auto-generated for known carriers)
     - "Notify customer by email" toggle
     - Submit → `POST .../fulfillments`
   - Per fulfillment: "Mark as Shipped" → "Mark as Delivered" action buttons

2. **Invoice panel**
   - "Generate Invoice" button → `POST .../invoices`
   - Shows invoice number, date, status badge
   - "Download PDF" link → streams from API
   - "Void Invoice" action

3. **Timeline / activity feed**
   - Chronological list of `order_events` (already in schema)
   - Events: `order_placed`, `payment_collected`, `fulfillment_created`, `shipment_shipped`, `shipment_delivered`, `invoice_generated`

4. **Delivery status quick-update bar** (for COD orders)
   - Status progression: `confirmed → shipped → out_for_delivery → delivered`
   - One-click status buttons based on current state

#### B. Orders list upgrades (`stores/[id]/orders/page.tsx`)

- Add **Fulfillment status** column: `Unfulfilled / Partially Fulfilled / Fulfilled / Delivered`
- Add **Tracking** column: shows carrier + tracking number when available
- Bulk select + "Bulk Fulfill" action
- Filter by fulfillment status

---

### 13.5 Invoice PDF design

Generated server-side using **`@react-pdf/renderer`** (or `puppeteer` for HTML→PDF).

**Invoice contains:**
- Store logo + name + address
- Invoice number + issue date + due date
- Bill-to: customer name, email, shipping address
- Line items table: product name, SKU, qty, unit price, line total
- Subtotal, shipping, tax, discount, **Total**
- Payment method (COD / Card)
- Payment status
- Footer: thank you note, store contact, return policy URL

**PDF generation flow:**
1. `POST .../invoices` → API creates `invoices` row with `status=draft`, enqueues BullMQ job `generate-invoice`
2. Worker generates PDF → uploads to MinIO at `tenants/{tenantId}/invoices/{invoiceId}.pdf`
3. Worker updates `invoices.pdf_url` + `status=issued`
4. `GET .../invoices/:id/download` → API streams from MinIO (signed URL or proxy)

For dev without BullMQ/MinIO running: generate PDF synchronously in-request and return as base64 (fallback mode).

---

### 13.6 Storefront — Order Tracking page

New public page at `/{storeHandle}/track`.

**UI:**
```
Track Your Order
─────────────────────────────
Order Number   [__________]
Email          [__________]
               [Track Order]

─────────────────────────────
Order #1001  ·  Confirmed
━━━━━━━━━━━━━━━━━━━━━━━━━━━

📦 Items:
  Classinc T-shirt × 1   $299.00

🚚 Shipment:
  Carrier: Delhivery
  AWB: DEL1234567890
  [Track on Delhivery →]

📍 Status timeline:
  ✓ Order placed       Jul 4, 2026
  ✓ Payment confirmed  Jul 4, 2026
  ✓ Shipped            Jul 5, 2026
  ○ Out for delivery   —
  ○ Delivered          —
```

---

### 13.7 Email notifications

Triggered by order events (via BullMQ job `send-order-email`):

| Trigger | Template | Recipient |
|---------|----------|-----------|
| Fulfillment created | `order-shipped.hbs` | Customer |
| Mark as delivered | `order-delivered.hbs` | Customer |
| Invoice generated | `invoice-ready.hbs` (with PDF attachment) | Customer |
| COD payment collected | `payment-received.hbs` | Customer |

Use the existing `EmailModule` / MailHog in dev.

---

### 13.8 Carriers supported (Phase 13)

| Carrier | Tracking URL pattern | Auto-generate URL |
|---------|---------------------|-------------------|
| Delhivery | `https://www.delhivery.com/track/{awb}` | Yes |
| BlueDart | `https://www.bluedart.com/tracking?trackid={awb}` | Yes |
| DTDC | `https://www.dtdc.in/tracking?awb={awb}` | Yes |
| DHL | `https://www.dhl.com/track?tracking-id={awb}` | Yes |
| FedEx | `https://www.fedex.com/fedextrack/?trknbr={awb}` | Yes |
| Custom | Manual URL entry | No |

---

### 13.9 Build order

| Step | What | Who |
|------|------|-----|
| 1 | DB migration: extend `fulfillments`, add `invoices`, extend `order_status` enum | Migration agent |
| 2 | API — Fulfillment endpoints (create, update, mark-shipped, mark-delivered) | API agent A |
| 3 | API — Invoice endpoints + PDF generation (sync fallback for dev) | API agent B |
| 4 | API — Public tracking endpoint in StorefrontModule | API agent B |
| 5 | Admin — Order detail page: fulfillment panel + invoice panel + timeline | Admin agent |
| 6 | Admin — Orders list: fulfillment status column + bulk fulfill | Admin agent |
| 7 | Storefront — `/track` page | Storefront agent |
| 8 | Email — fulfillment + delivery notification templates | Email agent |

---

### 13.10 Success criteria

- [ ] Merchant can create a shipment with carrier + tracking number from the order detail page
- [ ] "Mark as Shipped" and "Mark as Delivered" buttons update order status correctly
- [ ] Invoice PDF generates and downloads (even in sync/fallback mode)
- [ ] Customer can track their order at `/{handle}/track` using order number + email
- [ ] Fulfillment status column visible in orders list
- [ ] Order timeline shows all events in chronological order
- [ ] COD order progression: `confirmed → shipped → out_for_delivery → delivered`
- [ ] Email sent to customer on shipment creation

---

## Phase 14 — Customer Portal: Accounts, Orders & Tracking

- **Duration:** 4 weeks
- **Objectives:** Build the complete customer-facing account system on the storefront — registration, login, profile management, saved addresses, order history, order detail view, and live shipment tracking. Also build the merchant-side customer management section in the admin dashboard.
- **Dependencies:** Phase 12 (checkout creates customer records), Phase 13 (fulfillment + tracking data exists).
- **Risks:** Customer auth is separate from merchant auth — different JWT claims, different guards. Session persistence on the storefront uses `localStorage` (no SSR hydration issues needed since account pages are client-only).

---

### 14.1 Feature Map

| Surface | Feature | Who |
|---------|---------|-----|
| Storefront | Customer registration | Customer |
| Storefront | Customer login / logout | Customer |
| Storefront | Forgot password / reset | Customer |
| Storefront | Account profile (name, phone, email) | Customer |
| Storefront | Saved addresses (CRUD) | Customer |
| Storefront | Order history list | Customer |
| Storefront | Order detail view | Customer |
| Storefront | Live order tracking (integrated) | Customer |
| Admin | Customer list with search & filters | Merchant |
| Admin | Customer detail (profile + orders + addresses) | Merchant |
| Admin | Create customer manually | Merchant |
| Admin | Edit customer (notes, tags, marketing consent) | Merchant |
| Admin | Customer address management | Merchant |
| Admin | Customer order history inline | Merchant |

---

### 14.2 Database changes (new migration)

#### A. `customer_auth` table (new — customer-facing authentication)

Customer accounts are separate from merchant/staff users. Customers authenticate via their own email + password scoped to a store.

```sql
CREATE TABLE customer_auth (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id      UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  store_id       UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  customer_id    UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  password_hash  VARCHAR(320) NOT NULL,
  reset_token    VARCHAR(160),
  reset_expires  TIMESTAMPTZ,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(store_id, customer_id)
);
```

RLS: `tenant_id = current_setting('app.tenant_id', TRUE)`.

#### B. `customer_sessions` table (new — refresh token store for customers)

```sql
CREATE TABLE customer_sessions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  store_id     UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  customer_id  UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  token_hash   VARCHAR(320) NOT NULL,
  expires_at   TIMESTAMPTZ NOT NULL,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX ON customer_sessions(customer_id);
CREATE INDEX ON customer_sessions(token_hash);
```

#### C. Extend `customers` table

Add: `email_verified_at TIMESTAMPTZ NULL`.

---

### 14.3 API — Customer Auth endpoints (StorefrontModule, all `@Public()` except where noted)

New route prefix: `/api/storefront/v1/:handle/account/`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `.../account/register` | Public | Register a new customer account |
| POST | `.../account/login` | Public | Login → returns JWT + refresh token |
| POST | `.../account/logout` | Customer JWT | Invalidate session |
| POST | `.../account/forgot-password` | Public | Send reset email |
| POST | `.../account/reset-password` | Public | Reset password with token |
| GET  | `.../account/me` | Customer JWT | Get current customer profile |
| PATCH | `.../account/me` | Customer JWT | Update profile (name, phone, marketing) |
| GET  | `.../account/me/orders` | Customer JWT | List customer's orders (paginated) |
| GET  | `.../account/me/orders/:orderId` | Customer JWT | Order detail + fulfillment tracking |
| GET  | `.../account/me/addresses` | Customer JWT | List saved addresses |
| POST | `.../account/me/addresses` | Customer JWT | Add address |
| PATCH | `.../account/me/addresses/:id` | Customer JWT | Update address |
| DELETE | `.../account/me/addresses/:id` | Customer JWT | Delete address |
| POST | `.../account/me/addresses/:id/set-default` | Customer JWT | Set default address |

**Customer JWT claims:**
```json
{
  "sub": "<customer_id>",
  "tid": "<tenant_id>",
  "sid": "<store_id>",
  "type": "customer",
  "exp": ...
}
```

Separate `CustomerJwtGuard` — reads `X-Customer-Token` header or `Authorization: Bearer` — validates `type === 'customer'` in payload.

**Register request:**
```json
{
  "first_name": "Jane",
  "last_name": "Doe",
  "email": "jane@example.com",
  "password": "StrongPass@123",
  "accepts_marketing": false
}
```

**Login response:**
```json
{
  "access_token": "...",
  "customer": {
    "id": "...",
    "email": "jane@example.com",
    "first_name": "Jane",
    "last_name": "Doe"
  }
}
```

Password hashing: Argon2id (same `PasswordService` as merchant auth).

---

### 14.4 Admin API — Customer management (CustomersModule, authenticated)

The `CustomersModule` already exists at `apps/api/src/modules/customers/`. Extend it with:

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/stores/:storeId/customers` | List customers (search, filter, paginate) |
| POST | `/api/v1/stores/:storeId/customers` | Create customer manually |
| GET | `/api/v1/stores/:storeId/customers/:id` | Customer detail + addresses + order count |
| PATCH | `/api/v1/stores/:storeId/customers/:id` | Update notes, tags, marketing consent |
| DELETE | `/api/v1/stores/:storeId/customers/:id` | Soft-delete customer |
| GET | `/api/v1/stores/:storeId/customers/:id/orders` | Customer order history |
| GET | `/api/v1/stores/:storeId/customers/:id/addresses` | Customer addresses |
| POST | `/api/v1/stores/:storeId/customers/:id/addresses` | Add address |
| PATCH | `/api/v1/stores/:storeId/customers/:id/addresses/:addrId` | Update address |
| DELETE | `/api/v1/stores/:storeId/customers/:id/addresses/:addrId` | Delete address |

**List customers query params:** `?search=jane&limit=25&cursor=...&tag=vip&accepts_marketing=true`

---

### 14.5 Storefront pages (customer-facing)

All under `apps/storefront/app/[storeHandle]/account/`.

#### Route structure

```
[storeHandle]/account/
  login/          → Login page
  register/       → Registration page
  forgot-password/ → Forgot password form
  reset-password/ → Reset password (reads ?token= from URL)
  page.tsx        → Account home (redirects to /account/profile)
  profile/        → Profile & password change
  addresses/      → Address list
  addresses/new/  → Add new address form
  orders/         → Order history list
  orders/[id]/    → Order detail + tracking timeline
```

#### A. `/account/login`

- Email + password form
- On success: store `customer_access_token` in `localStorage`, redirect to `/account/orders`
- "Don't have an account? Register" link
- "Forgot password?" link

#### B. `/account/register`

- First name, last name, email, password, confirm password
- Marketing opt-in checkbox
- On success: auto-login → redirect to `/account/orders`
- "Already have an account? Sign in" link

#### C. `/account/profile`

- Shows current name, email, phone
- Editable form → PATCH `/account/me`
- Password change section: current password + new password

#### D. `/account/addresses`

- List of saved addresses with default badge
- "Add new address" button → inline form or `/addresses/new`
- Per address: Edit | Delete | "Set as Default"

#### E. `/account/orders` (Order History)

Table/list of all customer orders:

| Column | Value |
|--------|-------|
| Order # | #1001 |
| Date | Jul 4, 2026 |
| Status | Confirmed / Shipped / Delivered |
| Items | 2 items |
| Total | ₹598.00 |
| Action | View →  |

#### F. `/account/orders/[id]` (Order Detail + Tracking)

Full order detail page combining:
- Order header (number, date, status badge)
- Items ordered (product, variant, qty, price)
- Shipping address
- Payment method (COD / Card)
- **Fulfillment tracking section** (same data as the storefront `/track` page but embedded):
  - Carrier name + AWB + tracking link
  - Shipped / estimated delivery / delivered dates
  - 5-step status timeline (Order Placed → Payment Confirmed → Shipped → Out for Delivery → Delivered)

#### G. Account layout + nav

Shared `layout.tsx` for all `/account/*` routes:
- Left sidebar nav: Orders | Profile | Addresses | Sign out
- Redirects to `/account/login` if no `customer_access_token` in localStorage
- Shows customer name in header

---

### 14.6 Admin UI pages (merchant-side)

#### A. Customers list page — `stores/[id]/customers/page.tsx`

- Search bar (by name or email)
- Table: Name | Email | Orders | Total Spent | Joined | Actions
- "New Customer" button → opens create modal
- Pagination

#### B. Customer detail page — `stores/[id]/customers/[customerId]/page.tsx`

Sections:
1. **Profile** — name, email, phone, marketing consent, tags, notes. Edit button.
2. **Addresses** — list with add/edit/delete/set-default controls.
3. **Order History** — compact table of customer's orders, each linking to the order detail page.
4. **Stats** — Total orders, Total spent, Customer since date.

#### C. Create customer modal / form

Fields: First name, Last name, Email, Phone (optional), Marketing consent checkbox.

---

### 14.7 SDK additions (`packages/sdk/src/client.ts`)

```typescript
// Customers (admin)
listCustomers(storeId, params?: { search?, limit?, cursor? })
createCustomer(storeId, body)
getCustomer(storeId, customerId)
updateCustomer(storeId, customerId, body)
deleteCustomer(storeId, customerId)
listCustomerOrders(storeId, customerId)
listCustomerAddresses(storeId, customerId)
createCustomerAddress(storeId, customerId, body)
updateCustomerAddress(storeId, customerId, addressId, body)
deleteCustomerAddress(storeId, customerId, addressId)
```

Storefront customer auth calls go through `storefrontApi` in `apps/storefront/lib/api.ts`:
```typescript
// Customer account (storefront)
storefrontApi.customerRegister(handle, body)
storefrontApi.customerLogin(handle, body)   → stores token in localStorage
storefrontApi.customerLogout(handle)
storefrontApi.getCustomerProfile(handle)
storefrontApi.updateCustomerProfile(handle, body)
storefrontApi.getCustomerOrders(handle)
storefrontApi.getCustomerOrderDetail(handle, orderId)
storefrontApi.getCustomerAddresses(handle)
storefrontApi.createCustomerAddress(handle, body)
storefrontApi.updateCustomerAddress(handle, addressId, body)
storefrontApi.deleteCustomerAddress(handle, addressId)
storefrontApi.forgotPassword(handle, email)
storefrontApi.resetPassword(handle, token, newPassword)
```

---

### 14.8 Build order

| Step | What | Agent |
|------|------|-------|
| 1 | DB migration: `customer_auth`, `customer_sessions`, `email_verified_at` on customers | Migration agent |
| 2 | API — `CustomerAuthService` + endpoints (register, login, logout, me, orders, addresses) | API agent A |
| 3 | API — `CustomerJwtGuard` for storefront customer routes | API agent A |
| 4 | Admin API — Extend `CustomersModule` with full CRUD + address + order history | API agent B |
| 5 | Admin UI — Customers list page + Customer detail page + Create modal | Admin agent |
| 6 | Storefront — Account layout + login + register + forgot/reset password | Storefront agent A |
| 7 | Storefront — Profile + Addresses + Order history + Order detail + tracking | Storefront agent B |
| 8 | SDK — Add all new admin customer methods | SDK agent (inline with Admin agent) |

---

### 14.9 Success criteria

- [ ] Customer can register at `/{handle}/account/register` with email + password
- [ ] Customer can login at `/{handle}/account/login` and see their orders
- [ ] Customer can view order detail with fulfillment tracking timeline
- [ ] Customer can manage saved addresses
- [ ] Customer can update their profile (name, phone)
- [ ] Forgot password flow sends reset email via MailHog (dev)
- [ ] Merchant can see all customers in admin → Stores → Customers
- [ ] Merchant can create a customer manually from the admin
- [ ] Merchant can view customer detail: profile, address book, order history, spend stats
- [ ] Merchant can edit customer notes, tags, and marketing consent
- [ ] Customer JWT is distinct from merchant JWT (`type: 'customer'` claim)
- [ ] Cross-tenant isolation: customer from store A cannot access store B's data

---

## Phase 15 — Smart Checkout: Saved Addresses & Guest Checkout

### Overview

Enhance the checkout experience in two ways:
1. **Logged-in customers** see a list of their saved addresses to select from (instead of typing everything), plus an "Add new address" toggle that saves to their account.
2. **Guest customers** (not logged in) can complete checkout by entering their details as a one-time guest — no account required. The order is linked to a guest `Customer` record that can be claimed later.

This phase touches: `apps/storefront` (checkout page), `apps/api` (storefront controller + customer-auth service), and `packages/sdk`.

---

### 15.1 Backend — Saved Address Lookup Endpoint

**File:** `apps/api/src/modules/customer-auth/customer-auth.controller.ts`

Add one new `@Public()` + `@UseGuards(CustomerJwtGuard)` endpoint:

```
GET /api/storefront/v1/:storeHandle/account/checkout-addresses
```

Returns the customer's addresses as a flat list (id, label, full address object) — same as `GET /account/addresses` but scoped specifically for checkout autocomplete. No new service method needed; reuse `customerAuthService.listAddresses(tenantId, customerId)`.

**File:** `apps/storefront/lib/api.ts`

Add:
```typescript
getCheckoutAddresses(handle: string, token: string): Promise<CustomerAddress[]>
// GET /api/storefront/v1/:handle/account/checkout-addresses
```

---

### 15.2 Backend — Guest Checkout Order Creation

The existing `POST /api/storefront/v1/:storeHandle/checkout` already creates a `Customer` record if one doesn't exist (it matches by email). This is already guest-friendly — no changes needed to the API for guest orders. Verify this is true by reading `storefront.service.ts` `placeOrder` method.

If `placeOrder` does NOT already handle guest customers, add:
- Find-or-create `Customer` by `email + store_id` (no auth required, `withTenantContext(null, ...)`)
- Create the order linked to the guest customer
- Do NOT create a `CustomerAuth` record (guest has no password)
- Set `customer.is_guest = true` (add column if missing) or simply leave `CustomerAuth` absent

---

### 15.3 Storefront — Smart Checkout Step 1

**File:** `apps/storefront/app/[storeHandle]/checkout/page.tsx`

On mount, check localStorage for `customer_access_token_{storeHandle}`:
- If present → verify token is still valid (try `GET /account/profile`; on 401 remove token and treat as guest)
- If valid → `isLoggedIn = true`, fetch saved addresses

**New state:**
```typescript
const [isLoggedIn, setIsLoggedIn] = useState(false);
const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
const [selectedSavedAddressId, setSelectedSavedAddressId] = useState<string | null>(null);
const [showNewAddressForm, setShowNewAddressForm] = useState(false);
const [saveNewAddress, setSaveNewAddress] = useState(false);
```

**Step 1 UI — Logged-in customer (savedAddresses.length > 0):**

```
┌─ Shipping Address ──────────────────────────────────┐
│  ○ 42 Test Street, Delhi 110001, IN  [Default]      │
│  ○ 99 Work Ave, Mumbai 400001, IN                   │
│  ○ + Use a different address                        │
└─────────────────────────────────────────────────────┘
```

- Radio buttons for each saved address (default pre-selected)
- Last option "Use a different address" toggles the full address form
- "Save this address to my account" checkbox (only shown in the "different address" form)
- When "Save" checked: after successful order, call `POST /account/addresses` with the entered details

**Step 1 UI — Logged-in customer (no saved addresses) or guest:**

Same form as today. Additionally show a "Sign in to use saved addresses" link for guest users (pointing to `/${storeHandle}/account/login`).

**Contact info section (always shown):**

- Full name, email, phone (pre-filled from profile if logged in, editable)
- Email pre-filled but editable for logged-in users (some may use a different delivery contact)

**Order submission change:**

When a saved address is selected, use its fields to populate the `shipping_address` payload sent to the API — same JSON structure as today.

---

### 15.4 Storefront — Guest Checkout Flow

No new pages needed. The existing checkout already works for guests (email + address fields). The only additions:

1. **"Already have an account? Sign in"** link shown at the top of Step 1 for unauthenticated users, with a note: *"Sign in to use your saved addresses."*
2. **Post-order confirmation (Step 3):** Add a CTA: *"Create an account to track future orders"* → links to `/${storeHandle}/account/register` with email pre-filled as a query param `?email=...`.

---

### 15.5 Storefront — Save New Address Flow

When a logged-in customer selects "Use a different address" and checks "Save this address to my account":

1. Proceed with checkout as normal (validate → Step 2 → place order)
2. After `placeOrder` succeeds, call `storefrontApi.createCustomerAddress(handle, token, addressData)` in the background (don't block order confirmation on this)
3. Show a small toast/note on Step 3: *"Address saved to your account"*

---

### 15.6 Implementation Files

| File | Change |
|------|--------|
| `apps/storefront/app/[storeHandle]/checkout/page.tsx` | Main implementation — customer detection, address selector, guest CTA, save-address flow |
| `apps/storefront/lib/api.ts` | Add `getCheckoutAddresses` method |
| `apps/api/src/modules/customer-auth/customer-auth.controller.ts` | Add `GET /:storeHandle/account/checkout-addresses` |
| `apps/api/src/modules/storefront/storefront.service.ts` | Verify/fix guest `placeOrder` creates customer record |

---

### 15.7 Acceptance Criteria

- [ ] Logged-in customer sees their saved addresses as radio buttons on checkout Step 1
- [ ] Default address is pre-selected
- [ ] Selecting a saved address autofills all shipping fields for the API call
- [ ] "Use a different address" shows the full form
- [ ] "Save to account" checkbox saves address after order placement (background, non-blocking)
- [ ] Guest customer can complete checkout with just name + email + address (no login required)
- [ ] Guest Step 3 shows "Create account" CTA with email pre-filled
- [ ] Logged-in Step 1 shows "Sign in" link only when NOT logged in
- [ ] Token expiry handled gracefully — expired token treated as guest, not error
- [ ] Existing guest checkout (no account) continues to work unchanged
- [ ] No regression: cart, shipping rates, COD/card payment, order confirmation all still work

---

## Phase 16 — Coupons & Discounts

### Overview

Give merchants a full discount engine. Admins create coupons with a type (percentage off or fixed amount off), an application mode (auto-applied at checkout or manually entered by the customer), and an optional scope restriction (entire order, specific products/variants, or specific collections). The storefront checkout supports both a coupon code input box and silent auto-application of eligible automatic discounts.

---

### 16.1 Data Model

#### New Prisma model — `Discount`

```prisma
model Discount {
  id            String           @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  tenant_id     String           @db.Uuid
  store_id      String           @db.Uuid

  // Identity
  title         String           @db.VarChar(120)          // internal admin label
  code          String?          @db.VarChar(60)            // null for automatic discounts
  description   String?          @db.VarChar(500)

  // Type
  type          DiscountType                                // percentage | fixed_amount
  value         Decimal          @db.Decimal(10, 2)        // 10 = 10% or ₹10

  // Application mode
  application   DiscountApplication                        // automatic | code

  // Scope
  scope         DiscountScope    @default(order)           // order | products | collections
  min_order_amount Decimal?      @db.Decimal(10, 2)        // minimum cart subtotal

  // Limits
  usage_limit   Int?                                       // total uses allowed (null = unlimited)
  per_customer_limit Int?        @default(1)               // uses per customer
  usage_count   Int              @default(0)               // current total uses

  // Schedule
  starts_at     DateTime?        @db.Timestamptz(6)
  ends_at       DateTime?        @db.Timestamptz(6)
  is_active     Boolean          @default(true)

  // Timestamps
  created_at    DateTime         @default(now()) @db.Timestamptz(6)
  updated_at    DateTime         @updatedAt @db.Timestamptz(6)
  deleted_at    DateTime?        @db.Timestamptz(6)

  // Relations
  tenant        Tenant           @relation(...)
  store         Store            @relation(...)
  products      DiscountProduct[]
  collections   DiscountCollection[]
  usages        DiscountUsage[]

  @@unique([store_id, code])        // code unique per store (nulls excluded by DB)
  @@index([tenant_id])
  @@index([store_id])
  @@index([store_id, is_active, application])
  @@map("discounts")
}

enum DiscountType {
  percentage
  fixed_amount
}

enum DiscountApplication {
  automatic
  code
}

enum DiscountScope {
  order
  products
  collections
}
```

#### Junction models

```prisma
model DiscountProduct {
  id          String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  tenant_id   String   @db.Uuid
  discount_id String   @db.Uuid
  product_id  String   @db.Uuid
  discount    Discount @relation(fields: [discount_id], references: [id], onDelete: Cascade)
  product     Product  @relation(fields: [product_id], references: [id], onDelete: Cascade)
  @@unique([discount_id, product_id])
  @@index([tenant_id])
  @@map("discount_products")
}

model DiscountCollection {
  id            String     @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  tenant_id     String     @db.Uuid
  discount_id   String     @db.Uuid
  collection_id String     @db.Uuid
  discount      Discount   @relation(fields: [discount_id], references: [id], onDelete: Cascade)
  collection    Collection @relation(fields: [collection_id], references: [id], onDelete: Cascade)
  @@unique([discount_id, collection_id])
  @@index([tenant_id])
  @@map("discount_collections")
}

model DiscountUsage {
  id          String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  tenant_id   String   @db.Uuid
  discount_id String   @db.Uuid
  order_id    String   @db.Uuid
  customer_id String?  @db.Uuid
  amount_saved Decimal @db.Decimal(10, 2)
  created_at  DateTime @default(now()) @db.Timestamptz(6)
  discount    Discount @relation(fields: [discount_id], references: [id], onDelete: Cascade)
  @@index([discount_id])
  @@index([customer_id])
  @@index([tenant_id])
  @@map("discount_usages")
}
```

#### Order model extension

Add to `Order`:
```prisma
discount_id     String?   @db.Uuid          // which discount was applied
discount_code   String?   @db.VarChar(60)   // code used (snapshot)
discount_amount Decimal   @default(0) @db.Decimal(10, 2)  // amount saved
```

---

### 16.2 Discount Calculation Rules

1. **Scope resolution:**
   - `order` → discount applies to the entire cart subtotal
   - `products` → discount applies only to line items whose `product_id` is in `discount_products`
   - `collections` → discount applies only to line items whose product belongs to a collection in `discount_collections`

2. **Value calculation:**
   - `percentage`: `eligible_subtotal × (value / 100)`, rounded to 2dp
   - `fixed_amount`: `min(value, eligible_subtotal)` — never discount more than the eligible amount

3. **Eligibility checks (all must pass):**
   - `is_active = true`
   - Current time between `starts_at` and `ends_at` (if set)
   - `usage_count < usage_limit` (if `usage_limit` set)
   - Per-customer usage: `DiscountUsage` count for this customer < `per_customer_limit` (if customer logged in)
   - `cart_subtotal >= min_order_amount` (if set)

4. **Priority:** only one discount applied per order. If multiple automatic discounts are eligible, pick the one that saves the customer the most.

5. **Code discounts:** must also pass all eligibility checks above.

---

### 16.3 API — Admin Discount Management

**Module:** `apps/api/src/modules/discounts/`

**Controller base path:** `POST /api/v1/stores/:storeId/discounts`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/discounts` | List discounts (filter: `?type=&application=&is_active=&search=`) |
| POST | `/discounts` | Create discount |
| GET | `/discounts/:id` | Get discount detail with product/collection counts |
| PATCH | `/discounts/:id` | Update discount |
| DELETE | `/discounts/:id` | Soft delete |
| POST | `/discounts/:id/products` | Add products to scope |
| DELETE | `/discounts/:id/products/:productId` | Remove product from scope |
| POST | `/discounts/:id/collections` | Add collections to scope |
| DELETE | `/discounts/:id/collections/:collectionId` | Remove collection from scope |

**CreateDiscountDto fields:**
```typescript
title: string (required)
code?: string               // required if application === 'code'
description?: string
type: 'percentage' | 'fixed_amount' (required)
value: number (required, > 0; percentage max 100)
application: 'automatic' | 'code' (required)
scope?: 'order' | 'products' | 'collections' (default: 'order')
min_order_amount?: number
usage_limit?: number
per_customer_limit?: number (default: 1)
starts_at?: string (ISO date)
ends_at?: string (ISO date)
is_active?: boolean (default: true)
```

---

### 16.4 API — Storefront Discount Endpoints

**Controller:** extend `StorefrontController`

| Method | Path | Description |
|--------|------|-------------|
| POST | `/storefront/v1/:storeHandle/discounts/validate` | Validate + preview a coupon code. Body: `{ code, line_items, customer_email? }`. Returns discount details + `amount_saved`. |
| GET | `/storefront/v1/:storeHandle/discounts/automatic` | Return all active automatic discounts for this store (for the cart to preview savings). |

**Checkout integration:** extend `StorefrontService.placeOrder()`:
- Accept optional `discount_code?: string` in the checkout body
- If provided: validate the code, compute `discount_amount`, set on order
- Also check automatic discounts: find best eligible one if no code provided
- After order created: increment `discount.usage_count` + create `DiscountUsage` record
- Store `discount_id`, `discount_code`, `discount_amount` on the order

---

### 16.5 Admin UI

#### Discounts list page — `apps/admin/app/(dashboard)/stores/[id]/discounts/page.tsx`

- Table: Title | Code | Type | Value | Application | Scope | Uses | Status | Actions
- Filter tabs: All | Active | Expired | Scheduled
- "New Discount" button → opens create form (same page, collapsible)
- Per-row: Edit, Deactivate/Activate toggle, Delete (with confirm)
- Status badge: `Active` (green) | `Scheduled` (blue) | `Expired` (gray) | `Inactive` (red)

#### Create/Edit Discount form (inline or modal)

**Section 1 — Details**
- Title (text input)
- Description (optional textarea)
- Active toggle

**Section 2 — Discount Type**
```
[ Percentage off ]  [ Fixed amount off ]   ← radio toggle
Value: [____] %  or  ₹ [____]
```

**Section 3 — Application Mode**
```
[ Code ]  [ Automatic ]   ← radio toggle
Code field (shown only when 'code' selected): [____________]  [Generate] button
```
"Generate" creates a random alphanumeric code (e.g., `SAVE10-XKJQ`).

**Section 4 — Minimum Requirements**
- Minimum order amount: `₹ [____]` (optional, 0 = no minimum)

**Section 5 — Usage Limits**
- Total usage limit: `[____]` (empty = unlimited)
- Per-customer limit: `[____]` (default 1)

**Section 6 — Active Dates**
- Start date: `[date picker]` (optional)
- End date: `[date picker]` (optional)

**Section 7 — Applies To** (shown when scope !== 'order')
```
[ Entire order ]  [ Specific products ]  [ Specific collections ]
```

When "Specific products" selected:
- Search box → searches store products as user types
- Shows matching products with "Add" button
- Selected products listed as removable chips/tags

When "Specific collections" selected:
- Same pattern — search + add + remove

#### SDK additions (`packages/sdk/src/client.ts`)
```typescript
listDiscounts(storeId, params?)
createDiscount(storeId, body)
getDiscount(storeId, discountId)
updateDiscount(storeId, discountId, body)
deleteDiscount(storeId, discountId)
addDiscountProducts(storeId, discountId, productIds: string[])
removeDiscountProduct(storeId, discountId, productId)
addDiscountCollections(storeId, discountId, collectionIds: string[])
removeDiscountCollection(storeId, discountId, collectionId)
```

---

### 16.6 Storefront Checkout — Coupon Code Input

**File:** `apps/storefront/app/[storeHandle]/checkout/page.tsx`

Add to Step 1 (below the address section) or Step 2:

```
┌─ Discount Code ─────────────────────────────────────────┐
│  [________________________]  [Apply]                    │
│  ✓ SAVE10 applied — you save ₹50!          [Remove]     │
└─────────────────────────────────────────────────────────┘
```

- Input + "Apply" button calls `storefrontApi.validateDiscount(handle, { code, line_items })`
- On success: show green banner with discount name + amount saved; store `appliedDiscountCode`
- "Remove" clears the code
- `appliedDiscountCode` passed to `storefrontApi.checkout()` body as `discount_code`
- Order summary shows "Discount" line: `-₹50` in green
- Auto discounts: on Step 1 load, call `storefrontApi.getAutoDiscounts(handle)` and apply the best eligible one silently (show as "Automatic discount applied" without a remove button)

**`apps/storefront/lib/api.ts` additions:**
```typescript
validateDiscount(handle, body: { code: string; line_items: Array<{ variant_id: string; quantity: number }> }): Promise<{ discount_id: string; title: string; amount_saved: string }>
getAutoDiscounts(handle): Promise<AutoDiscount[]>
```

---

### 16.7 Implementation Order

1. **DB migration** — add enums + `discounts`, `discount_products`, `discount_collections`, `discount_usages` tables + order columns. RLS on all new tables.
2. **API — DiscountsModule** — CRUD endpoints + product/collection scoping + validation logic.
3. **API — Checkout integration** — extend `placeOrder` to accept + apply discount, record usage.
4. **Storefront API lib** — `validateDiscount`, `getAutoDiscounts`.
5. **Storefront checkout page** — coupon input UI + order summary line + auto-discount detection.
6. **Admin UI** — discounts list page + create/edit form with product/collection picker.
7. **SDK** — all admin discount methods.

---

### 16.8 Acceptance Criteria

- [ ] Admin can create a percentage-off discount with a code
- [ ] Admin can create a fixed-amount automatic discount
- [ ] Admin can scope a discount to specific products (add/remove products)
- [ ] Admin can scope a discount to specific collections (add/remove collections)
- [ ] Code is unique per store (DB unique constraint enforced)
- [ ] Discount respects start/end dates (not applicable before/after)
- [ ] `usage_limit` is enforced — code rejected after limit reached
- [ ] `per_customer_limit` enforced for logged-in customers (guest = unchecked)
- [ ] `min_order_amount` enforced — code rejected if cart below minimum
- [ ] Checkout: applying a code shows discount in order summary
- [ ] Checkout: placing order records usage + links to order
- [ ] Automatic discount applied silently at checkout if eligible
- [ ] Only one discount applied per order (highest saving wins for automatic)
- [ ] Discount amount stored on order (`discount_amount`, `discount_code`)
- [ ] Admin list shows current usage count and status

---

## Phase 17 — India GST Tax System

### Overview

A complete Goods and Services Tax (GST) engine built specifically for Indian merchants. Every store declares its GSTIN and origin state. Products carry HSN codes and GST rate slabs. At checkout, the system automatically resolves whether to apply CGST+SGST (intra-state) or IGST (inter-state) based on the merchant's and customer's states. Tax-compliant invoices are generated and a GST summary report lets merchants file returns easily.

---

### 17.1 India GST — Primer

| Concept | Description |
|---------|-------------|
| **GSTIN** | 15-digit GST Identification Number. Unique per merchant registration. |
| **HSN Code** | Harmonized System of Nomenclature. A 4–8 digit code that classifies every product. Determines the applicable GST slab. |
| **GST Slabs** | 0%, 5%, 12%, 18%, 28%. Each HSN code falls into exactly one slab. |
| **CGST** | Central GST — collected by the central government. Applied on intra-state sales at half the GST rate. |
| **SGST** | State GST — collected by the state government. Applied on intra-state sales at half the GST rate. |
| **IGST** | Integrated GST — collected by the centre and shared with the destination state. Applied on inter-state sales at the full GST rate. |
| **Intra-state** | Merchant origin state == customer delivery state → CGST + SGST |
| **Inter-state** | Merchant origin state ≠ customer delivery state → IGST |
| **Place of Supply** | For physical goods: the state where the goods are delivered. |
| **B2B Invoice** | Buyer provides GSTIN → invoice shows GSTIN, eligible for input tax credit. |
| **B2C Invoice** | Buyer has no GSTIN → simplified invoice, no ITC claim. |
| **Composition Scheme** | Merchants with turnover < ₹1.5 Cr. Pay flat 1–5% tax, cannot collect GST from buyers. |
| **Reverse Charge (RCM)** | Certain goods/services where the buyer pays the tax. Not applicable to standard ecommerce. |
| **TCS** | Tax Collected at Source — marketplace (us) deducts 1% TCS from merchant payouts when gross turnover > ₹5 Cr. Phase 17 scope: awareness only; implementation deferred to billing phase. |

---

### 17.2 Data Model

#### New Prisma model — `TaxConfig` (per store)

```prisma
model TaxConfig {
  id                String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  tenant_id         String   @db.Uuid
  store_id          String   @unique @db.Uuid

  // GST registration
  gstin             String?  @db.VarChar(15)        // 15-char GSTIN (validated format)
  legal_name        String?  @db.VarChar(200)       // registered business name
  origin_state_code String   @db.VarChar(2)         // 2-letter Indian state code, e.g. "MH"

  // Mode
  is_composition    Boolean  @default(false)         // composition scheme merchant
  composition_rate  Decimal? @db.Decimal(5, 2)      // flat % if composition

  // Display options
  prices_include_tax Boolean @default(false)         // product prices include GST
  show_tax_on_storefront Boolean @default(true)      // show tax breakdown to buyers

  created_at        DateTime @default(now()) @db.Timestamptz(6)
  updated_at        DateTime @updatedAt @db.Timestamptz(6)

  store             Store    @relation(fields: [store_id], references: [id], onDelete: Cascade)
  tenant            Tenant   @relation(fields: [tenant_id], references: [id], onDelete: Cascade)

  @@index([tenant_id])
  @@map("tax_configs")
}
```

#### New model — `TaxRate` (HSN code → GST slab registry)

```prisma
model TaxRate {
  id            String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  tenant_id     String   @db.Uuid
  store_id      String   @db.Uuid

  name          String   @db.VarChar(120)    // e.g. "GST 18% — Electronics"
  hsn_code      String   @db.VarChar(8)      // 4–8 digit HSN
  rate          Decimal  @db.Decimal(5, 2)   // total GST % e.g. 18.00
  // CGST = rate/2, SGST = rate/2, IGST = rate (computed at runtime)

  is_default    Boolean  @default(false)     // store-level default rate
  created_at    DateTime @default(now()) @db.Timestamptz(6)
  updated_at    DateTime @updatedAt @db.Timestamptz(6)

  products      Product[] // products using this rate
  store         Store    @relation(fields: [store_id], references: [id], onDelete: Cascade)
  tenant        Tenant   @relation(fields: [tenant_id], references: [id], onDelete: Cascade)

  @@unique([store_id, hsn_code])
  @@index([tenant_id])
  @@index([store_id])
  @@map("tax_rates")
}
```

#### Schema changes to existing models

**`Product`** — add two columns:
```prisma
tax_rate_id   String?  @db.Uuid    // FK → TaxRate
is_tax_exempt Boolean  @default(false)
```

**`OrderLineItem`** — add tax snapshot columns:
```prisma
tax_rate      Decimal  @default(0) @db.Decimal(5, 2)   // GST % applied
hsn_code      String?  @db.VarChar(8)
cgst_amount   Decimal  @default(0) @db.Decimal(12, 2)
sgst_amount   Decimal  @default(0) @db.Decimal(12, 2)
igst_amount   Decimal  @default(0) @db.Decimal(12, 2)
tax_amount    Decimal  @default(0) @db.Decimal(12, 2)  // total tax for this line
taxable_amount Decimal @default(0) @db.Decimal(12, 2)  // pre-tax price × qty
```

**`Order`** — add tax type + buyer GST:
```prisma
tax_type       String?  @db.VarChar(10)   // 'CGST_SGST' or 'IGST'
buyer_gstin    String?  @db.VarChar(15)   // B2B: buyer enters their GSTIN
cgst_total     Decimal  @default(0) @db.Decimal(12, 2)
sgst_total     Decimal  @default(0) @db.Decimal(12, 2)
igst_total     Decimal  @default(0) @db.Decimal(12, 2)
```

**`Store`** — add:
```prisma
tax_config     TaxConfig?
tax_rates      TaxRate[]
```

#### Reference data — `indian_states` (static, seeded)

A seed file populates 37 Indian state/UT codes:

| code | name |
|------|------|
| AN | Andaman and Nicobar Islands |
| AP | Andhra Pradesh |
| AR | Arunachal Pradesh |
| AS | Assam |
| BR | Bihar |
| CH | Chandigarh |
| CG | Chhattisgarh |
| DH | Dadra and Nagar Haveli and Daman & Diu |
| DL | Delhi |
| GA | Goa |
| GJ | Gujarat |
| HR | Haryana |
| HP | Himachal Pradesh |
| JK | Jammu and Kashmir |
| JH | Jharkhand |
| KA | Karnataka |
| KL | Kerala |
| LA | Ladakh |
| LD | Lakshadweep |
| MP | Madhya Pradesh |
| MH | Maharashtra |
| MN | Manipur |
| ML | Meghalaya |
| MZ | Mizoram |
| NL | Nagaland |
| OD | Odisha |
| PY | Puducherry |
| PB | Punjab |
| RJ | Rajasthan |
| SK | Sikkim |
| TN | Tamil Nadu |
| TS | Telangana |
| TR | Tripura |
| UP | Uttar Pradesh |
| UK | Uttarakhand |
| WB | West Bengal |
| ML | Meghalaya |

---

### 17.3 Tax Calculation Engine

**Module:** `apps/api/src/modules/tax/`

#### `TaxEngine` service — core logic

```typescript
interface TaxLineResult {
  taxable_amount: number;  // pre-tax price × qty
  tax_rate: number;        // total GST %
  hsn_code: string;
  cgst_rate: number;
  sgst_rate: number;
  igst_rate: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  tax_amount: number;      // total
}

interface TaxOrderResult {
  tax_type: 'CGST_SGST' | 'IGST' | 'EXEMPT';
  lines: TaxLineResult[];
  cgst_total: number;
  sgst_total: number;
  igst_total: number;
  tax_total: number;
}
```

**Resolution algorithm:**

```
1. Load store TaxConfig → origin_state_code, is_composition, prices_include_tax
2. For each line item:
   a. Load product → tax_rate_id, is_tax_exempt
   b. If is_tax_exempt OR store.is_composition → tax = 0 for this line
   c. Load TaxRate → hsn_code, rate
   d. Fall back to store default TaxRate if product has no rate assigned
3. Resolve tax_type:
   a. If customer_state_code == origin_state_code → CGST_SGST
   b. Else → IGST
4. For each line:
   a. If prices_include_tax:
      taxable_amount = (price × qty) / (1 + rate/100)
   b. Else:
      taxable_amount = price × qty
   c. If CGST_SGST:
      cgst = round(taxable × rate/2 / 100, 2)
      sgst = round(taxable × rate/2 / 100, 2)
      igst = 0
   d. If IGST:
      cgst = 0; sgst = 0
      igst = round(taxable × rate / 100, 2)
5. Sum all line taxes → order totals
```

**`TaxEngine.calculate(storeId, tenantId, lineItems, customerStateCode)`** — main method called at checkout.

**`TaxEngine.getDefaultRate(tenantId, storeId)`** — returns the store's default TaxRate (the one with `is_default = true`).

---

### 17.4 API — Tax Configuration

**Module endpoints** under `/api/v1/stores/:storeId/tax/`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/tax/config` | Get store tax configuration |
| PUT | `/tax/config` | Create or update tax config (upsert) |
| GET | `/tax/rates` | List tax rates (HSN codes) |
| POST | `/tax/rates` | Create a tax rate |
| PATCH | `/tax/rates/:rateId` | Update rate |
| DELETE | `/tax/rates/:rateId` | Delete rate |
| GET | `/tax/states` | List all Indian states (static reference) |
| POST | `/tax/calculate` | Preview tax calculation for a cart (used by storefront) |

**`UpdateTaxConfigDto`:**
```typescript
gstin?: string               // validated: 15 chars, format ^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$
legal_name?: string
origin_state_code: string    // required, must be valid Indian state code
is_composition?: boolean
composition_rate?: number
prices_include_tax?: boolean
show_tax_on_storefront?: boolean
```

**`CreateTaxRateDto`:**
```typescript
name: string                 // friendly label
hsn_code: string             // 4–8 digits
rate: number                 // 0, 5, 12, 18, or 28
is_default?: boolean         // only one can be default per store
```

**GSTIN validation:** regex `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$`. Extract state code from first two digits (e.g. `27` = Maharashtra).

---

### 17.5 Checkout Integration

**Storefront `placeOrder`** extended:

1. Accept `customer_state_code: string` and `buyer_gstin?: string` in `CheckoutBodyDto`
2. After resolving line item prices, call `TaxEngine.calculate(storeId, tenantId, lineItems, customerStateCode)`
3. Write tax breakdown to each `OrderLineItem` (`cgst_amount`, `sgst_amount`, `igst_amount`, `tax_amount`, `taxable_amount`, `hsn_code`, `tax_rate`)
4. Write order-level tax totals (`cgst_total`, `sgst_total`, `igst_total`, `tax_type`)
5. Compute `order.tax_amount = tax_total` and add to `order.total`

**Storefront checkout page UI additions:**
- State selector dropdown (37 Indian states) — required field, determines tax type
- GSTIN field (optional) — label: "Business GSTIN (for B2B tax invoice)"
- Tax breakdown in order summary:
  ```
  Subtotal (excl. tax):  ₹800.00
  CGST (9%):              ₹72.00   ← if intra-state
  SGST (9%):              ₹72.00
  ─────────────────────────────
  Total:                 ₹944.00
  ```
  OR:
  ```
  IGST (18%):            ₹144.00   ← if inter-state
  ```

---

### 17.6 Tax Invoice

Extend the existing invoice system (Phase 13) to produce GST-compliant invoices.

**Required fields on a GST-compliant invoice:**
- Invoice number (sequential, e.g. `INV/2026-27/00001`)
- Invoice date
- **Supplier details:** legal name, GSTIN, address, state, state code
- **Buyer details:** name, shipping address, state, state code
- **Buyer GSTIN** (B2B only)
- **Line item table:** description, HSN code, qty, unit price, taxable value, GST rate, CGST amt, SGST amt / IGST amt, total
- **Tax summary table:** HSN-wise tax breakdown
- **Totals:** taxable value, CGST, SGST/IGST, total invoice value (in words)
- **IRN / QR code** (future: e-Invoice for turnover > ₹5 Cr — stub for now)

**Invoice number format:** `{prefix}/{FY}/{sequence}` where FY = `2026-27`, sequence = zero-padded 5-digit auto-increment per store.

---

### 17.7 Admin UI

#### Tax Settings page — `apps/admin/app/(dashboard)/stores/[id]/settings/tax/page.tsx`

**Section 1 — GST Registration**
```
GSTIN:          [_______________]   e.g. 27AABCU9603R1ZM
Legal Name:     [_______________]
Origin State:   [▼ Maharashtra   ]   dropdown of 37 states
```
- GSTIN validated in real-time with regex
- State code auto-filled from GSTIN first two digits when GSTIN is entered

**Section 2 — Tax Preferences**
```
[✓] Prices include GST
[✓] Show tax breakdown on storefront checkout
[ ] Composition scheme merchant
    Composition rate: [  ] %
```

**Section 3 — Tax Rates (HSN Codes)**
- Table: Name | HSN Code | Rate | Default | Actions
- "Add Rate" button opens inline form
- Preset buttons: "Add 5% GST", "Add 12% GST", "Add 18% GST", "Add 28% GST" — pre-fill rate, user enters HSN and name
- "Set as Default" toggle — only one can be default
- Validation: HSN must be 4–8 numeric digits; rate must be 0, 5, 12, 18, or 28

**Section 4 — Preview Calculator**
```
Test state:     [▼ Delhi (DL)    ]
Cart value:     [₹ 1000         ]
Tax rate:       [18%            ]
─────────────────────────────────
Tax type:       IGST (inter-state, MH → DL)
IGST:           ₹180.00
Total:          ₹1,180.00
```
Live calculation — updates on change.

#### Product tax assignment — extend product form

In `stores/[id]/products/[productId]/page.tsx`, add a **Tax** section:
```
Tax Rate:   [▼ GST 18% — Electronics (HSN 8471)  ]   ← dropdown of store tax rates
            [ ] Exempt from GST
```

#### Order detail — tax breakdown

In `stores/[id]/orders/[orderId]/page.tsx`, extend the order summary:
```
Subtotal (taxable):   ₹800.00
CGST (9%):             ₹72.00
SGST (9%):             ₹72.00
─────────────────────────────
Total:                ₹944.00
```
And in the line items table, add HSN Code and Tax columns.

#### GST Report page — `apps/admin/app/(dashboard)/stores/[id]/reports/gst/page.tsx`

- Date range filter (default: current financial quarter)
- **Summary cards:** Total Taxable Value | Total CGST | Total SGST | Total IGST | Total Tax
- **GSTR-1 summary table** (outward supplies):

| HSN Code | Description | UQC | Total Qty | Taxable Value | Rate | CGST | SGST | IGST |
|----------|-------------|-----|-----------|---------------|------|------|------|------|
| 8471 | Electronics | NOS | 10 | ₹10,000 | 18% | ₹900 | ₹900 | — |
| 6203 | Apparel | NOS | 25 | ₹12,500 | 12% | — | — | ₹1,500 |

- Export as CSV (for filing in GSTN portal)
- Filter by: B2B / B2C, intra-state / inter-state, HSN code

---

### 17.8 Storefront Checkout UI

**New fields added to checkout Step 1:**

```
Delivery State *
[▼ Select your state...]

Business GSTIN (optional)
[_______________]
For B2B tax invoices. Your GSTIN appears on the invoice.
```

**Live tax preview in order summary sidebar:**
- Updates when state is selected
- Shows tax type badge: `CGST + SGST` (intra) or `IGST` (inter)

```
Subtotal:          ₹800.00
GST (CGST 9%):      ₹72.00
GST (SGST 9%):      ₹72.00
Shipping:            ₹50.00
─────────────────────────
Total:             ₹994.00
```

---

### 17.9 SDK additions

```typescript
// Tax config
getTaxConfig(storeId)
updateTaxConfig(storeId, body)
listTaxRates(storeId)
createTaxRate(storeId, body)
updateTaxRate(storeId, rateId, body)
deleteTaxRate(storeId, rateId)
listIndianStates()            // static list endpoint
previewTaxCalculation(storeId, body: { state_code, line_items })
// GST report
getGstReport(storeId, params: { from, to, type? })
exportGstReport(storeId, params)  // returns CSV blob
```

---

### 17.10 Implementation Order

1. **DB migration** — Add `tax_configs`, `tax_rates` tables + columns on `products`, `order_line_items`, `orders`.
2. **`TaxModule`** — `TaxEngine` service + config/rates CRUD API + Indian states reference endpoint.
3. **Product form** — Add tax rate dropdown + exempt toggle.
4. **Checkout integration** — State selector, GSTIN field, `TaxEngine.calculate()` in `placeOrder`, tax on order line items.
5. **Invoice update** — GST-compliant invoice template with HSN table.
6. **Admin Tax Settings page** — Config form + tax rates table + live preview calculator.
7. **Order detail** — Tax breakdown in summary + HSN column in line items.
8. **GST Report page** — GSTR-1 summary + CSV export.
9. **SDK** — All tax methods.
10. **Storefront** — State selector + live tax preview in checkout.

---

### 17.11 Acceptance Criteria

- [ ] Merchant can save GSTIN + origin state in Tax Settings
- [ ] GSTIN format validated (15-char regex)
- [ ] Merchant can create tax rates with HSN codes and GST slabs (0/5/12/18/28%)
- [ ] One tax rate can be set as store default
- [ ] Products can be assigned a specific tax rate or marked exempt
- [ ] Checkout: state selector shown and required for tax calculation
- [ ] Intra-state order → CGST + SGST applied (each = rate/2)
- [ ] Inter-state order → IGST applied (= full rate)
- [ ] Exempt products → no tax applied
- [ ] Composition scheme merchants → no tax collected from buyers
- [ ] `prices_include_tax = true` → tax extracted from price, not added on top
- [ ] Tax snapshot stored on each `OrderLineItem` (HSN, rate, CGST, SGST, IGST)
- [ ] Tax totals stored on `Order` (cgst_total, sgst_total, igst_total, tax_type)
- [ ] Tax invoice shows all GST-required fields including HSN-wise breakdown
- [ ] GST report shows GSTR-1 compatible summary with CSV export
- [ ] Order detail in admin shows tax type and component breakdown
- [ ] Live tax preview calculator in admin Tax Settings page

---

## Phase 18 — Storefront Theme Customization

### Overview

A full no-code theme customization system modelled on StoreHippo's approach. Merchants pick a theme from a built-in library, then use a split-pane customizer to control colors, typography, header/footer settings, per-page section visibility and order, hero banner slides, and custom CSS — all without touching code. Changes are saved as a draft and published in one click to make them live.

The existing `Theme`, `StoreTheme`, and `ThemeSettings` Prisma models from Phase 11 provide the foundation. Phase 18 extends them with banner slides, per-page section config, and a full API + admin UI.

---

### 18.1 Reference UI (from screenshots)

| Screen | Description |
|--------|-------------|
| **Themes page** | Shows active "Default Theme" with device preview. Below it a "Theme Library" of installed themes — each has Customize / Preview / ⋮ menu |
| **Customizer — Widgets tab** | Left panel lists page hierarchy: header, home, ms.slides, ms.banner… Clicking a widget opens its inline settings. Right side = live iframe preview |
| **Customizer — Settings tab** | Global design controls: Colors, Typography, Header, Home, Footer, Sidebar, Category, Product, More Variables |
| **Customizer — Options tab** | Per-page layout options: Header, Home, Footer, Product grid item, Register, Product, Checkout, Login, Category, Mobile header, Order history, Collection, Language, Currency |
| **Widget editor** | Full-screen code editor for a single widget — Template / Controller / CSS / Options tabs (advanced, Phase 18B) |

---

### 18.2 Data Model

#### Extend `StoreTheme` (already in schema)

Add three columns:
```prisma
sections_config  Json  @default("{}")   // draft sections per page
custom_css       String?  @db.Text      // custom CSS overrides (draft)
published_css    String?  @db.Text      // published CSS
```

The existing `customizations` column holds draft design settings JSON.
The existing `published_customizations` column holds the live settings JSON.

#### New table — `theme_banners`

```prisma
model ThemeBanner {
  id               String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  tenant_id        String   @db.Uuid
  store_id         String   @db.Uuid
  store_theme_id   String   @db.Uuid        // FK → StoreTheme.id

  image_url        String   @db.Text
  mobile_image_url String?  @db.Text
  title            String?  @db.VarChar(200)
  subtitle         String?  @db.VarChar(400)
  cta_text         String?  @db.VarChar(60)
  cta_url          String?  @db.VarChar(500)
  text_position    String   @default("center") @db.VarChar(10)  // left|center|right
  overlay_opacity  Decimal  @default(0.3) @db.Decimal(3,2)
  position         Int      @default(0)
  is_active        Boolean  @default(true)
  created_at       DateTime @default(now()) @db.Timestamptz(6)
  updated_at       DateTime @updatedAt @db.Timestamptz(6)

  store_theme      StoreTheme @relation(fields: [store_theme_id], references: [id], onDelete: Cascade)
  store            Store      @relation(fields: [store_id], references: [id], onDelete: Cascade)
  tenant           Tenant     @relation(fields: [tenant_id], references: [id], onDelete: Cascade)

  @@index([store_theme_id])
  @@index([tenant_id])
  @@map("theme_banners")
}
```

#### Built-in themes — `themes` table seed

Three built-in themes seeded at startup (idempotent upsert):

| slug | name | Description |
|------|------|-------------|
| `minimal` | Minimal | Clean white layout, Indigo accent, Inter font. Default. |
| `fashion` | Fashion | Bold dark header, Rose accent, Playfair Display headings |
| `classic` | Classic | Traditional ecommerce, Blue accent, sidebar nav |

Each theme has a `config_schema` JSON that declares which settings panels are available and their defaults.

---

### 18.3 Settings JSON Schema

`StoreTheme.customizations` (draft) and `published_customizations` (live) share this structure:

```jsonc
{
  "colors": {
    "primary":    "#6366f1",   // buttons, links, highlights
    "secondary":  "#f43f5e",   // badges, sale labels
    "accent":     "#8b5cf6",   // hover states
    "background": "#ffffff",   // page background
    "surface":    "#f9fafb",   // cards, sidebars
    "text":       "#111827",   // body text
    "muted":      "#6b7280",   // labels, metadata
    "border":     "#e5e7eb"    // dividers, input borders
  },
  "typography": {
    "heading_font":    "Inter",     // Google Font name or "system"
    "body_font":       "Inter",
    "base_size":       "16",        // px, no unit
    "heading_weight":  "700",
    "body_weight":     "400",
    "letter_spacing":  "0"          // em
  },
  "header": {
    "show_announcement_bar": true,
    "announcement_text":     "Free shipping on orders over ₹999",
    "logo_url":              null,
    "logo_width":            140,
    "sticky_header":         true,
    "show_search":           true,
    "show_cart_count":       true,
    "nav_layout":            "horizontal"   // horizontal|vertical|hamburger
  },
  "home": {
    "show_hero_banner":        true,
    "show_featured_products":  true,
    "show_collection_grid":    true,
    "show_newsletter":         true,
    "featured_product_count":  8,
    "collection_columns":      3
  },
  "product": {
    "image_layout":    "gallery",    // gallery|single|thumbnails-left
    "show_breadcrumb": true,
    "show_sku":        true,
    "show_brand":      true,
    "show_related":    true,
    "related_count":   4,
    "image_zoom":      true
  },
  "category": {
    "default_layout":       "grid",   // grid|list
    "items_per_row":        3,        // 2|3|4
    "show_sidebar_filters": true,
    "show_sort_bar":        true,
    "show_product_count":   true
  },
  "footer": {
    "copyright_text":   "© 2026 {store_name}. All rights reserved.",
    "show_social_links": true,
    "instagram":  "",
    "facebook":   "",
    "twitter":    "",
    "youtube":    "",
    "whatsapp":   ""
  },
  "checkout": {
    "show_order_summary":    true,
    "allow_coupon":          true,
    "show_trust_badges":     true
  }
}
```

---

### 18.4 Sections (Widgets) JSON Schema

`StoreTheme.sections_config` stores per-page section arrays:

```jsonc
{
  "home": [
    { "id": "hero",       "type": "hero_banner",        "visible": true,  "label": "Hero Banner",         "settings": { "autoplay": true, "interval": 5 } },
    { "id": "fp",         "type": "featured_products",  "visible": true,  "label": "Featured Products",   "settings": { "title": "Featured Products", "count": 8 } },
    { "id": "collections","type": "collection_grid",    "visible": true,  "label": "Shop by Category",    "settings": { "title": "Shop by Category", "columns": 3 } },
    { "id": "img-text",   "type": "image_with_text",    "visible": false, "label": "Image + Text Block",  "settings": { "image_url": "", "heading": "", "body": "", "cta_text": "", "cta_url": "", "image_side": "left" } },
    { "id": "text",       "type": "text_block",          "visible": false, "label": "Rich Text Block",     "settings": { "content": "", "alignment": "center" } },
    { "id": "newsletter", "type": "newsletter_signup",  "visible": true,  "label": "Newsletter",          "settings": { "title": "Subscribe & Save", "subtitle": "Get 10% off your first order", "button_text": "Subscribe" } },
    { "id": "trust",      "type": "trust_badges",       "visible": true,  "label": "Trust Badges",        "settings": { "show_shipping": true, "show_returns": true, "show_secure": true } }
  ],
  "product": [
    { "id": "detail",    "type": "product_detail",    "visible": true, "label": "Product Detail",    "settings": {} },
    { "id": "tabs",      "type": "product_tabs",      "visible": true, "label": "Description Tabs",  "settings": { "tabs": ["Description","Specifications","Shipping"] } },
    { "id": "related",   "type": "related_products",  "visible": true, "label": "Related Products",  "settings": { "count": 4, "title": "You May Also Like" } },
    { "id": "viewed",    "type": "recently_viewed",   "visible": true, "label": "Recently Viewed",   "settings": { "count": 6 } }
  ],
  "category": [
    { "id": "listing",   "type": "product_listing",   "visible": true, "label": "Product Grid",      "settings": {} },
    { "id": "promo",     "type": "category_banner",   "visible": false,"label": "Category Banner",   "settings": { "image_url": "", "text": "" } }
  ]
}
```

**Available section types:**

| Type | Label | Configurable Settings |
|------|-------|----------------------|
| `hero_banner` | Hero Banner | autoplay, interval, height (full/large/medium), slides managed via `theme_banners` table |
| `featured_products` | Featured Products | title, count (4/8/12), show_price, show_badge |
| `collection_grid` | Collection Grid | title, columns (2/3/4), show_description |
| `image_with_text` | Image + Text | image_url, heading, body, cta_text, cta_url, image_side (left/right) |
| `text_block` | Rich Text Block | content (HTML), alignment (left/center/right) |
| `newsletter_signup` | Newsletter | title, subtitle, button_text, background_color |
| `trust_badges` | Trust Badges | show_shipping, show_returns, show_secure, show_cod |
| `product_detail` | Product Detail | (core, always visible) |
| `product_tabs` | Description Tabs | tabs array (Description/Specifications/Shipping/Reviews) |
| `related_products` | Related Products | count, title |
| `recently_viewed` | Recently Viewed | count |
| `product_listing` | Product Grid | (core) |
| `category_banner` | Category Banner | image_url, text, overlay |

---

### 18.5 API Endpoints

All under `/api/v1/stores/:storeId/theme/` (TenantGuard):

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/theme` | Get active StoreTheme + draft settings + sections |
| `GET` | `/theme/library` | List all themes in library + which are installed |
| `POST` | `/theme/install` | Body: `{ theme_id }` — install a theme for this store |
| `POST` | `/theme/:storeThemeId/activate` | Set this as the active theme |
| `GET` | `/theme/settings` | Get draft customizations JSON |
| `PUT` | `/theme/settings` | Update (merge) draft customizations |
| `GET` | `/theme/sections` | Get sections_config JSON |
| `PUT` | `/theme/sections/:page` | Replace sections array for a page |
| `POST` | `/theme/publish` | Copy draft → published, emit `theme.published` event |
| `POST` | `/theme/discard` | Reset draft to published state |
| `GET` | `/theme/css` | Get custom CSS |
| `PUT` | `/theme/css` | Update custom CSS |
| `GET` | `/theme/banners` | List hero banner slides |
| `POST` | `/theme/banners` | Create slide |
| `PUT` | `/theme/banners/:id` | Update slide |
| `PATCH` | `/theme/banners/reorder` | Body: `{ ids: string[] }` — reorder slides |
| `DELETE` | `/theme/banners/:id` | Delete slide |

**Public storefront endpoint** (no auth):
```
GET /api/storefront/v1/:handle/theme-config
```
Returns `published_customizations`, `sections_config` (published), `published_css`, theme slug and any public banner data. This is what the storefront reads to apply design tokens.

---

### 18.6 Admin UI — Themes Library Page

**Route:** `apps/admin/app/(dashboard)/stores/[id]/themes/page.tsx`

```
┌─────────────────────────────────────────────────────┐
│  Themes                                             │
│                                                     │
│  ┌─── Active Theme ─────────────────────────────┐  │
│  │  MINIMAL                              [Customize] │
│  │  [device mockup preview of storefront]        │  │
│  └──────────────────────────────────────────────┘  │
│                                                     │
│  ┌─── Theme Library ───────────────────────────┐   │
│  │  [Fashion card]  [Classic card]  [+ More]   │   │
│  │  Customize  Preview ⋮            Preview ⋮  │   │
│  └──────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

Each theme card shows:
- Thumbnail image
- Theme name + version
- "Active" badge (if it is)
- **Customize** button → navigates to `/stores/:id/customize?theme=:storeThemeId`
- **Preview** button → opens storefront in new tab with `?preview_theme=:storeThemeId`
- ⋮ menu → Set as Default / Rename / Remove

---

### 18.7 Admin UI — Customizer Page

**Route:** `apps/admin/app/(dashboard)/stores/[id]/customize/page.tsx`

Full-page layout (no standard dashboard chrome):

```
┌────────────────────────────────────────────────────────────────────┐
│  ← Back   [Theme: Minimal ▾]   [Widgets | Settings | Options]   [Discard] [Publish ●] │
├──────────────────────┬─────────────────────────────────────────────┤
│  LEFT PANEL (280px)  │  PREVIEW PANEL (flex: 1)                    │
│                      │                                              │
│  (context depends    │  ┌─── Device Toggle ───────────────┐        │
│   on active tab)     │  │  [🖥️  Desktop]  [📱 Mobile]      │        │
│                      │  └─────────────────────────────────┘        │
│                      │                                              │
│                      │  <iframe src="/storefront-preview-url"       │
│                      │    style="width:100%;height:calc(100vh-60px)">│
│                      │  </iframe>                                   │
└──────────────────────┴─────────────────────────────────────────────┘
```

**Publish button** — green dot when there are unpublished changes, gray when in sync.

---

#### 18.7.1 Widgets Tab

Left panel lists pages and their sections:

```
▼ home
    ● Hero Banner          [👁] [⬆] [⬇]  ← visible, reorder
    ● Featured Products    [👁] [⬆] [⬇]
    ● Collection Grid      [👁] [⬆] [⬇]
    ○ Image + Text         [👁] [⬆] [⬇]  ← hidden (eye closed)
    ○ Rich Text Block      [👁] [⬆] [⬇]
    ● Newsletter           [👁] [⬆] [⬇]
    ● Trust Badges         [👁] [⬆] [⬇]
▶ product
▶ category
```

Clicking a section row expands **inline section settings** below it:

- `hero_banner` → shows "Manage Slides" button → opens slide manager modal
- `featured_products` → Title text input + Count select (4/8/12)
- `collection_grid` → Title + Columns (2/3/4) select
- `image_with_text` → Image URL + Heading + Body textarea + CTA text/URL + Side toggle
- `text_block` → Content textarea (plain text) + Alignment radio
- `newsletter_signup` → Title + Subtitle + Button text
- `trust_badges` → 4 checkboxes (Shipping / Returns / Secure / COD)

**Move up/down buttons** reorder within the page's sections array.

**Toggle visibility** (eye icon) sets `visible: true/false` without removing the section.

**Slide Manager** (for hero_banner):
- Table of slides: thumbnail, title, CTA, position, active toggle
- Add Slide → form: image URL, mobile image URL, title, subtitle, CTA text, CTA URL, text position, overlay %
- Drag handles to reorder (PATCH `/theme/banners/reorder`)
- Delete button per slide

---

#### 18.7.2 Settings Tab

Accordion sections, each auto-saves to draft on blur/change:

**Colors** section:
```
Primary Color    [████] #6366f1   ← <input type="color"> + hex text input
Secondary Color  [████] #f43f5e
Accent Color     [████] #8b5cf6
Background       [████] #ffffff
Surface          [████] #f9fafb
Text             [████] #111827
Muted            [████] #6b7280
Border           [████] #e5e7eb
                         [Reset to theme defaults]
```

**Typography** section:
```
Heading Font   [▼ Inter              ]   ← Select from 10 Google Fonts
Body Font      [▼ Inter              ]
Base Size      [16] px
Heading Weight [▼ 700 — Bold         ]
```

Available fonts: Inter, Roboto, Poppins, Lato, Montserrat, Playfair Display, Raleway, Open Sans, Nunito, DM Sans

**Header** section:
```
Announcement Bar  [✓] Enabled
Announcement Text [Free shipping on orders over ₹999]
Logo URL          [https://...]
Logo Width        [140] px
Sticky Header     [✓]
Show Search Bar   [✓]
Show Cart Count   [✓]
Navigation Layout [▼ Horizontal]
```

**Home** / **Product** / **Category** / **Footer** — similar form fields matching the settings JSON schema above.

**Custom CSS** tab (at bottom of Settings):
```
/* Add custom CSS overrides */
[Monospace textarea — 200px tall]
```
Saved separately via `PUT /theme/css`.

---

#### 18.7.3 Options Tab

Per-page layout toggles (no inline preview refresh needed — these affect page structure):

| Page | Options |
|------|---------|
| **Header** | Logo position (left/center), Show top bar, Navigation style |
| **Home** | Hero height (full/large/medium), Show countdown timer |
| **Footer** | Footer column layout (2/3/4 cols), Show back-to-top button |
| **Product** | Image layout (gallery/single/thumbnails-left), Show breadcrumb, Tab layout |
| **Category** | Default view (grid/list), Items per row, Sidebar position (left/right/hidden) |
| **Checkout** | Show order summary sidebar, Allow coupon code, Show trust badges |
| **Mobile Header** | Show bottom nav bar, Hamburger icon style |

Each option is a toggle, radio group, or select — saves to `customizations` JSON draft.

---

### 18.8 Storefront Integration

The storefront reads theme config at page load via `getStoreConfig()`:

```typescript
// apps/storefront/lib/theme.ts
export async function getThemeConfig(handle: string): Promise<ThemeConfig> {
  const res = await fetch(`${API}/api/storefront/v1/${handle}/theme-config`, {
    next: { revalidate: 60 },  // ISR: revalidate every 60s
  });
  return res.json().then(d => d.data ?? DEFAULT_THEME_CONFIG);
}
```

The root `layout.tsx` injects CSS variables into `<head>`:

```tsx
// CSS vars from theme settings → injected into :root
const cssVars = buildCssVars(themeConfig.settings.colors, themeConfig.settings.typography);
// e.g. --color-primary: #6366f1; --color-accent: #8b5cf6; ...
<style>{`:root { ${cssVars} }`}</style>
{themeConfig.custom_css && <style>{themeConfig.custom_css}</style>}
```

The storefront already uses `var(--color-accent)`, `var(--color-text)` etc. throughout — so color changes take effect immediately.

**Font loading:** If a Google Font is selected, inject a `<link>` to fonts.googleapis.com in layout.

**Section rendering:** Home page reads `sections_config.home`, filters `visible: true`, renders in order:
```tsx
{sections.home.filter(s => s.visible).map(section => (
  <SectionRenderer key={section.id} section={section} />
))}
```

`SectionRenderer` is a switch on `section.type` → renders the appropriate component.

**Hero banners:** `hero_banner` section fetches `GET /storefront/v1/:handle/theme-config` which includes the banners array in the response.

**Preview mode:** When `?preview_theme=:storeThemeId` is present, storefront loads `customizations` (draft) instead of `published_customizations`. The iframe in the customizer passes this query param.

---

### 18.9 SDK Additions

```typescript
// Theme library
getThemeLibrary(storeId)
installTheme(storeId, body: { theme_id })
activateTheme(storeId, storeThemeId)

// Customizer
getThemeCustomizer(storeId)           // settings + sections + css
updateThemeSettings(storeId, body)    // partial merge
getThemeSections(storeId)
updateThemeSections(storeId, page, sections)
publishTheme(storeId)
discardThemeChanges(storeId)
getCustomCss(storeId)
updateCustomCss(storeId, css)

// Banners
listThemeBanners(storeId)
createThemeBanner(storeId, body)
updateThemeBanner(storeId, bannerId, body)
reorderThemeBanners(storeId, ids)
deleteThemeBanner(storeId, bannerId)
```

---

### 18.10 Implementation Order

1. **DB migration** — Add `sections_config`, `custom_css`, `published_css` to `store_themes`. Add `theme_banners` table with RLS.
2. **Seed built-in themes** — Prisma seed file: Minimal, Fashion, Classic themes with `config_schema` and `thumbnail_url`.
3. **ThemeModule API** — All 17 admin endpoints + public `theme-config` storefront endpoint.
4. **Admin Themes Library page** — `/stores/[id]/themes/` — browse, install, activate.
5. **Admin Customizer page** — `/stores/[id]/customize/` — Widgets / Settings / Options tabs + iframe preview.
6. **Slide Manager** — Banner CRUD inside Widgets tab.
7. **Storefront integration** — `getThemeConfig()`, CSS variable injection, `SectionRenderer`, font loading, preview mode.
8. **SDK** — All theme methods.
9. **Nav link** — Add "Themes" to store nav.

---

### 18.11 Acceptance Criteria

- [ ] 3 built-in themes seeded (Minimal, Fashion, Classic)
- [ ] Merchant can install and activate a theme from the library
- [ ] Active theme previewed as a device mockup on the themes page
- [ ] Customizer opens with Widgets / Settings / Options tabs
- [ ] Changing a color in Settings tab updates the iframe preview
- [ ] Sections can be shown/hidden and reordered in Widgets tab
- [ ] Each section type has the correct inline settings form
- [ ] Hero banner slides can be created, edited, reordered, deleted
- [ ] Custom CSS field saved and applied to storefront
- [ ] Publish button pushes draft → published_customizations
- [ ] Discard button resets draft to published state
- [ ] Publish button shows green dot indicator when unpublished changes exist
- [ ] Storefront reads published theme config on load (ISR, 60s revalidation)
- [ ] CSS variables injected into storefront `<head>` from theme colors
- [ ] Google Font loaded from settings typography selection
- [ ] Sections rendered in order from `sections_config.home`, hidden sections skipped
- [ ] Preview mode (`?preview_theme=...`) loads draft settings in iframe
- [ ] Desktop / Mobile toggle in customizer resizes the preview iframe

---

## Phase 19 — SaaS Subscription Billing

### Overview

Self-managed subscription billing for the SaaS platform itself (not merchant order payments). Three-tier plan structure with 7-day free trial, automatic suspension on expiry, daily dunning scheduler, and a full billing UI for merchants.

### 19.1 Plans

| Plan | Price/mo | Price/yr | Stores | Products | Trial |
|------|----------|----------|--------|----------|-------|
| Starter | ₹999 | ₹9,990 | 1 | 100 | 7 days |
| Growth | ₹2,499 | ₹24,990 | 3 | 1,000 | 7 days |
| Pro | ₹5,999 | ₹59,990 | Unlimited | Unlimited | 7 days |

### 19.2 Subscription Lifecycle

```
Register → [trialing, 7 days] → trial_ends_at passes → [paused] → Subscribe → [active]
                                                                              → Cancel → [cancelled at period end]
```

### 19.3 Components Built

| Component | File | Description |
|-----------|------|-------------|
| Plan seed migration | `20260706100000_phase19_billing_seed` | INSERT 3 plans ON CONFLICT DO NOTHING |
| Auto-trial on signup | `auth.service.ts` | After tenant creation, create trialing subscription on Starter plan |
| Plans endpoint | `GET /api/v1/billing/plans` | Public plans listing (added to BillingController) |
| Subscribe alias | `POST /api/v1/billing/subscribe` | SDK-compatible alias for `/billing/subscription/subscribe` |
| Cancel alias | `POST /api/v1/billing/cancel` | SDK-compatible alias for `/billing/subscription/cancel` |
| Subscription Guard | `subscription.guard.ts` | Checks paused status; auto-pauses expired trials |
| Dunning Scheduler | `billing.scheduler.ts` | Daily setInterval: auto-pause expired trials, log 2-day warnings |
| Admin Billing UI | `billing/page.tsx` | Trial countdown, plan cards, invoice table, cancel flow |

### 19.4 Key Design Decisions

- **Self-managed (no Stripe):** Subscriptions created directly in DB. Stripe can be layered on top later by replacing the `subscribe()` service method.
- **`paused` = suspended:** The `SubscriptionStatus` Prisma enum has `paused` (not `suspended`). When trial expires, status becomes `paused`.
- **SubscriptionGuard not global:** Billing page must remain accessible to paused accounts (chicken-and-egg). Guard is exported for opt-in use by feature controllers.
- **`@nestjs/schedule` not used:** Replaced with `setInterval` in `OnApplicationBootstrap` to avoid an extra dependency.

---

## Phase 20 — Admin UI Brand Redesign (OrangeMantra Theme)

### Overview

A full visual overhaul of the admin dashboard to match OrangeMantra's brand identity. Transforms the current minimal gray-toned UI into a professional, branded product using OrangeMantra's signature orange palette, a modern sidebar with icons and grouped navigation, an improved header, and polished component styling throughout.

**Brand reference:** https://www.orangemantra.com — Primary orange + deep dark sidebar.

---

### 20.1 Brand Color System

Extracted from OrangeMantra logo and website:

| Token | Hex | Usage |
|-------|-----|-------|
| `brand-orange` | `#E8590C` | Primary actions, active states, CTA buttons |
| `brand-orange-light` | `#F97316` | Hover states, badges |
| `brand-orange-pale` | `#FFF7ED` | Subtle backgrounds, active nav bg |
| `brand-dark` | `#111827` | Sidebar background, main text |
| `brand-dark-mid` | `#1F2937` | Sidebar hover, card dark bg |
| `brand-gray` | `#F3F4F6` | Page background |
| `brand-muted` | `#6B7280` | Muted text, inactive nav labels |
| `brand-border` | `#E5E7EB` | Card and input borders |
| `brand-white` | `#FFFFFF` | Content area background |

**Tailwind CSS variable mapping** (`globals.css`):

```css
:root {
  --primary: 22 89% 47%;             /* #E8590C orange */
  --primary-foreground: 0 0% 100%;   /* white on orange */
  --background: 220 14% 96%;         /* light gray page bg */
  --card: 0 0% 100%;
  --accent: 25 100% 97%;             /* #FFF7ED orange pale */
  --accent-foreground: 22 89% 40%;   /* dark orange text */
  --ring: 22 89% 47%;
  --sidebar-bg: 220 13% 9%;          /* #111827 dark */
  --sidebar-hover: 220 13% 15%;      /* #1F2937 */
  --sidebar-active-bg: 25 100% 97%;  /* pale orange */
  --sidebar-active-text: 22 89% 40%;
  --sidebar-text: 215 20% 65%;       /* muted light gray */
  --sidebar-text-muted: 215 15% 45%;
}
```

---

### 20.2 Layout Architecture

**Before (current):**
```
┌─────────────────────────────────────────────┐
│  header: "OMS SaaS"  StoreSwitcher  [Sign out]│
├──────────────┬──────────────────────────────┤
│ aside 224px  │  main content               │
│ plain links  │                             │
└──────────────┴──────────────────────────────┘
```

**After (Phase 20):**
```
┌───────┬──────────────────────────────────────┐
│  side │  topbar: breadcrumb + user + bell    │
│  bar  ├──────────────────────────────────────┤
│  256px│  main content area                  │
│       │  (white card bg, rounded corners)   │
│  dark │                                     │
│  bg   │                                     │
└───────┴──────────────────────────────────────┘
```

- Sidebar: **256px**, dark background (`#111827`), fixed/sticky
- Topbar: **64px**, white with bottom border, replaces current header
- Content: white background with `rounded-xl` cards

---

### 20.3 Sidebar Design

#### Header section (top of sidebar)
```
┌─────────────────────────────┐
│  [🟠 Logo]  OMS SaaS        │  ← logo image + brand name
│  [Store switcher dropdown]  │  ← tenant/store selector
└─────────────────────────────┘
```

Logo: use company logo image or styled text mark with orange dot.
Store switcher: moved from topbar into sidebar below logo.

#### Navigation groups

```
WORKSPACE
  🏠  Dashboard
  🚀  Onboarding

ACCOUNT
  💳  Billing
  👥  Team
  ⚙️  Settings

─── [Store name] ────────────────  ← divider when inside a store
COMMERCE
  📦  Orders
  📊  Reports
  👤  Customers

CATALOG
  🛍️  Products
  📁  Collections

CONTENT & MARKETING
  📄  Pages
  📝  Blog
  🧭  Menus
  🏷️  Discounts
  📣  Campaigns

STORE CONFIG
  🚢  Shipping
  🌐  Domains
  🎨  Themes
  🔧  Settings
  📊  Tax Settings
  📑  GST Report
  🔗  Webhooks
```

#### Active state
- Background: `bg-orange-50` (pale orange)
- Text: `text-orange-700` (dark orange)
- Left border: `border-l-2 border-orange-500`
- Icon: orange tinted

#### Hover state
- Background: `bg-white/5` (subtle white on dark)
- Text: `text-white`

#### Collapsed state (future): icons only at 64px

---

### 20.4 Topbar Design

```
┌─────────────────────────────────────────────────────────┐
│  [← Breadcrumb: Dashboard / Stores / My Store / Orders] │
│                            [🔔]  [👤 prog.dky@gmail.com]│
└─────────────────────────────────────────────────────────┘
```

- Height: 64px
- Background: white, `border-b`
- Left: dynamic breadcrumb based on current path
- Right: notification bell icon + user email + sign out
- User avatar: initials circle in orange (`#E8590C`)

---

### 20.5 Component Updates

| Component | Change |
|-----------|--------|
| `Button` (primary) | Orange background `#E8590C`, white text, rounded-lg |
| `Button` (outline) | Orange border + orange text |
| `Badge` (active/success) | Green-100/green-800 (unchanged) |
| `Badge` (orange/warning) | Orange-100/orange-800 using brand orange |
| `Card` | White bg, `rounded-xl`, subtle shadow `shadow-sm` |
| `Input` | Ring color: brand orange on focus |
| `Table` | Header row: `bg-gray-50`, hover row: `bg-orange-50/30` |
| `Alert` (destructive) | Red (unchanged) |
| `Tabs` | Active tab: orange underline + orange text |
| Page title | `text-2xl font-bold text-gray-900` |
| Section header | `text-sm font-semibold uppercase tracking-wider text-gray-500` |

---

### 20.6 Login / Auth Pages

Update the login and signup pages to use the brand:
- Left panel: dark orange gradient with OrangeMantra logo + tagline
- Right panel: white with centered form
- Primary button: brand orange
- Forgot password link: orange text

---

### 20.7 Dashboard Page Improvements

Improve the main dashboard (`/dashboard`) with:
- **KPI cards row**: Total Revenue, Active Stores, Orders Today, Customers
  - Card style: white, `rounded-xl`, shadow, colored icon in orange-tinted circle
- **Quick actions**: "Create Store", "Add Product", "View Orders" — orange CTA cards
- **Recent activity feed**: last 5 orders/events in a timeline
- **Trial banner** (if trialing): orange gradient banner with trial days remaining

---

### 20.8 Storefront-aware Header

When inside a store context, the topbar shows:
```
[← Back to Stores]  /  [Store Name] — store-level breadcrumb
                                     [🌐 View Store ↗]  [🔔]  [👤]
```

"View Store" button: opens `http://localhost:3001/{storeHandle}` in new tab.

---

### 20.9 Files to Create / Modify

| File | Action | Description |
|------|--------|-------------|
| `apps/admin/app/globals.css` | Modify | CSS variables — brand orange palette |
| `apps/admin/tailwind.config.ts` | Modify | Extend with brand color tokens |
| `apps/admin/app/(dashboard)/layout.tsx` | Rewrite | Dark sidebar + topbar layout |
| `apps/admin/app/(dashboard)/_components/nav.tsx` | Rewrite | Icon-based grouped navigation |
| `apps/admin/app/(dashboard)/_components/sidebar.tsx` | Create | Sidebar shell with logo + nav |
| `apps/admin/app/(dashboard)/_components/topbar.tsx` | Create | Topbar with breadcrumb + user |
| `apps/admin/app/(dashboard)/_components/store-switcher.tsx` | Modify | Style for dark sidebar |
| `apps/admin/app/(dashboard)/dashboard/page.tsx` | Improve | KPI cards + quick actions |
| `apps/admin/app/(auth)/login/page.tsx` | Improve | Branded two-panel layout |

---

### 20.10 Icon Library

Use `lucide-react` (already installed). Key icons:

```typescript
import {
  LayoutDashboard, Rocket, CreditCard, Users, Settings,
  ShoppingCart, BarChart2, User, Package, FolderOpen,
  FileText, BookOpen, Navigation, Tag, Megaphone,
  Truck, Globe, Palette, Wrench, Receipt, FileSpreadsheet,
  Webhook, ChevronDown, Bell, LogOut, Store, ArrowLeft,
  ExternalLink, TrendingUp, ShoppingBag, UserCheck,
} from 'lucide-react';
```

---

### 20.11 Acceptance Criteria

- [ ] Sidebar is dark (`#111827`) with orange active states
- [ ] Company logo appears in sidebar header
- [ ] All nav items have icons and are grouped by section
- [ ] Primary buttons are brand orange (`#E8590C`)
- [ ] Dashboard shows KPI cards
- [ ] Auth pages have branded two-panel layout
- [ ] Tailwind config extended with `brand-orange` tokens
- [ ] CSS variables updated for the new palette
- [ ] No raw `bg-blue-*` or `text-blue-*` in admin (replaced by orange)
- [ ] Typecheck passes with zero errors

---

### Appendix A — Glossary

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
