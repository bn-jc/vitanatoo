-- AlterTable
ALTER TABLE "Invitation" ADD COLUMN "countdownReminderEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Invitation" ADD COLUMN "countdownRecipientPhones" TEXT;
ALTER TABLE "Invitation" ADD COLUMN "countdownReminderTemplate" TEXT;
ALTER TABLE "Invitation" ADD COLUMN "countdownLastSentAt" DATETIME;
