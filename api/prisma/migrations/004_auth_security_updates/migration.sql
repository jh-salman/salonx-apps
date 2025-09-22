-- Migration: Auth Security Updates
-- This migration implements critical security fixes for the authentication system

-- 1. Update UserSession table with new security fields
ALTER TABLE "user_sessions" 
ADD COLUMN "tokenHash" VARCHAR(255),
ADD COLUMN "prevTokenHash" VARCHAR(255),
ADD COLUMN "rotatedAt" TIMESTAMP,
ADD COLUMN "reusedAt" TIMESTAMP;

-- 2. Update OtpRecord table with hashed OTP
ALTER TABLE "otp_records" 
ADD COLUMN "otpHash" VARCHAR(255);

-- 3. Create index for better performance on session lookups
CREATE INDEX "idx_user_sessions_user_token" ON "user_sessions" ("userId", "tokenHash");

-- 4. Deactivate all existing sessions for security (safer approach)
UPDATE "user_sessions" SET "isActive" = false;

-- 5. Note: After migration, you should:
--    - Drop the old 'token' column from user_sessions
--    - Drop the old 'otp' column from otp_records
--    - But do this in a separate migration after testing

-- Uncomment these lines after confirming the migration works:
-- ALTER TABLE "user_sessions" DROP COLUMN "token";
-- ALTER TABLE "otp_records" DROP COLUMN "otp";
