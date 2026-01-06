-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('TASK_REMINDER', 'ADVISORY', 'EXPENSE_RECORDED', 'FUND_DISBURSED', 'GENERAL');

-- AlterTable
ALTER TABLE "notification_logs" ADD COLUMN     "readAt" TIMESTAMP(3),
ADD COLUMN     "relatedExpenseId" TEXT,
ADD COLUMN     "title" TEXT,
ADD COLUMN     "type" "NotificationType" NOT NULL DEFAULT 'GENERAL',
ALTER COLUMN "channel" SET DEFAULT 'IN_APP',
ALTER COLUMN "scheduledFor" SET DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "name" TEXT;
