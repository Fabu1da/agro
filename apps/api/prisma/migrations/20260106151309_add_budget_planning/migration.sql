/*
  Warnings:

  - The values [PLEDGED] on the enum `CommitmentStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `priority` on the `budget_items` table. All the data in the column will be lost.
  - You are about to drop the column `fullyFundedAt` on the `budget_plans` table. All the data in the column will be lost.
  - You are about to drop the column `percentage` on the `investor_commitments` table. All the data in the column will be lost.
  - Made the column `seasonId` on table `budget_plans` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `sharePercent` to the `investor_commitments` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "CommitmentStatus_new" AS ENUM ('PENDING', 'CONFIRMED', 'DISBURSED', 'CANCELLED');
ALTER TABLE "investor_commitments" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "investor_commitments" ALTER COLUMN "status" TYPE "CommitmentStatus_new" USING ("status"::text::"CommitmentStatus_new");
ALTER TYPE "CommitmentStatus" RENAME TO "CommitmentStatus_old";
ALTER TYPE "CommitmentStatus_new" RENAME TO "CommitmentStatus";
DROP TYPE "CommitmentStatus_old";
ALTER TABLE "investor_commitments" ALTER COLUMN "status" SET DEFAULT 'PENDING';
COMMIT;

-- DropForeignKey
ALTER TABLE "budget_plans" DROP CONSTRAINT "budget_plans_seasonId_fkey";

-- AlterTable
ALTER TABLE "budget_items" DROP COLUMN "priority",
ADD COLUMN     "notes" TEXT,
ADD COLUMN     "quantity" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "unitPrice" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "budget_plans" DROP COLUMN "fullyFundedAt",
ALTER COLUMN "seasonId" SET NOT NULL;

-- AlterTable
ALTER TABLE "investor_commitments" DROP COLUMN "percentage",
ADD COLUMN     "sharePercent" DOUBLE PRECISION NOT NULL,
ALTER COLUMN "status" SET DEFAULT 'PENDING';

-- AddForeignKey
ALTER TABLE "budget_plans" ADD CONSTRAINT "budget_plans_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "seasons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
