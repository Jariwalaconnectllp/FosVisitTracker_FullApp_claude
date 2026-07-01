-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'BM', 'SALESMAN');

-- CreateEnum
CREATE TYPE "DealerCategory" AS ENUM ('PLATINUM', 'GOLD', 'SILVER', 'GENERAL');

-- CreateEnum
CREATE TYPE "VisitPurpose" AS ENUM ('FOLLOW_UP', 'NEW_BUSINESS', 'COMPLAINT', 'DEMO', 'PAYMENT_COLLECTION', 'RELATIONSHIP_VISIT', 'OTHER');

-- CreateEnum
CREATE TYPE "VisitStatus" AS ENUM ('COMPLETED', 'PLANNED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "VisitorRole" AS ENUM ('SALESMAN', 'BM');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('TARGET_SET', 'TARGET_ACHIEVED', 'VISIT_REMINDER', 'SYSTEM');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "phone" TEXT,
    "role" "Role" NOT NULL,
    "bmId" TEXT,
    "region" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dealers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shopName" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "city" TEXT,
    "region" TEXT,
    "dealerCode" TEXT,
    "category" "DealerCategory" NOT NULL DEFAULT 'GENERAL',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dealers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "visits" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "visitorRole" "VisitorRole" NOT NULL,
    "dealerId" TEXT NOT NULL,
    "visitDate" TIMESTAMP(3) NOT NULL,
    "visitTime" TEXT,
    "checkInLat" DOUBLE PRECISION,
    "checkInLng" DOUBLE PRECISION,
    "photoUrl" TEXT,
    "remarks" TEXT,
    "purpose" "VisitPurpose" NOT NULL DEFAULT 'OTHER',
    "status" "VisitStatus" NOT NULL DEFAULT 'COMPLETED',
    "outcome" TEXT,
    "nextAction" TEXT,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "editHistory" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "visits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "visit_targets" (
    "id" TEXT NOT NULL,
    "salesmanId" TEXT NOT NULL,
    "setBmId" TEXT NOT NULL,
    "targetMonth" INTEGER NOT NULL,
    "targetYear" INTEGER NOT NULL,
    "targetCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "visit_targets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dealer_assignments" (
    "id" TEXT NOT NULL,
    "dealerId" TEXT NOT NULL,
    "salesmanId" TEXT NOT NULL,
    "assignedBy" TEXT,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isPrimary" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "dealer_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT,
    "message" TEXT,
    "type" "NotificationType" NOT NULL DEFAULT 'SYSTEM',
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_bmId_idx" ON "users"("bmId");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE UNIQUE INDEX "dealers_dealerCode_key" ON "dealers"("dealerCode");

-- CreateIndex
CREATE INDEX "dealers_region_idx" ON "dealers"("region");

-- CreateIndex
CREATE INDEX "dealers_category_idx" ON "dealers"("category");

-- CreateIndex
CREATE INDEX "dealers_isActive_idx" ON "dealers"("isActive");

-- CreateIndex
CREATE INDEX "visits_visitorId_month_year_idx" ON "visits"("visitorId", "month", "year");

-- CreateIndex
CREATE INDEX "visits_dealerId_month_year_idx" ON "visits"("dealerId", "month", "year");

-- CreateIndex
CREATE INDEX "visits_visitDate_idx" ON "visits"("visitDate");

-- CreateIndex
CREATE INDEX "visits_month_year_idx" ON "visits"("month", "year");

-- CreateIndex
CREATE UNIQUE INDEX "visit_targets_salesmanId_targetMonth_targetYear_key" ON "visit_targets"("salesmanId", "targetMonth", "targetYear");

-- CreateIndex
CREATE UNIQUE INDEX "dealer_assignments_dealerId_salesmanId_key" ON "dealer_assignments"("dealerId", "salesmanId");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_bmId_fkey" FOREIGN KEY ("bmId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visits" ADD CONSTRAINT "visits_visitorId_fkey" FOREIGN KEY ("visitorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visits" ADD CONSTRAINT "visits_dealerId_fkey" FOREIGN KEY ("dealerId") REFERENCES "dealers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visit_targets" ADD CONSTRAINT "visit_targets_salesmanId_fkey" FOREIGN KEY ("salesmanId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visit_targets" ADD CONSTRAINT "visit_targets_setBmId_fkey" FOREIGN KEY ("setBmId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dealer_assignments" ADD CONSTRAINT "dealer_assignments_dealerId_fkey" FOREIGN KEY ("dealerId") REFERENCES "dealers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dealer_assignments" ADD CONSTRAINT "dealer_assignments_salesmanId_fkey" FOREIGN KEY ("salesmanId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dealer_assignments" ADD CONSTRAINT "dealer_assignments_assignedBy_fkey" FOREIGN KEY ("assignedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
