import type { CreateOrderInput } from "./orders.types.js";
import { randomBytes } from "node:crypto";
import Papa from "papaparse";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { AppError } from "../middleware/error.middleware.js";
import type { SafeUser } from "../auth/auth.types.js";
import { prepareDesign } from "../designer/designer.service.js";
import { renderProof } from "../print/proof.renderer.js";
import { notify } from "../notifications/notifications.service.js";
import { ownedOrder } from "./orders.access.js";
import { orderDto } from "./orders.mapper.js";

// create a new order for a user, preparing the design and configuration, generating a unique order number, rendering a proof preview, and notifying the user
export async function createOrder(user: SafeUser, input: CreateOrderInput) {
  const product = await prisma.product.findFirst({
    where: { id: String(input.productId || ""), isActive: true },
    include: { division: true },
  });
  if (!product) throw new AppError("Product not found.", 404);

  const { configuration, pricing, design } = await prepareDesign(
    product,
    input,
    user.id,
  );

  const orderNumber = `DH-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${randomBytes(3).toString("hex").toUpperCase()}`;

  const previewSvg = await renderProof(
    design,
    configuration,
    configuration.variableData?.[0],
  );

  const shipping: Record<string, string> = {};
  for (const key of ["name", "street", "city", "postcode", "country"]) {
    const value = input.shippingAddress?.[key];
    if (value !== undefined && typeof value !== "string")
      throw new AppError("Delivery details must contain text.", 400);
    if (value) shipping[key] = value.trim().slice(0, 250);
  }

  if (JSON.stringify(shipping).length > 4000)
    throw new AppError("Shipping address is too long.", 400);


  const order = await prisma.order.create({
    data: {
      orderNumber,
      userId: user.id,
      customerEmail: user.email,
      customerName: user.fullName,
      organizationId: user.organizationId || null,
      productId: product.id,
      divisionSlug: product.division.slug,
      productName: product.name,
      status: input.quote ? "QUOTE" : "ORDER",
      configurationJson: JSON.stringify(configuration),
      designStateJson: JSON.stringify(design),
      pricingBreakdownJson: JSON.stringify(pricing),
      xeroPayloadJson: JSON.stringify({
        Type: "ACCREC",
        Contact: { EmailAddress: user.email, Name: user.fullName },
        CurrencyCode: env.CURRENCY.toUpperCase(),
        LineAmountTypes: "Exclusive",
        Reference: orderNumber,
        LineItems: [
          {
            Description: product.name,
            Quantity: 1,
            UnitAmount: pricing.subtotal,
            AccountCode: product.xeroAccountCode,
            TaxAmount: pricing.vat,
          },
        ],
      }),
      outputDirectory: `${orderNumber}_${product.slug}_${new Date().toISOString().slice(0, 10)}_Output`,
      shippingAddressJson: JSON.stringify(shipping),
      notes: String(input.notes || "").slice(0, 2000),
      proofVersions: {
        create: {
          version: 1,
          previewSvg,
          configurationJson: JSON.stringify(configuration),
          designStateJson: JSON.stringify(design),
          createdBy: user.id,
        },
      },
    },
    include: { proofVersions: true },
  });

  await notify(
    order,
    "ORDER_CREATED",
    "Your print job is ready to review",
    "Review your artwork proof and complete checkout to send your job to production.",
  );
  return order;
}


// list all orders for a user, including their product information and parsed configuration and design state
export async function listOrders(user: SafeUser) {
  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: { proofVersions: { orderBy: { version: "desc" } } },
    orderBy: { createdAt: "desc" },
  });
  return orders.map((order) => orderDto(order));
}

// get order
export async function getOrder(id: string, user: SafeUser) {
  return orderDto(await ownedOrder(id, user), user.role === "ADMIN");
}

// reorder
export async function reorder(id: string, user: SafeUser) {
  const previous = await ownedOrder(id, user);
  if (previous.userId !== user.id)
    throw new AppError("Only the owner can reorder this job.", 403);
  const configuration = JSON.parse(previous.configurationJson);
  return createOrder(user, {
    productId: previous.productId,
    configuration,
    design: JSON.parse(previous.designStateJson),
    csvUploadId: configuration.csvUploadId,
    csv:
      !configuration.csvUploadId && configuration.variableData?.length
        ? Papa.unparse(configuration.variableData)
        : undefined,
    shippingAddress: JSON.parse(previous.shippingAddressJson),
    notes: `Reorder of ${previous.orderNumber}. Current prices applied.`,
  });
}
