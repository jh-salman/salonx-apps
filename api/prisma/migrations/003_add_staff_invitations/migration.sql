-- =====================================================
-- Add Staff Invitation System
-- =====================================================
-- This migration adds the staff invitation functionality
-- for the SalonX platform
-- =====================================================

-- Create InvitationStatus enum
CREATE TYPE "InvitationStatus" AS ENUM ('pending', 'accepted', 'expired', 'canceled');

-- Create staff_invitations table
CREATE TABLE "staff_invitations" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "token" TEXT NOT NULL,
    "status" "InvitationStatus" NOT NULL DEFAULT 'pending',
    "invitedByUserId" TEXT NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "message" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "staff_invitations_pkey" PRIMARY KEY ("id")
);

-- Create unique constraints
CREATE UNIQUE INDEX "staff_invitations_token_key" ON "staff_invitations"("token");
CREATE UNIQUE INDEX "staff_invitations_tenantId_email_key" ON "staff_invitations"("tenantId", "email");

-- Create foreign key constraints
ALTER TABLE "staff_invitations" ADD CONSTRAINT "staff_invitations_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "staff_invitations" ADD CONSTRAINT "staff_invitations_invitedByUserId_fkey" FOREIGN KEY ("invitedByUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Create indexes for better performance
CREATE INDEX "staff_invitations_tenantId_idx" ON "staff_invitations"("tenantId");
CREATE INDEX "staff_invitations_email_idx" ON "staff_invitations"("email");
CREATE INDEX "staff_invitations_status_idx" ON "staff_invitations"("status");
CREATE INDEX "staff_invitations_expiresAt_idx" ON "staff_invitations"("expiresAt");







