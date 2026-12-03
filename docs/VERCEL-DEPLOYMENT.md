# Vercel deployment

This repository contains a Next.js frontend in `frontend/` and a separate Express backend. Deploy them as two projects from the same Git repository.

## Backend project

- Root Directory: **backend**, matching your Vercel project screenshot.
- Framework Preset: **Other**.
- `backend/vercel.json` installs dependencies, generates Prisma Client and runs `npm run build` from the backend folder.
- The function entry is `backend/api/index.ts`; it exports the Express app without starting a local listener. `/api/*` rewrites to that function. Check `https://YOUR_API_DOMAIN/api/v1/health` after deployment.
- `includeFiles` is one brace-glob string. It includes the Prisma client, native render dependencies, PDF input resources and print fonts.
- The existing `backend/public` static assets belong to the API project. Your current Next.js website is deployed through the frontend project below.

Vercel builds the selected GitHub commit. Save, commit and push the new backend configuration and API entry point, plus the fixed root configuration, before retrying deployment. A local edit does not change an existing GitHub deployment. The root `vercel.json` is retained for deployments whose Root Directory is the repository root; the backend project uses its own configuration.

The optional Prisma Postgres/Supabase integration cards do not need to be added: this application already uses your existing PostgreSQL database through DATABASE_URL and DIRECT_URL.

Configure the backend environment in Vercel using your private values:

| Variable | Value to configure |
| --- | --- |
| DATABASE_URL | Existing PostgreSQL application/pool connection string |
| DIRECT_URL | Existing direct database connection string, as required by the Prisma schema |
| JWT_SECRET | Strong private secret of at least 32 characters |
| DEMO_MODE | `false` |
| APP_URL | Final HTTPS frontend domain |
| CORS_ORIGIN | Exact HTTPS frontend origin, with no trailing slash; comma-separate additional trusted origins |
| STORAGE_DRIVER | `cloudinary` |
| CLOUDINARY_CLOUD_NAME | Your Cloudinary cloud name |
| CLOUDINARY_API_KEY | Your backend API key |
| CLOUDINARY_API_SECRET | Your backend API secret |
| CLOUDINARY_FOLDER | `digital-heroes` or your configured folder |
| SMTP_HOST, SMTP_PORT, SMTP_SECURE | Your SMTP provider's connection settings |
| SMTP_USER, SMTP_PASSWORD, SMTP_FROM | Your SMTP credentials and sender |
| UPI_ID, UPI_PAYEE_NAME | Your private payment receiver settings |
| CURRENCY | `inr` |
| VAT_RATE | The rate configured for this business |

Production startup requires HTTPS APP_URL, SMTP, UPI and authenticated cloud storage. Local `.env` values are not automatically copied into a Git deployment. Keep secrets in backend project settings, without a NEXT_PUBLIC_ prefix.

The corrected configuration does not run database migrations during each deployment. The existing database already has its approved migrations. Apply future schema changes separately after review.

## Frontend project

- Import the same repository as a second Vercel project.
- Root Directory: **frontend**.
- Framework Preset: **Next.js**.
- Install Command: `npm ci --include=dev`.
- Build Command: `npm run build`.
- Output Directory: leave the Next.js default.
- Set `BACKEND_URL=https://YOUR_API_DOMAIN` in this project's environment. Use the domain only, without `/api` or `/api/v1`.

`frontend/vercel.json` pins this project's framework/install/build settings. It must use the frontend package-lock.json; do not copy the repository-root or backend install command into this project. If the frontend build log says `npm --prefix backend ci`, remove that backend command from the frontend project's Build and Deployment settings and redeploy a commit containing frontend/vercel.json. A "lockfile missing" error from that command refers to its incorrectly targeted directory, not to the committed frontend/package-lock.json.

The Node.js `>=22.13.0` warning is separate from this install failure: it warns that the major version may change with Vercel defaults. It is not the cause of the missing-lockfile error.

Redeploy the frontend whenever BACKEND_URL changes, because the Next.js API rewrite is created at build time. Its server-rendered catalog also uses BACKEND_URL. Set APP_URL and CORS_ORIGIN on the backend to this frontend's final domain, then redeploy the backend.

Use a backend domain accessible to the frontend's server and proxy. If a preview domain has Vercel deployment protection enabled, it may return a sign-in page instead of API JSON; use the intended API domain or configure access deliberately.

## Verification after deployment

1. Open the backend `/api/v1/health` endpoint and check for a successful database result.
2. Open the frontend `/api/v1/health` endpoint to check the proxy.
3. Browse the catalog, sign in with OTP and test a small private upload using a test account.
4. Verify proof preview, a generated test job download and SMTP delivery.
5. Check the INR QR recipient and manual admin review flow. A submitted reference must remain unpaid until actual receipt is verified.

The local configuration fix and TypeScript build are validated separately from a hosted deployment. This change does not publish a project or configure your Vercel account.

References: [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json), [monorepo project setup](https://vercel.com/docs/monorepos).
