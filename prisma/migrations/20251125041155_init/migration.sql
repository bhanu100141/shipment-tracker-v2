-- CreateTable
CREATE TABLE "PlanningSheet" (
    "id" TEXT NOT NULL,
    "planNumber" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "totalCBM" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalWeight" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalCartons" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PlanningSheet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Shop" (
    "id" TEXT NOT NULL,
    "planningSheetId" TEXT NOT NULL,
    "shopName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Shop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Item" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "itemNumber" TEXT NOT NULL,
    "itemDetail" TEXT NOT NULL,
    "correctItemDetail" TEXT,
    "estimatedTotalCartons" INTEGER NOT NULL,
    "qtyPerCarton" INTEGER NOT NULL,
    "estimatedTotalQty" INTEGER NOT NULL,
    "unit" TEXT NOT NULL,
    "pricePerUnit" DOUBLE PRECISION NOT NULL,
    "estimatedBillAmount" DOUBLE PRECISION NOT NULL,
    "discount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "freightAndPackaging" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "estimatedTotalAmount" DOUBLE PRECISION NOT NULL,
    "deposit" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "estimatedBalanceAmount" DOUBLE PRECISION NOT NULL,
    "cbmPerCarton" DOUBLE PRECISION NOT NULL,
    "estimatedTotalCBM" DOUBLE PRECISION NOT NULL,
    "kgPerCarton" DOUBLE PRECISION NOT NULL,
    "estimatedTotalWeight" DOUBLE PRECISION NOT NULL,
    "containerNumber" TEXT NOT NULL,
    "containerPosition" TEXT,
    "actualTotalCartons" INTEGER,
    "actualTotalQty" INTEGER,
    "actualBillAmount" DOUBLE PRECISION,
    "actualTotalAmount" DOUBLE PRECISION,
    "actualBalanceAmount" DOUBLE PRECISION,
    "actualTotalCBM" DOUBLE PRECISION,
    "actualTotalWeight" DOUBLE PRECISION,
    "loadedAt" TIMESTAMP(3),
    "receivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QRCode" (
    "id" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "qrData" TEXT NOT NULL,
    "cartonNumber" INTEGER NOT NULL,
    "totalCartons" INTEGER NOT NULL,
    "scannedAtSource" TIMESTAMP(3),
    "scannedAtDestination" TIMESTAMP(3),
    "scannedBy" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QRCode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlanningSheet_planNumber_key" ON "PlanningSheet"("planNumber");

-- CreateIndex
CREATE INDEX "Shop_planningSheetId_idx" ON "Shop"("planningSheetId");

-- CreateIndex
CREATE INDEX "Item_shopId_idx" ON "Item"("shopId");

-- CreateIndex
CREATE UNIQUE INDEX "QRCode_qrData_key" ON "QRCode"("qrData");

-- CreateIndex
CREATE INDEX "QRCode_itemId_idx" ON "QRCode"("itemId");

-- CreateIndex
CREATE INDEX "QRCode_qrData_idx" ON "QRCode"("qrData");

-- AddForeignKey
ALTER TABLE "Shop" ADD CONSTRAINT "Shop_planningSheetId_fkey" FOREIGN KEY ("planningSheetId") REFERENCES "PlanningSheet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Item" ADD CONSTRAINT "Item_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QRCode" ADD CONSTRAINT "QRCode_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE CASCADE ON UPDATE CASCADE;
