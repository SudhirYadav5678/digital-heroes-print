"use client";
import { useState } from "react";
import { useApp, post, cash, Button, Modal, Field, ErrorBox } from "@/core";

export function ManualUpiPayment({
  order,
  reload,
}: {
  order: any;
  reload: () => void;
}) {
  const { config, toast } = useApp();
  const [open, setOpen] = useState(false),
    [details, setDetails] = useState<any>(null),
    [reference, setReference] = useState("");
  const [busy, setBusy] = useState(""),
    [error, setError] = useState("");
  if (order.paymentStatus === "PAID") return null;
  if (order.paymentStatus === "REFUNDED")
    return (
      <p className="manual-payment-note">
        This order has been refunded. Contact the studio for payment questions.
      </p>
    );
  const review = order.upiPayment;
  const eligible =
    order.pricing.currency?.toLowerCase() === "inr" &&
    order.paymentStatus === "UNPAID";
  async function checkout() {
    if (busy) return;
    setBusy("checkout");
    setError("");
    try {
      const result = await post("/orders/" + order.id + "/checkout");
      if (result.alreadyPaid || result.pendingReview) {
        reload();
        return;
      }
      if (
        result.provider !== "upi" ||
        result.currency !== "INR" ||
        typeof result.amount !== "number" ||
        !result.uri?.startsWith("upi://pay?") ||
        !result.qrSvg?.startsWith("<svg")
      )
        throw new Error("Invalid UPI checkout details.");
      setDetails(result);
      setReference("");
      setOpen(true);
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy("");
    }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy("submit");
    setError("");
    try {
      const result = await post(
        "/orders/" + order.id + "/payments/upi/submit",
        { reference },
      );
      if (result.status !== "pending_review")
        throw new Error("Unable to submit the payment reference.");
      setOpen(false);
      toast("Reference submitted. Payment is awaiting studio verification.");
      reload();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }
  return (
    <>
      {review?.status === "pending_review" ? (
        <div className="manual-payment-note">
          <strong>Payment awaiting verification</strong>
          <p>
            Reference: {review.reference}. The studio will check receipt of the
            funds. You don’t need to pay again.
          </p>
          <button className="text-button" onClick={reload}>
            Refresh payment status
          </button>
        </div>
      ) : (
        <>
          {review?.status === "rejected" && (
            <p className="muted">
              The studio could not verify this reference. Check your account
              updates for the review note, then correct the reference.
            </p>
          )}
          <Button
            className="button primary full"
            busy={busy === "checkout"}
            disabled={!config.paymentsConfigured || !eligible}
            onClick={checkout}
          >
            Pay via UPI
          </Button>
          <p className="muted manual-payment-help">
            {!eligible
              ? "UPI is available for INR orders. Create a new INR order or contact the studio."
              : !config.paymentsConfigured
                ? "UPI payments are temporarily unavailable. Please contact the studio."
                : "Scan the QR or open your UPI app, then submit the reference. The studio verifies receipt before marking the order paid."}
          </p>
        </>
      )}
      {open && details && (
        <Modal title="Pay by UPI" onClose={() => setOpen(false)}>
          <div className="upi-checkout">
            <strong className="upi-amount">
              {cash(details.amount, "inr")}
            </strong>
            <p>Pay {details.payeeName}</p>
            <img
              className="upi-qr"
              src={
                "data:image/svg+xml;charset=utf-8," +
                encodeURIComponent(details.qrSvg)
              }
              width={260}
              height={260}
              alt={"UPI payment QR for " + details.orderReference}
            />
            <strong className="upi-address">{details.payeeId}</strong>
            <p>Order {details.orderReference}</p>
            <a className="button secondary" href={details.uri}>
              Open UPI app
            </a>
            <p className="muted">
              Check the payee and exact amount in your UPI app before paying.
              This page does not confirm bank transfers automatically.
            </p>
          </div>
          <form className="manual-upi-form" onSubmit={submit}>
            <Field
              label="UPI reference number (12 digits)"
              hint="Find the RRN/reference in your completed UPI transaction details."
            >
              <input
                aria-label="UPI reference number"
                inputMode="numeric"
                pattern="[0-9]{12}"
                maxLength={12}
                required
                value={reference}
                onChange={(e) =>
                  setReference(e.target.value.replace(/\s/g, "").slice(0, 12))
                }
                autoComplete="off"
              />
            </Field>
            <ErrorBox message={error} />
            <Button
              className="button primary full"
              busy={busy === "submit"}
              disabled={!/^\d{12}$/.test(reference) || !!busy}
            >
              Submit payment reference
            </Button>
          </form>
        </Modal>
      )}
    </>
  );
}

export function ManualUpiReview({
  order,
  reload,
}: {
  order: any;
  reload: () => void;
}) {
  const { toast } = useApp();
  const [checked, setChecked] = useState(false),
    [note, setNote] = useState(""),
    [busy, setBusy] = useState("");
  if (
    order.paymentStatus !== "UNPAID" ||
    order.upiPayment?.status !== "pending_review"
  )
    return null;
  async function review(action: "CONFIRM" | "REJECT") {
    if (busy) return;
    setBusy(action);
    try {
      await post("/admin/orders/" + order.id + "/payments/upi/review", {
        action,
        reference: order.upiPayment.reference,
        fundsReceived: checked,
        note,
      });
      toast(
        action === "CONFIRM"
          ? "UPI receipt verified. Payment marked paid."
          : "Reference rejected. The customer can submit a corrected reference.",
      );
      reload();
    } catch (e: any) {
      toast(e.message, "error");
      reload();
    } finally {
      setBusy("");
    }
  }
  return (
    <section className="panel manual-payment-review">
      <h2>Verify UPI receipt</h2>
      <p>
        Check this reference, recipient and amount in the bank or UPI statement.
      </p>
      <dl className="spec-list">
        <div>
          <dt>Reference</dt>
          <dd>{order.upiPayment.reference}</dd>
        </div>
        <div>
          <dt>Expected amount</dt>
          <dd>{cash(order.pricing.total, order.pricing.currency)}</dd>
        </div>
      </dl>
      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
        />
        <span>
          I have verified that the exact amount reached the correct account.
        </span>
      </label>
      <Button
        className="button primary full"
        busy={busy === "CONFIRM"}
        disabled={!checked || !!busy}
        onClick={() => review("CONFIRM")}
      >
        Confirm payment received
      </Button>
      <Field
        label="Review note"
        hint="Required when rejecting a reference; sent to the customer."
      >
        <textarea
          aria-label="UPI review note"
          rows={3}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
      <Button
        className="button secondary full"
        busy={busy === "REJECT"}
        disabled={note.trim().length < 3 || !!busy}
        onClick={() => review("REJECT")}
      >
        Reject reference
      </Button>
    </section>
  );
}
