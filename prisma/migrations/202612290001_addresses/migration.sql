CREATE TABLE "Address" ("id" UUID NOT NULL, "userId" UUID NOT NULL, "firstName" TEXT NOT NULL, "lastName" TEXT NOT NULL, "address" TEXT NOT NULL, "city" TEXT NOT NULL, "state" TEXT NOT NULL, "pinCode" TEXT NOT NULL, "phone" TEXT NOT NULL, CONSTRAINT "Address_pkey" PRIMARY KEY ("id"));
CREATE INDEX "Address_userId_idx" ON "Address"("userId");
ALTER TABLE "Address" ADD CONSTRAINT "Address_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
