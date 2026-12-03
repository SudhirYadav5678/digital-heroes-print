# Digital Heroes API

The Next.js frontend runs on port 3000 and proxies `/api/*` to this Express API on port 4100. Keep both servers running in separate terminals.

From this folder:

```powershell
npm install
npm run db:generate
npm run dev
```

In a second terminal:

```powershell
cd C:\Users\sudhi\digit-web-print\frontend
npm run dev
```

Open <http://127.0.0.1:3000>. The API health check is <http://127.0.0.1:4100/api/v1/health>.

The backend `.env` uses `PORT=4100`, `APP_URL=http://127.0.0.1:3000` and both localhost/127.0.0.1 frontend origins. The frontend `.env` uses `BACKEND_URL=http://127.0.0.1:4100`. Restart the relevant server after changing environment variables. Keep database and Cloudinary credentials in the backend only.

The existing PostgreSQL database is retained. The additive `20261203100000_uploads_and_proof_snapshots` migration adds upload storage/ownership, the gallery image reference and proof snapshots. Deploy pending migrations with `npm run db:deploy`; this does not reset the database.

`npm run db:seed:catalog` adds the six starter collections, products, templates and sample gallery items. It preserves existing entries and does not create or change user accounts. CSV capability remains controlled by each product's admin setting.

Backend source files modified during the connection repair were copied to `../.next-starter-backup/backend-api-repair` before editing. That backup and private runtime uploads are excluded from Git. The original starter Next.js app/config backup is also kept in `../.next-starter-backup`.

## Connection verification

Manual UPI is the active payment provider. New orders use INR and legacy order currencies/amounts are preserved. Receiver details are configured privately in `.env`; the public configuration endpoint exposes readiness only. See [manual UPI setup](docs/MANUAL_UPI.md) for the QR, reference submission and admin bank-receipt review flow. Run `npm run test:payments` for the 42 isolated payment checks. Submitting a reference leaves an order unpaid until an administrator confirms actual receipt.

On 3 December 2026, both builds and the 42 isolated UPI checks passed. Newman executed 57 safe requests with 180 passing assertions against port 4100 and repeated them through the port-3000 proxy. Authenticated writes, emails and receipt confirmation were skipped. PostgreSQL reports four applied migrations, with no new migration needed for UPI. The catalog contains six divisions, products and templates. Shareable requests, environments, results and instructions are in `../postman`; authenticated workflow templates are not claims of completed live end-to-end tests.
