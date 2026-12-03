# Manual UPI payments

The active checkout uses a locally generated UPI QR and payment link. An administrator checks the actual bank receipt before marking an order paid. Submitting an RRN is a claim of payment, not bank confirmation.

## Configuration

Set `UPI_ID` and `UPI_PAYEE_NAME` privately in `backend/.env`, with `CURRENCY=inr` and `DEMO_MODE=false`. Restart the API after changes. Never share the filled environment file. Public configuration reports readiness without exposing the payment address; only authenticated checkout returns it.

New orders use INR and the existing numeric catalog prices, without exchange-rate conversion. Existing order amounts and currencies are preserved. Foreign-currency orders cannot use this UPI checkout; reorder to create a new INR-priced order.

## Customer and admin flow

1. Customer opens an unpaid INR order and selects **Pay via UPI**. The server reads the saved total and generates the QR locally, without an external QR service.
2. Customer checks the recipient and exact amount in their UPI app, completes the transfer, and submits the 12-digit RRN from the transaction details.
3. Order stays `UNPAID`, with payment method `UPI_PENDING`. The UI shows **Payment awaiting verification** and prevents another submission while review is pending.
4. An admin opens the order, matches the RRN, amount and recipient against the bank/UPI statement, checks the receipt confirmation box, and selects **Confirm payment received**. Only this step changes payment status to `PAID`.
5. If the receipt cannot be verified, the admin enters a reason and rejects the reference. The order stays unpaid; the reason appears in customer notifications and the customer can correct the reference.

Production still requires both payment and approval of the latest proof. A successful browser submission, a QR scan, a screenshot or a UPI deep-link return never confirms payment automatically.

## API

All paths are relative to `/api/v1` and use the existing HTTP-only session cookie.

| Method | Path                                    | Access      | Body                                                                                          |
| ------ | --------------------------------------- | ----------- | --------------------------------------------------------------------------------------------- |
| POST   | `/orders/:id/checkout`                  | Owner/admin | None                                                                                          |
| POST   | `/orders/:id/payments/upi/submit`       | Owner/admin | `{"reference":"123456789012"}`                                                                |
| POST   | `/admin/orders/:id/payments/upi/review` | Admin       | `{"reference":"123456789012","action":"CONFIRM","fundsReceived":true}`                        |
| POST   | Same review path                        | Admin       | `{"reference":"123456789012","action":"REJECT","note":"Receipt not found in bank statement"}` |

The example RRN is test data. Real verification requires a matching bank receipt. References already pending/settled on another order are rejected. Confirmation/rejection retries are idempotent; stale review submissions are rejected. Serializable PostgreSQL transactions commit state changes and the admin/customer audit event together, retrying serialization conflicts. Customer notifications run after commit.

This integration has no payment gateway webhook, automatic reconciliation or automatic refund initiation. Refunds must be handled externally and reconciled by the business. Legacy Razorpay fields and applied migrations are preserved as history. The unapproved PayPal migration was removed; manual UPI requires no database migration.

## Verification

`npm run test:payments` runs isolated tests with an in-memory payment repository and fake `qa@upi` recipient. They cover saved totals/currency, ownership, access controls, pending submissions, duplicate references, concurrent/idempotent reviews, rejected references, audit rollback, QR encoding and disabled legacy routes. No real transfer, database order or email is created by these tests.

Postman templates and safe-run results are in the project's `postman` folder. Authenticated writes and receipt confirmation remain opt-in and are intended for a test database. A real payment has not been made by the automated checks.
