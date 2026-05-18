-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "author" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "approved" BOOLEAN NOT NULL DEFAULT false,
    "invitationId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Message_invitationId_fkey" FOREIGN KEY ("invitationId") REFERENCES "Invitation" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Table" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL DEFAULT 10,
    "invitationId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Table_invitationId_fkey" FOREIGN KEY ("invitationId") REFERENCES "Invitation" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Guest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "count" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "invitationId" TEXT NOT NULL,
    "tableId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Guest_invitationId_fkey" FOREIGN KEY ("invitationId") REFERENCES "Invitation" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Guest_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "Table" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Guest" ("count", "createdAt", "id", "invitationId", "name", "status", "updatedAt") SELECT "count", "createdAt", "id", "invitationId", "name", "status", "updatedAt" FROM "Guest";
DROP TABLE "Guest";
ALTER TABLE "new_Guest" RENAME TO "Guest";
CREATE TABLE "new_Invitation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "brideName" TEXT NOT NULL,
    "groomName" TEXT NOT NULL,
    "brideImage" TEXT,
    "groomImage" TEXT,
    "heroImage" TEXT,
    "splashImage" TEXT,
    "eventDate" DATETIME,
    "location" TEXT,
    "message" TEXT,
    "templateId" TEXT NOT NULL DEFAULT 'vitana',
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "showCountdown" BOOLEAN NOT NULL DEFAULT true,
    "showVideo" BOOLEAN NOT NULL DEFAULT false,
    "videoUrl" TEXT,
    "coupleVideoUrl" TEXT,
    "showGuestbook" BOOLEAN NOT NULL DEFAULT true,
    "showGallery" BOOLEAN NOT NULL DEFAULT true,
    "galleryLayout" TEXT NOT NULL DEFAULT 'grid',
    "galleryImages" TEXT,
    "showStory" BOOLEAN NOT NULL DEFAULT true,
    "storyTitle" TEXT,
    "storyContent" TEXT,
    "storyImage" TEXT,
    "showProgram" BOOLEAN NOT NULL DEFAULT true,
    "programItems" TEXT,
    "musicUrl" TEXT,
    "showSeating" BOOLEAN NOT NULL DEFAULT false,
    "seatingRevealDate" DATETIME,
    "showRegistry" BOOLEAN NOT NULL DEFAULT false,
    "registryItems" TEXT,
    "registryAccounts" TEXT,
    "customColors" TEXT,
    "customFonts" TEXT,
    "photoShape" TEXT NOT NULL DEFAULT 'polaroid',
    "layout" TEXT NOT NULL DEFAULT 'centered',
    "borderStyle" TEXT NOT NULL DEFAULT 'thin',
    "programAlignment" TEXT NOT NULL DEFAULT 'center',
    "specialEffect" TEXT NOT NULL DEFAULT 'none',
    "showSplash" BOOLEAN NOT NULL DEFAULT true,
    "requireMessageModeration" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Invitation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Invitation" ("brideImage", "brideName", "createdAt", "eventDate", "groomImage", "groomName", "heroImage", "id", "title", "updatedAt", "userId") SELECT "brideImage", "brideName", "createdAt", "eventDate", "groomImage", "groomName", "heroImage", "id", "title", "updatedAt", "userId" FROM "Invitation";
DROP TABLE "Invitation";
ALTER TABLE "new_Invitation" RENAME TO "Invitation";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
