-- Add upload ownership/storage and proof snapshots to the existing database.
-- Existing tables and rows are preserved.
BEGIN;

ALTER TABLE "GalleryItem" ADD COLUMN "imageUploadId" TEXT;

ALTER TABLE "ProofVersion"
  ADD COLUMN "configurationJson" TEXT NOT NULL DEFAULT '{}',
  ADD COLUMN "designStateJson" TEXT NOT NULL DEFAULT '{}';

CREATE TABLE "Upload" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "storageJson" TEXT NOT NULL DEFAULT '{}',
  "mime" TEXT NOT NULL,
  "path" TEXT NOT NULL,
  "size" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Upload_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Upload_userId_idx" ON "Upload"("userId");
ALTER TABLE "Upload" ADD CONSTRAINT "Upload_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
