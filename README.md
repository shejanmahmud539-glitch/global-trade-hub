# ersii

Global B2B domestic and international wholesale marketplace connecting verified
manufacturers and exporters with buyers worldwide.

> **Status:** This repository contains the product documentation and
> specification. The working application was built as a hosted full-stack
> web app whose source cannot be exported directly into this repository.
> Running it publicly requires backend hosting (server + database +
> payment webhooks) — GitHub Pages alone is not enough.

## Design

- Orange theme, clean and simple, mobile-first
- Amazon-style layout: big search bar on top, category cards, Deliver-to country bar
- Header scrolls away (not sticky)
- Three-dot (⋮) beside the search bar opens all categories in a small
  dropdown directly below it, one per line with animation
- Default language English, 100+ languages selectable
- Dark mode

## Guest browsing

- Anyone can browse without login: companies, categories, products,
  discounts, MOQ, factory/showroom locations — everything
- Product price is visible only to logged-in buyers; guests see everything else
- Login is required to see prices, buy, send RFQ, chat, or sell
- Sign in tap reveals two small options: Buyer / Factory Owner-Exporter

## Accounts

- **Buyer:** name, country, mobile + PIN (OTP when SMS provider connected),
  shop name and shop address, preferred categories shown first on homepage
- **Factory Owner / Exporter:** company details, registration number,
  factory/office/showroom locations, verification documents;
  admin approval required before products go public
- **Owner (Super Admin):** full control, violation notifications,
  warn / restrict / ban, Trial Room (health checks, guest preview,
  customize), seller approval, commission and settings

## Marketplace features

- 26 categories + custom categories (visible once a seller lists a product)
- Product management: MOQ, tiered wholesale pricing, sample orders,
  inventory, company name under every product
- Search with suggestions, filters, product comparison
- RFQ marketplace with private quotations
- Cart, orders, invoice/PO, deposit and Net payment terms
- Best-selling products and top brands from real completed orders
- Secure buyer-seller chat inside the website, masked phone numbers
- Verified reviews/ratings, Q&A
- Dispute / return / refund cases with evidence
- Shipment tracking, landed-cost calculator, customs documents
- Coupon/voucher, flash sale (Deals)
- Reorder, low-stock and price alerts
- Buyer company staff, order approval, budget limits
- Analytics: country-wise, product-wise and customer-wise sales,
  period comparison, CSV/Excel/PDF reports
- Membership plans: Free, Pro, Enterprise
- Multi-currency, legal pages, SEO

## Payments

- Worldwide: PayPal, Visa, Mastercard, American Express, UnionPay, JCB, Wise
- Local per country: bKash/Nagad/Rocket/Upay (Bangladesh), UPI (India),
  Alipay/WeChat Pay (China), M-Pesa (Kenya), Pix (Brazil), and more
- Currently sandbox: payment method is saved on the order, nothing is
  charged until provider credentials are connected (see `.env.example`)

## Going live

1. Backend hosting with database (not GitHub Pages)
2. Connect payment providers (PayPal + local), SMS OTP provider,
   maps, shipping and exchange-rate APIs — see `.env.example`
3. Owner registers first and claims Super Admin
4. Approve verified sellers; products then appear publicly
