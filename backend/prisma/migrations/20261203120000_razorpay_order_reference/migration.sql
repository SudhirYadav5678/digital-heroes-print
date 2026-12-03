-- Keep existing prices, currencies and payment references intact.
BEGIN;
ALTER TABLE "Order" ADD COLUMN "razorpayOrderId" TEXT;
CREATE UNIQUE INDEX "Order_razorpayOrderId_key" ON "Order"("razorpayOrderId");
COMMIT;
