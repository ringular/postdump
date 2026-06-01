/*
  Warnings:

  - Added the required column `updatedAt` to the `platform_accounts` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_platform_accounts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "isConnected" BOOLEAN NOT NULL DEFAULT false,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "tokenExpiresAt" DATETIME,
    "lastSyncedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_platform_accounts" ("id", "isConnected", "lastSyncedAt", "provider", "userId") SELECT "id", "isConnected", "lastSyncedAt", "provider", "userId" FROM "platform_accounts";
DROP TABLE "platform_accounts";
ALTER TABLE "new_platform_accounts" RENAME TO "platform_accounts";
CREATE UNIQUE INDEX "platform_accounts_userId_provider_key" ON "platform_accounts"("userId", "provider");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
