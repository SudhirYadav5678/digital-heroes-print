# Digital Heroes — web-to-print platform

A working React/TypeScript frontend and Express/Prisma backend built from the supplied project and Level 2 PRD. The application includes a six-division print shop, live pricing, constrained designer, CSV personalisation, versioned proof approvals, per-order checkout, customer workspace, and production administration.

## Run on Windows

Install Node.js 22.13 or newer. Double-click **Start-Digital-Heroes.cmd**. It installs missing dependencies, creates the local database, seeds the catalog, builds the frontend, and starts the server.

Or run these commands from this directory:

```sh
npm --prefix backend ci
npm run setup
npm run dev
```

Open **http://localhost:4000**. Keep the terminal running. Stop the server with Ctrl+C.

`npm run setup` is for the local SQLite demonstration. It creates a fresh random JWT secret in an ignored `backend/.env` when that file does not exist. It does not use credentials from the original uploaded project. Repeated setup preserves existing customer orders and product edits.

## Local demonstration accounts

| Role | Email | Password |
| --- | --- | --- |
| Customer | customer@digitalheroes.test | CustomerDemo2026! |
| Administrator | admin@digitalheroes.test | AdminDemo2026! |

Choose the matching account button on the sign-in page. Submit the form, then use the local verification code shown on screen. New customer registration also works in local demo mode.

Demo checkout is clearly labelled and never charges money. Emails are recorded in the admin outbox when SMTP is absent. Demo accounts and displayed OTP codes are disabled for production; production startup refuses `DEMO_MODE=true`.

## Included functionality

