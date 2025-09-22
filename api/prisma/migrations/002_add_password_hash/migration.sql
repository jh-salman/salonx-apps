-- Add passwordHash field to users table
ALTER TABLE "users" ADD COLUMN "passwordHash" TEXT NOT NULL DEFAULT '';

-- Update existing users with a default password hash (users will need to reset their passwords)
-- This is a temporary solution - in production, you should handle this differently
UPDATE "users" SET "passwordHash" = '$2a$12$default.hash.for.existing.users' WHERE "passwordHash" = '';

-- Make passwordHash required (remove default)
ALTER TABLE "users" ALTER COLUMN "passwordHash" DROP DEFAULT;
