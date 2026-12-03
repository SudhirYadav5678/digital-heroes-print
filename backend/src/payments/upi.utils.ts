import QRCode from "qrcode";
import { AppError } from "../middleware/error.middleware.js";

export function validUpiId(value: string) {
  return /^[a-z0-9][a-z0-9._-]{0,255}@[a-z][a-z0-9.-]{1,63}$/i.test(value);
}
export function upiAmount(pricingJson: string) {
  let price: any;
  try {
    price = JSON.parse(pricingJson);
  } catch {
    throw new AppError("Invalid saved payment total.", 409);
  }
  if (String(price?.currency).toLowerCase() !== "inr")
    throw new AppError(
      "UPI is available only for INR orders. Contact the studio or create a new INR order.",
      409,
    );
  if (
    typeof price.total !== "number" ||
    !Number.isFinite(price.total) ||
    price.total <= 0 ||
    !Number.isSafeInteger(Math.round(price.total * 100))
  )
    throw new AppError("Invalid saved payment total.", 409);
  const amount = Math.round(price.total * 100) / 100;
  if (amount < 0.01) throw new AppError("Invalid saved payment total.", 409);
  return amount;
}
export function createUpiUri(input: {
  payeeId: string;
  payeeName: string;
  amount: number;
  orderId: string;
  orderNumber: string;
}) {
  if (
    !validUpiId(input.payeeId) ||
    !input.payeeName ||
    input.payeeName.length > 80
  )
    throw new AppError("UPI payments are not configured.", 503);
  if (
    !Number.isFinite(input.amount) ||
    input.amount < 0.01 ||
    !Number.isSafeInteger(Math.round(input.amount * 100))
  )
    throw new AppError("Invalid UPI amount.", 400);
  const params = new URLSearchParams({
    pa: input.payeeId,
    pn: input.payeeName,
    am: input.amount.toFixed(2),
    cu: "INR",
    tr: input.orderId.slice(0, 35),
    tn: input.orderNumber.slice(0, 80),
  });
  return "upi://pay?" + params.toString().replace(/\+/g, "%20");
}
export const createUpiQr = (uri: string) =>
  QRCode.toString(uri, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 4,
    width: 260,
    color: { dark: "#000000", light: "#ffffff" },
  });
