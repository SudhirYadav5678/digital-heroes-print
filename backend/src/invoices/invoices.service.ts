import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { SafeUser } from "../auth/auth.types.js";
import { ownedOrder } from "../orders/orders.access.js";
import { safeName } from "../utils/file.utils.js";
import type { Download } from "../utils/download.types.js";

// generate a PDF invoice for a given order, including pricing breakdown, configuration details, and customer information
export async function invoicePdf(order: any) {
  const price = JSON.parse(order.pricingBreakdownJson),
    config = JSON.parse(order.configurationJson),
    pdf = await PDFDocument.create(),
    page = pdf.addPage([595, 842]),
    font = await pdf.embedFont(StandardFonts.Helvetica),
    bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const text = (s: string, y: number, size = 12, strong = false) =>
    page.drawText(s.replace(/[^\x20-\x7E]/g, "?"), {
      x: 50,
      y,
      size,
      font: strong ? bold : font,
      color: rgb(0.06, 0.24, 0.22),
    });

  text("DIGITAL HEROES", 780, 24, true);
  text(
    order.paymentStatus === "PAID" ? "PAYMENT RECEIPT" : "ORDER INVOICE",
    740,
    14,
    true,
  );
  text(order.orderNumber, 710);
  text(`Issued ${new Date(order.createdAt).toISOString().slice(0, 10)}`, 690);
  text(`Customer: ${order.customerName}`, 650);
  text(order.customerEmail, 630);
  text(order.productName, 580, 16, true);
  text(
    `${config.widthMm} x ${config.heightMm} mm | ${config.quantity} units`,
    555,
  );
  text(`${price.materialName} / ${price.finishName}`, 535);

  for (const [label, value, y] of [
    ["Setup", price.setupFee, 480],
    ["Printing (after volume discount)", price.printing, 455],
    ["Finishing", price.finishing, 430],
    ["Subtotal", price.subtotal, 390],
    ["VAT " + Math.round(price.vatRate * 100) + "%", price.vat, 365],
    ["TOTAL", price.total, 325],
  ] as const)
    text(
      `${label}: ${String(price.currency).toUpperCase()} ${Number(value).toFixed(2)}`,
      y,
      label === "TOTAL" ? 18 : 12,
      label === "TOTAL",
    );

  text(`Payment status: ${order.paymentStatus}`, 280);
  text("Keep this document with your order records.", 100, 10);
  return Buffer.from(await pdf.save());
}


// get a PDF invoice for a specific order, ensuring the requesting user owns the order and returning it as a downloadable file
export async function getInvoice(
  id: string,
  user: SafeUser,
): Promise<Download> {
  const order = await ownedOrder(id, user);
  return {
    data: await invoicePdf(order),
    mime: "application/pdf",
    filename: safeName(order.orderNumber) + "_invoice.pdf",
  };
}
