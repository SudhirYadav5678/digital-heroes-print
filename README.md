# Digital Heroes

Next.js frontend and modular Express/TypeScript backend for a web-to-print shop. The current project uses the existing PostgreSQL database, Cloudinary file storage and manual UPI payments in INR.

## Run locally

Keep private credentials in `backend/.env`. Use `backend/.env.example` as the configuration reference; never commit or share a filled environment file.

In one terminal:

```powershell
cd backend
npm install
npm run db:generate
npm run dev
```

The configured API runs at `http://127.0.0.1:4100`. In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://127.0.0.1:3000`. The frontend proxies `/api/v1` to `BACKEND_URL`, defaulting to `http://127.0.0.1:4100`. Sign-in uses password plus email OTP. Use your existing customer/admin accounts.

PostgreSQL migrations are in `backend/prisma/migrations`. Use `npm run db:deploy` when setting up a database that needs those committed migrations. Manual UPI itself requires no new migration. Existing database records and historical payment fields are retained.

## Features

- Product catalog, configurable sizes/materials/finishes, server-calculated pricing and quantity discounts.
- Artwork editor, templates, private image uploads and CSV personalisation for products enabled by an admin.
- Saved designs, orders, versioned proof review, invoices and customer notifications.
- Mobile layouts, dark/light themes and account logout.
- UPI QR/payment link, customer reference submission and admin receipt verification.
- Admin catalog/gallery management, production pipeline, file generation/downloads, reports and accounting export.
- Cloudinary uploads with local and legacy Supabase storage compatibility.

## Payments

Set `UPI_ID`, `UPI_PAYEE_NAME` and `CURRENCY=inr` in the private backend environment, then restart the backend. The supplied receiver details have been configured locally; they are excluded from the shareable Postman bundle.

The customer pays through their UPI app and submits the 12-digit RRN. The order stays unpaid while the reference is pending. An admin must check the actual receipt, recipient and exact amount in the bank statement before selecting **Confirm payment received**. Rejection requires a note and allows the customer to correct the reference.

New orders use INR with the catalog's existing numeric prices. Existing orders keep their saved currency and amount. UPI checkout requires an INR order. Production still requires both payment and approval of the latest proof. Configure the business's actual prices and tax settings before accepting customers.

See [manual UPI configuration and API flow](backend/docs/MANUAL_UPI.md). This integration does not automatically reconcile bank transfers or initiate refunds.

## Source layout

`frontend/src/app` contains Next.js routes; `frontend/src/features/payments` contains customer checkout and admin review controls. Shared screens, components and styles are under `frontend/src`.

`backend/src` separates features into modules such as `auth`, `catalog`, `uploads`, `storage`, `orders`, `proofs`, `payments`, `production` and `reports`. Each feature owns its routes, controllers, services and types. `backend/src/api/api.routes.ts` mounts the API routes under `/api/v1`.

## Verification and API sharing

```powershell
npm --prefix backend run build
npm --prefix backend run test:payments
npm --prefix frontend run build
```

The `postman` folder contains a Postman v2.1 collection, two blank environments, a CSV fixture, a route inventory and sanitised test results. Import the collection plus either environment and run it with default flags for safe public/validation/authentication checks. Read `postman/README.md` before enabling authenticated writes. Filled sessions, OTPs, passwords, payment addresses and response bodies are excluded from the shared results.

The payment tests use a mock repository; browser checks use a fake receiver and mocked order/payment responses. No real bank transfer has been made by automated testing. Authenticated Postman workflow writes remain opt-in. No deployment, git commit or push is performed as part of these changes.
