ALTER TYPE "Role" ADD VALUE 'ADMIN';
ALTER TABLE "Vendor" ADD COLUMN "blockedAt" TIMESTAMP(3);
ALTER TABLE "AuditEvent" ADD COLUMN "actorId" UUID;

CREATE TABLE "DeliveryPartner" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "vehicle" TEXT NOT NULL,
    "status" "Approval" NOT NULL DEFAULT 'PENDING',
    "blockedAt" TIMESTAMP(3),
    "kycType" TEXT,
    "kycCiphertext" BYTEA,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DeliveryPartner_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DeliveryAssignment" (
    "orderId" UUID NOT NULL,
    "partnerId" UUID NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DeliveryAssignment_pkey" PRIMARY KEY ("orderId")
);

CREATE UNIQUE INDEX "DeliveryPartner_email_key" ON "DeliveryPartner"("email");
CREATE INDEX "DeliveryAssignment_partnerId_idx" ON "DeliveryAssignment"("partnerId");
ALTER TABLE "DeliveryAssignment" ADD CONSTRAINT "DeliveryAssignment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DeliveryAssignment" ADD CONSTRAINT "DeliveryAssignment_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "DeliveryPartner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
