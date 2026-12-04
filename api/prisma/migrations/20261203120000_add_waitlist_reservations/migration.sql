ALTER TABLE "BorrowRequest" ADD COLUMN "reserved" BOOLEAN NOT NULL DEFAULT false;

-- Close any duplicate active entries (keeping the oldest) before enforcing uniqueness.
UPDATE "WaitlistEntry" AS later SET "status" = 'CANCELLED'
WHERE later."status" = 'WAITING' AND EXISTS (
  SELECT 1 FROM "WaitlistEntry" AS earlier
  WHERE earlier."userId" = later."userId" AND earlier."bookId" = later."bookId"
    AND earlier."status" = 'WAITING' AND earlier."id" < later."id"
);

CREATE UNIQUE INDEX "WaitlistEntry_one_waiting_per_user_book"
  ON "WaitlistEntry"("userId", "bookId") WHERE "status" = 'WAITING';
