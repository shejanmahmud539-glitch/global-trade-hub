# Architecture & Deployment Notes

- Frontend: responsive web app (orange theme, mobile-first)
- Backend: server API + relational database (accounts, seller profiles,
  products, orders, RFQs, quotes, messages, reviews, disputes, analytics)
- Payments run through provider-hosted checkout + webhooks; never store
  raw card data. Escrow/Trade Assurance requires a licensed payment
  partner and legal setup.
- OTP requires an SMS provider; until connected, login is mobile + PIN.
- GitHub Pages cannot run the backend, database, or payment webhooks.
  Deploy to a cloud host with a managed database, HTTPS, backups,
  monitoring and audit logs.
- Secrets live only in the host's environment settings — never in git.
