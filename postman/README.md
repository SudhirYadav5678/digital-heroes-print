# Digital Heroes API tests

Import `Digital-Heroes.postman_collection.json` and one environment into Postman:

- `Local-API.postman_environment.json` → `http://127.0.0.1:4100/api/v1`
- `Next.js-Proxy.postman_environment.json` → `http://127.0.0.1:3000/api/v1`

Start the backend and frontend from the actual project. Select the matching environment and run the collection in order. Use a current Postman/Newman version that supports `pm.execution.skipRequest()`.

## Included checks and actual results

There are 111 request examples covering all 53 registered API routes. The default run executes 57 requests and skips 54 optional requests per environment. Each completed safe run passed 180 assertions. `results/Local-API.json` and `results/Next.js-Proxy.json` record actual statuses, assertion results and durations. JUnit XML is included for CI, and `TEST-REPORT.html` is a readable offline report.

Executed: PostgreSQL health, public catalog/configuration, server pricing, invalid input, missing resources, invalid-session guards for every protected route, active manual UPI configuration and the removed gateway webhook. A gallery error Content-Type defect discovered during testing was corrected before the successful runs.

Not executed against the existing database: successful OTP login/registration, authenticated customer/admin CRUD, uploads, proof approval, production generation, real receipt confirmation, notification delivery or a real bank transfer. Those are request templates, not claims of passed end-to-end tests. UPI service tests and browser checks use mock orders/payment responses; see their separate results.

All passwords, OTPs and sessions are blank in these files. The real receiver address is absent. Exported results contain no response bodies, cookies, authorization headers or credentials. Keep filled environments private.

## Authenticate locally

1. Set `enable_auth=true`, then your own `customer_email` and `customer_password` in a private environment.
2. Run **customer login — sends an OTP email** individually.
3. Enter the received OTP in `customer_otp`, then run **customer verify login OTP**. Its script saves the HTTP-only session cookie value into `customer_session` for subsequent requests.
4. Repeat the admin requests using `admin_email`, `admin_password`, `admin_otp` and `admin_session` if needed. Never share a filled session or environment.

Registration/resend/login can send real email when enabled. Do not run the whole opt-in folder repeatedly: OTPs expire and are single-use.

## Customer/admin workflows

For a disposable test database, set `allow_mutations=true` and `confirm_test_database=true`. Supply the relevant session and required IDs; request pre-scripts explain missing values. The catalog request discovers a product/configuration/template automatically. Upload requests accept JSON `{name,base64}`, not multipart/Multer. `fixtures/participants.csv` and an embedded tiny PNG are available.

Run the individual requests in the business sequence you intend to test. Create an order before reading it. Review the current proof version: choose approval or a change request. After requesting changes, an admin must publish a revised proof, then refresh `proof_version` from order detail before the customer reviews again. The collection is a set of templates, not a single automatic mutation scenario.

Production actions need `allow_production=true`; user updates need `allow_user_changes=true`; cleanup needs `allow_destructive=true`. Cleanup only targets IDs returned by this collection. There is no order, product, division or upload deletion endpoint, so use a disposable database for full write testing.

## Manual UPI

The active provider is `upi`, mode `manual`, and new-order currency is INR. Existing foreign-currency orders retain their snapshots and cannot use UPI checkout.

1. Set `enable_upi_tests=true`, a customer session and an unpaid INR `order_id`. Run **Get server-priced UPI QR**. It reads the saved price and returns the QR/payment URI without initiating a transfer. The response contains the configured payment address; keep it private.
2. Complete payment in your own UPI app when intentionally testing real funds. Set `upi_reference` to its 12-digit RRN. Reference submission additionally needs the mutation/test-database flags. Submission must return `pending_review` and the order must stay `UNPAID`.
3. An admin checks the actual bank receipt, expected amount and recipient. Only then set `allow_payment_confirmation=true` and `bank_receipt_verified=true` to enable confirmation. The request includes `fundsReceived:true` and changes the order to paid. Do not treat a customer-supplied RRN as evidence of receipt.
4. For rejection instead, enable `allow_payment_rejection=true`, enter a useful review note in the request, and run that request individually. Do not run confirmation and rejection sequentially against the same pending submission. Confirmation/rejection require the same reference that is currently pending.

The old demo-pay endpoint is compatibility-only and disabled when `DEMO_MODE=false`. Leave `allow_demo_payment=false`. No payment gateway keys or webhook are required for manual UPI.

## Run with Newman

```powershell
npx newman@6.2.3 run Digital-Heroes.postman_collection.json -e Local-API.postman_environment.json
npx newman@6.2.3 run Digital-Heroes.postman_collection.json -e Next.js-Proxy.postman_environment.json
```

The included results were generated with Newman 6.2.3. Optional requests are skipped by default. Treat captured local session values and any unsanitised Newman JSON/console output as private; only share the supplied sanitised reports or a freshly checked equivalent.