- Six configurable product divisions, template groups and a gallery. Studio samples are labelled; admins can publish actual client images and project details.
- Dynamic dimensions, materials, finishes, quantities, automatic volume tiers, VAT-inclusive totals and authoritative server-side pricing.
- Bundled Liberation print fonts with their SIL Open Font License. Browser editing, text measurement and server rendering use the same font files; approved previews are rendered by the production engine.
- Artwork editor with text, fonts, colours, shapes, logos, layer positioning, rotation, safe-zone constraints and per-placeholder fitting rules.
- PNG, JPEG, WebP, self-contained SVG, single-page PDF and PDF-compatible AI uploads. Artwork is validated and flattened into a private PNG; PDF output is a high-resolution raster print PDF, not an editable vector PDF. AI files without PDF compatibility must be exported as PDF/SVG/PNG first.
- Authenticated Cloudinary image uploads and raw CSV-file uploads, with provider metadata stored in the database. CSV header mapping, first-row preview, all-row text-fit validation and one PDF/PNG pair per variable-data row.
- Customer accounts, profile updates, saved designs and fit scores, order history, proof states, invoices/receipts, order notifications and one-click reorder at current prices.
- Versioned, immutable proof snapshots; revision requests and approval identity/timestamp. Only the placing customer can approve a proof.
- Stripe-hosted transactional checkout and signature-verified payment webhooks. The server validates the exact total and currency; duplicate payment events do not resend payment notifications.
- Admin job search/filtering, production pipeline, readiness checks, private production downloads, ZIP bundles, reports, accounting CSV, user roles, product settings, template creation/removal and gallery management.
- Order/proof/completion notifications via SMTP, with a recorded delivery state.
- Local private storage for an unconfigured development demo; authenticated Cloudinary assets for production uploads and files. Optional legacy Supabase Storage support remains available. Customer APIs never return production file paths or production downloads.
- Full PostgreSQL migration history, including the tables missing from the original project. A matching SQLite schema supports local use.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run setup` | Generate the SQLite client, initialise the local database, seed and build |
| `npm run dev` | Build the frontend and watch backend source changes |
| `npm start` | Build the frontend and start the backend |
| `npm run build` | Check both TypeScript projects and bundle the frontend |
| `npm test` | Run isolated domain, HTTP workflow and signed-webhook tests |
| `npm run db:production` | Generate the PostgreSQL client and apply committed migrations |
| `npm run db:seed` | Seed catalog content; demo users are created only in demo mode |
| `npm run admin:create` | Create/promote an admin, prompting for credentials |

Frontend changes are bundled on each start/build. After editing frontend source during development, rerun `npm run build` and refresh the page; the backend watcher handles backend changes.

## Typical workflow

1. Browse the print shop, configure a product and inspect the live VAT-inclusive price.
2. Open the designer. Edit a template, add text/shapes/logo, or upload finished artwork. Drag layers or enter exact dimensions.
3. For a variable-data product, load the example CSV or upload your own. Map text layers to column names, then preview the proof. Every row is checked on the server.
4. Save the design or create an order with delivery details. Orders begin unpaid with proof v1.
5. Review the current proof. Request changes or tick the artwork confirmation and approve it. Complete checkout.
6. Sign in as admin. Open the job in Production. If needed, create a revised proof; previous approvals and file readiness are cleared.
7. Once the latest proof is customer-approved and the order is paid, generate print files. Download the ZIP or individual PDF/PNG files.
8. Move the job through PROOF → PRODUCTION → COMPLETED. Completed jobs stay retrievable. The customer can reorder without redesigning.

## Configuration and deployment

Read **docs/DEPLOYMENT.md** before connecting production services. For image/CSV storage, follow **docs/CLOUDINARY.md** and add your Cloudinary credentials to `backend/.env`.

Currency defaults to GBP and VAT to 20%, matching the original project's UK sample data; both are configurable. Configure your real tax settings, product rates, material specifications and gallery work before accepting live orders.

The repository contains Vercel configuration and an API entry point, but no deployment has been created and no live account has been modified. Use a new Vercel account and Supabase project if submitting against the supplied PRD. Real Stripe, SMTP, Supabase and hosting credentials are intentionally not included.

## Operational limits

Uploads are limited to 12 MB locally and 3 MB on Vercel (to stay within the function request limit after base64 encoding). PNG uploads are limited to 20 megapixels; PDFs must have one page. SVG uploads must contain vector artwork without scripts or external references. Finished artwork must meet the product's effective DPI at its placed size.

CSV jobs accept up to 1,000 rows, subject to quantity and rendering limits. Each output is capped at 40 megapixels; a batch is capped at 400 megapixels locally and 100 megapixels on Vercel. Split larger jobs into smaller orders. This implementation renders in the authenticated server request; a durable worker queue is the next scaling step for very large production jobs. Completed print PDFs contain flattened RGB artwork with explicit physical dimensions, bleed/trim boxes and corresponding DPI-tagged PNGs.

## Verification

TypeScript compilation, frontend bundling, all 36 automated checks and HTTP smoke checks passed. All six seeded product templates also passed server-side price and artwork validation. The test suite covers pricing boundaries, CSV fitting, registration OTP consumption, customer isolation, immutable proofs, revision relocking, payment signatures, amount/currency validation, PDF/PNG output, invoices, reordering, upload security and catalog permissions.

Live Stripe transactions, SMTP delivery, hosted PostgreSQL/Cloudinary storage and the Vercel deployment require your account configuration and have not been exercised against live services. Browser screenshots and interactive visual QA were blocked by the desktop browser runtime service; responsive layouts were implemented and compiled but not visually inspected in a browser.

See **docs/BACKEND_STRUCTURE.md** for the module structure and request flow.

## Source layout

- `frontend/src/`: React screens, artwork editor, original SVG illustrations and responsive CSS.
- `backend/src/auth/`: OTP authentication, JWT sessions and profile services.
- `backend/src/catalog/`: public catalog and validated administration.
- `backend/src/api/api.routes.ts`: central API versioning, route mounting and raw-webhook/JSON-parser order.
- `backend/src/orders/`, `proofs/`, `payments/`, `production/`: feature controllers, services, routes and request types.
- `backend/src/designer/`, `designs/`, `uploads/`, `pricing/`: artwork, saved designs, upload handling and pricing modules.
- `backend/src/gallery/`, `templates/`, `reports/`, `notifications/`: catalog administration, analytics and communications.
- `backend/src/print/`, `invoices/`, `storage/`: focused renderers, authenticated Cloudinary/private storage adapters and invoice generation.
- `backend/prisma/`: PostgreSQL schema/migrations, SQLite schema and catalog seed.
- `backend/tests/`: domain, HTTP integration and webhook tests using separate temporary databases.
- `api/index.ts` and `vercel.json`: hosted API entry and build configuration.

Do not share `backend/.env`, databases, runtime `backend/data/`, or `node_modules`. The delivery ZIP excludes those files.
