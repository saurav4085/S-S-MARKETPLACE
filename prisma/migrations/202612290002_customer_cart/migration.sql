CREATE TABLE "CustomerCart" ("userId" UUID NOT NULL, "items" JSONB NOT NULL, CONSTRAINT "CustomerCart_pkey" PRIMARY KEY ("userId"));
ALTER TABLE "CustomerCart" ADD CONSTRAINT "CustomerCart_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
