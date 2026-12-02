import type { OrderWithProofs } from "./orders.types";

// convert a database order record into a safe DTO for API responses, optionally including admin-only fields like print files and Xero payload
export function orderDto(order: OrderWithProofs, admin = false) {
  const {
    paymentIntentId,
    outputDirectory,
    xeroPayloadJson,
    printFilesJson,
    proofVersions,
    ...safe
  } = order;
  return {
    ...safe,
    configuration: JSON.parse(order.configurationJson),
    design: JSON.parse(order.designStateJson),
    pricing: JSON.parse(order.pricingBreakdownJson),
    shippingAddress: JSON.parse(order.shippingAddressJson),
    proofVersions: proofVersions?.map((p: any) => ({
      id: p.id,
      version: p.version,
      status: p.status,
      previewSvg: p.previewSvg,
      changeRequestNote: p.changeRequestNote,
      createdAt: p.createdAt,
      reviewedByEmail: p.reviewedByEmail,
      reviewedAt: p.reviewedAt,
      design: JSON.parse(p.designStateJson),
      configuration: JSON.parse(p.configurationJson),
    })),
    ...(admin
      ? {
        printFiles: JSON.parse(printFilesJson).map((f: any) => ({
          name: f.name,
          mime: f.mime,
        })),
        xeroPayload: JSON.parse(xeroPayloadJson),
      }
      : {}),
  };
}
