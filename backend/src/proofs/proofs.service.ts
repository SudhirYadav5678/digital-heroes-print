import type { OrderWithProofs } from "../orders/orders.types.js";
import { prisma } from "../config/prisma.js";
import { AppError } from "../middleware/error.middleware.js";
import type { SafeUser } from "../auth/auth.types.js";
import { ownedOrder } from "../orders/orders.access.js";
import { normalizeDesign, validateFitting } from "../designer/design.utils.js";
import {
  assertUploadOwnership,
  prepareVariableData,
} from "../designer/designer.service.js";
import { renderProof } from "../print/proof.renderer.js";
import { notify } from "../notifications/notifications.service.js";
import type { ReviewProofInput, RevisionInput } from "./proofs.types.js";

// createRevision versions
export async function createRevision(
  order: OrderWithProofs,
  admin: SafeUser,
  input: RevisionInput,
) {
  if (["PRODUCTION", "COMPLETED"].includes(order.status))
    throw new AppError(
      "Production and completed jobs cannot be revised. Reorder to create a new job.",
      409,
    );

  const product = await prisma.product.findUniqueOrThrow({
    where: { id: order.productId },
  }),
    configuration = JSON.parse(order.configurationJson),
    design = normalizeDesign(input.design, configuration, product.safeMarginMm);

  // Revisions may use the customer's existing artwork only; never attach another customer's assets.

  await assertUploadOwnership(design, order.userId);
  const fitting =
    input.csv !== undefined || input.csvUploadId !== undefined
      ? await prepareVariableData(
        product,
        design,
        configuration,
        input,
        order.userId,
      )
      : validateFitting(design, configuration.variableData || []);
  if (fitting.warnings.length) throw new AppError(fitting.warnings[0], 400);

  const version = order.activeProofVersion + 1,
    previewSvg = await renderProof(
      design,
      configuration,
      configuration.variableData?.[0],
    );

  await prisma.$transaction(async (tx) => {
    const changed = await tx.order.updateMany({
      where: {
        id: order.id,
        activeProofVersion: order.activeProofVersion,
        status: { notIn: ["PRODUCTION", "COMPLETED"] },
      },
      data: {
        activeProofVersion: version,
        approvedProofVersion: null,
        readyForProduction: false,
        printFilesJson: "[]",
        status: "PROOF",
        designStateJson: JSON.stringify(design),
        configurationJson: JSON.stringify(configuration),
      },
    });
    if (changed.count !== 1)
      throw new AppError(
        "This job changed. Refresh before publishing a revision.",
        409,
      );
    await tx.proofVersion.create({
      data: {
        orderId: order.id,
        version,
        previewSvg,
        configurationJson: JSON.stringify(configuration),
        designStateJson: JSON.stringify(design),
        createdBy: admin.id,
      },
    });
  });

  await notify(
    order,
    "PROOF_UPDATED",
    `Proof v${version} is ready`,
    "A revised artwork proof is waiting for your review.",
  );
}

// review proof 
export async function reviewProof(
  order: OrderWithProofs,
  user: SafeUser,
  input: ReviewProofInput,
) {
  if (order.userId !== user.id)
    throw new AppError(
      "Only the customer who placed the order may approve its proof.",
      403,
    );

  if (!["APPROVE", "CHANGES"].includes(input.action))
    throw new AppError("Choose approve or request changes.", 400);

  if (Number(input.version) !== order.activeProofVersion)
    throw new AppError(
      "A newer proof exists. Review the current version.",
      409,
    );

  if (["PRODUCTION", "COMPLETED"].includes(order.status))
    throw new AppError("This job is already in production.", 409);

  const proof = order.proofVersions.find(
    (p: any) => p.version === order.activeProofVersion,
  );

  if (!proof || proof.status !== "PENDING")
    throw new AppError(
      "This proof has already been reviewed. A new version is required for another review.",
      409,
    );

  const note = String(input.note || "")
    .trim()
    .slice(0, 2000);
  if (input.action === "CHANGES" && !note)
    throw new AppError("Describe the changes you need.", 400);

  await prisma.$transaction(async (tx) => {
    const locked = await tx.order.updateMany({
      where: {
        id: order.id,
        activeProofVersion: proof.version,
        status: { notIn: ["PRODUCTION", "COMPLETED"] },
      },
      data: {
        approvedProofVersion: input.action === "APPROVE" ? proof.version : null,
        readyForProduction: false,
        printFilesJson: "[]",
        status: input.action === "APPROVE" ? "PROOF" : "ARTWORK",
      },
    });
    if (!locked.count)
      throw new AppError("The proof changed. Refresh and review again.", 409);
    const updated = await tx.proofVersion.updateMany({
      where: { id: proof.id, status: "PENDING" },
      data: {
        status: input.action === "APPROVE" ? "APPROVED" : "CHANGES_REQUESTED",
        reviewedBy: user.id,
        reviewedByEmail: user.email,
        reviewedAt: new Date(),
        changeRequestNote: note || null,
      },
    });
    if (updated.count !== 1)
      throw new AppError("This proof was already reviewed.", 409);
  });

  await notify(
    order,
    input.action === "APPROVE" ? "PROOF_APPROVED" : "PROOF_CHANGES",
    input.action === "APPROVE"
      ? "Your proof is approved"
      : "Your change request is recorded",
    input.action === "APPROVE"
      ? `Proof v${proof.version} was approved. Your job will be prepared after payment.`
      : note,
  );
}


// publish revisions
export async function publishRevision(
  id: string,
  user: SafeUser,
  input: RevisionInput,
) {
  await createRevision(await ownedOrder(id, user), user, input);
}

//  submit reviews
export async function submitReview(
  id: string,
  user: SafeUser,
  input: ReviewProofInput,
) {
  await reviewProof(await ownedOrder(id, user), user, input);
}
