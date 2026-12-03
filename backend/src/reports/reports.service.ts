import Papa from "papaparse";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { stages } from "../production/production.utils.js";
import type { Download } from "../utils/download.types.js";

export async function getReports() {
  const orders = await prisma.order.findMany({
      select: {
        status: true,
        paymentStatus: true,
        pricingBreakdownJson: true,
        divisionSlug: true,
        createdAt: true,
      },
    }),
    revenue = orders
      .filter(
        (o) =>
          o.paymentStatus === "PAID" &&
          JSON.parse(o.pricingBreakdownJson).currency.toLowerCase() ===
            env.CURRENCY,
      )
      .reduce((s, o) => s + JSON.parse(o.pricingBreakdownJson).total, 0);
  const byDivision: Record<
    string,
    { orders: number; revenue: number; completed: number }
  > = {};
  const revenueByCurrency: Record<string, number> = {};
  for (const order of orders) {
    const d = byDivision[order.divisionSlug] || {
      orders: 0,
      revenue: 0,
      completed: 0,
    };
    d.orders++;
    if (order.paymentStatus === "PAID") {
      const price = JSON.parse(order.pricingBreakdownJson);
      const currency = price.currency.toLowerCase();
      revenueByCurrency[currency] =
        Math.round(((revenueByCurrency[currency] || 0) + price.total) * 100) /
        100;
      if (currency === env.CURRENCY) d.revenue += price.total;
    }
    if (order.status === "COMPLETED") d.completed++;
    byDivision[order.divisionSlug] = d;
  }
  return {
    orders: orders.length,
    revenue: Math.round(revenue * 100) / 100,
    active: orders.filter((o) => o.status !== "COMPLETED").length,
    completed: orders.filter((o) => o.status === "COMPLETED").length,
    byStatus: Object.fromEntries(
      stages.map((s) => [s, orders.filter((o) => o.status === s).length]),
    ),
    byDivision,
    currency: env.CURRENCY,
    revenueByCurrency,
  };
}

export async function exportAccounting(): Promise<Download> {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
  });
  const rows = orders.map((o) => {
    const p = JSON.parse(o.pricingBreakdownJson),
      payload = JSON.parse(o.xeroPayloadJson);
    return {
      InvoiceNumber: o.orderNumber,
      ContactName: o.customerName,
      EmailAddress: o.customerEmail,
      Date: o.createdAt.toISOString().slice(0, 10),
      Currency: p.currency.toUpperCase(),
      Description: o.productName,
      Quantity: 1,
      UnitAmount: p.subtotal,
      TaxAmount: p.vat,
      AccountCode: payload.LineItems?.[0]?.AccountCode || "200",
      PaymentStatus: o.paymentStatus,
    };
  });
  return {
    data: Buffer.from(Papa.unparse(rows, { escapeFormulae: true })),
    mime: "text/csv; charset=utf-8",
    filename: "digital-heroes-accounting.csv",
  };
}
