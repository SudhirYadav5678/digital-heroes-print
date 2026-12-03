import type { SafeUser } from "../auth/auth.types.js";
import { prisma } from "../config/prisma.js";
import { AppError } from "../middleware/error.middleware.js";

// get an order by its ID, ensuring it exists and belongs to the requesting user (unless the user is an admin)  
export async function ownedOrder(id: string, user: SafeUser) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: { proofVersions: { orderBy: { version: "desc" } } },
  });
  if (!order) throw new AppError("Order not found.", 404);
  if (user.role !== "ADMIN" && order.userId !== user.id)
    throw new AppError("Order not found.", 404);
  return order;
}
