# Global B2B Wholesale Marketplace (Original)

Clean original marketplace — **no demo practice, no demo accounts, no sample products/sellers**. Empty catalog with join-as-first-seller state; categories (8) and countries (10) seeded.

## Run
```bash
OWNER_EMAIL=you@example.com OWNER_PASSWORD='choose-a-private-password' PORT=8790 node server.js
# http://localhost:8790
```
Owner admin is created only from `OWNER_EMAIL`/`OWNER_PASSWORD` env on first seed.

## Features
- Header scrolls with page (not sticky)
- Login dropdown → separate **Seller Login** / **Buyer Login** (cross-role rejected)
- Buyer country filter: select a country to see that country's companies/products
- Sellers post products by category and select selling countries per product; checkout rejects unselected destinations
- Language selector: বাংলা / English only, whole UI consistent; country change syncs language+currency (Bangladesh = বাংলা + BDT)
- Service ranking /100: rating 30, fulfilment 20, verified 15, sales 15, experience 10, reviews 10 — best-service products first, score/rank badges
- Verified sellers only publish publicly; admin verify/suspend, products/categories/countries, commission (default 5%), orders/payouts/disputes, CSV export
- Payments (bKash/Nagad/Rocket/Visa/Mastercard/PayPal/bank/COD), OTP, carrier tracking: **NOT CONNECTED** until provider credentials — orders stay `pending_manual`, no fake payment success
