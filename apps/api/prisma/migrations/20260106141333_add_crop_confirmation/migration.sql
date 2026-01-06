-- AlterTable
ALTER TABLE "crops" ADD COLUMN     "minHaRequired" DOUBLE PRECISION NOT NULL DEFAULT 0.25;

-- CreateTable
CREATE TABLE "crop_confirmations" (
    "id" TEXT NOT NULL,
    "recommendationId" TEXT NOT NULL,
    "cropId" TEXT NOT NULL,
    "allocatedHa" DOUBLE PRECISION NOT NULL,
    "confirmed" BOOLEAN NOT NULL DEFAULT true,
    "confirmedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,

    CONSTRAINT "crop_confirmations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crop_compatibilities" (
    "id" TEXT NOT NULL,
    "primaryCropId" TEXT NOT NULL,
    "companionCropId" TEXT NOT NULL,
    "benefit" TEXT NOT NULL,

    CONSTRAINT "crop_compatibilities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "crop_confirmations_recommendationId_cropId_key" ON "crop_confirmations"("recommendationId", "cropId");

-- CreateIndex
CREATE UNIQUE INDEX "crop_compatibilities_primaryCropId_companionCropId_key" ON "crop_compatibilities"("primaryCropId", "companionCropId");

-- AddForeignKey
ALTER TABLE "crop_confirmations" ADD CONSTRAINT "crop_confirmations_recommendationId_fkey" FOREIGN KEY ("recommendationId") REFERENCES "recommendations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crop_confirmations" ADD CONSTRAINT "crop_confirmations_cropId_fkey" FOREIGN KEY ("cropId") REFERENCES "crops"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crop_compatibilities" ADD CONSTRAINT "crop_compatibilities_primaryCropId_fkey" FOREIGN KEY ("primaryCropId") REFERENCES "crops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crop_compatibilities" ADD CONSTRAINT "crop_compatibilities_companionCropId_fkey" FOREIGN KEY ("companionCropId") REFERENCES "crops"("id") ON DELETE CASCADE ON UPDATE CASCADE;
