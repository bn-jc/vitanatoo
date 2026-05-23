-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "invitationId" TEXT NOT NULL,
    "tier" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'mpesa',
    "payerPhone" TEXT NOT NULL,
    "transactionRef" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "adminNote" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Payment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Payment_invitationId_fkey" FOREIGN KEY ("invitationId") REFERENCES "Invitation" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PlatformConfig" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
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
    "showParents" BOOLEAN NOT NULL DEFAULT true,
    "requireMessageModeration" BOOLEAN NOT NULL DEFAULT false,
    "brideParents" TEXT,
    "groomParents" TEXT,
    "brideFather" TEXT,
    "brideMother" TEXT,
    "groomFather" TEXT,
    "groomMother" TEXT,
    "welcomeText" TEXT NOT NULL DEFAULT 'Convidam vos ao',
    "eventTitle" TEXT NOT NULL DEFAULT 'Casamento',
    "parentsText" TEXT NOT NULL DEFAULT 'Com a bênção de Deus',
    "programTitle" TEXT NOT NULL DEFAULT 'Programa do Dia',
    "galleryTitle" TEXT NOT NULL DEFAULT 'Galeria de Fotos',
    "messagesTitle" TEXT NOT NULL DEFAULT 'Felicitações',
    "rsvpTitle" TEXT NOT NULL DEFAULT 'Confirmar Presença',
    "seatingTitle" TEXT NOT NULL DEFAULT 'Mapa de Mesas',
    "registryTitle" TEXT NOT NULL DEFAULT 'Lista de Presentes',
    "splashIntro" TEXT NOT NULL DEFAULT 'Convite de Casamento',
    "splashButton" TEXT NOT NULL DEFAULT 'Abrir Convite',
    "rsvpDeadlineDate" DATETIME,
    "isPaid" BOOLEAN NOT NULL DEFAULT true,
    "paidAt" DATETIME,
    "tier" TEXT NOT NULL DEFAULT 'tier1',
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Invitation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Invitation" ("borderStyle", "brideImage", "brideName", "coupleVideoUrl", "createdAt", "customColors", "customFonts", "eventDate", "galleryImages", "galleryLayout", "groomImage", "groomName", "heroImage", "id", "layout", "location", "message", "musicUrl", "photoShape", "programAlignment", "programItems", "registryAccounts", "registryItems", "requireMessageModeration", "seatingRevealDate", "showCountdown", "showGallery", "showGuestbook", "showProgram", "showRegistry", "showSeating", "showSplash", "showStory", "showVideo", "specialEffect", "splashImage", "status", "storyContent", "storyImage", "storyTitle", "templateId", "title", "updatedAt", "userId", "videoUrl") SELECT "borderStyle", "brideImage", "brideName", "coupleVideoUrl", "createdAt", "customColors", "customFonts", "eventDate", "galleryImages", "galleryLayout", "groomImage", "groomName", "heroImage", "id", "layout", "location", "message", "musicUrl", "photoShape", "programAlignment", "programItems", "registryAccounts", "registryItems", "requireMessageModeration", "seatingRevealDate", "showCountdown", "showGallery", "showGuestbook", "showProgram", "showRegistry", "showSeating", "showSplash", "showStory", "showVideo", "specialEffect", "splashImage", "status", "storyContent", "storyImage", "storyTitle", "templateId", "title", "updatedAt", "userId", "videoUrl" FROM "Invitation";
DROP TABLE "Invitation";
ALTER TABLE "new_Invitation" RENAME TO "Invitation";
CREATE TABLE "new_Message" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "author" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "approved" BOOLEAN NOT NULL DEFAULT true,
    "invitationId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Message_invitationId_fkey" FOREIGN KEY ("invitationId") REFERENCES "Invitation" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Message" ("approved", "author", "content", "createdAt", "id", "invitationId", "updatedAt") SELECT "approved", "author", "content", "createdAt", "id", "invitationId", "updatedAt" FROM "Message";
DROP TABLE "Message";
ALTER TABLE "new_Message" RENAME TO "Message";
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "phone" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT,
    "role" TEXT NOT NULL DEFAULT 'USER',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_User" ("createdAt", "id", "name", "password", "phone", "updatedAt") SELECT "createdAt", "id", "name", "password", "phone", "updatedAt" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Payment_invitationId_key" ON "Payment"("invitationId");

-- CreateIndex
CREATE UNIQUE INDEX "PlatformConfig_key_key" ON "PlatformConfig"("key");
