-- AlterTable
ALTER TABLE "Invitation" ADD COLUMN "rsvpReminderEnabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Guest" ADD COLUMN "rsvpReminderNotifiedAt" DATETIME;
