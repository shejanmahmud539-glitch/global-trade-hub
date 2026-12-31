# Global B2B Wholesale Marketplace — Control Guide

## Run
PORT=8790 node server.js  → http://localhost:8790

## Owner control (Admin)
Login as admin → Admin Dashboard:
- Verify / suspend sellers
- Approve / delete products, add categories
- Enable / disable countries
- Set commission % (default 5%)
- View orders, refunds, disputes, payouts (approve)
- Analytics charts + CSV export

## Before public launch (required)
1. Change/remove demo accounts and set a private owner admin password.
2. Deploy on hosting with domain + HTTPS; use PostgreSQL + object storage at scale.
3. Connect real payment providers (bKash/Nagad/card/PayPal) with webhooks — never fake payment success.
4. Connect phone OTP (SMS), carrier shipping/tracking, email, backups/monitoring.
5. Replace SAMPLE DATA seed products/sellers with real listings.

## Buyer / Seller
- Buyer: register → search/filter by country & category → cart (MOQ) → checkout → tracking.
- Seller: register → admin verification → post products by category → choose selling countries → orders, wallet, payout.
