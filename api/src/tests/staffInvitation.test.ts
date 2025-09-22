import { describe, it, expect, beforeEach, afterEach } from '@jest/globals'
import { PrismaClient } from '@prisma/client'
import { StaffInvitationService } from '../services/staffInvitationService'
import { CustomError } from '../middleware/errorHandler'

const prisma = new PrismaClient()

describe('Staff Invitation Service', () => {
  const testTenantId = 'test-tenant-123'
  const testUserId = 'test-user-123'
  const testEmail = 'test@example.com'

  beforeEach(async () => {
    // Clean up test data
    await prisma.staffInvitation.deleteMany({
      where: { tenantId: testTenantId }
    })
    await prisma.staff.deleteMany({
      where: { tenantId: testTenantId }
    })
    await prisma.user.deleteMany({
      where: { email: testEmail }
    })
  })

  afterEach(async () => {
    // Clean up test data
    await prisma.staffInvitation.deleteMany({
      where: { tenantId: testTenantId }
    })
    await prisma.staff.deleteMany({
      where: { tenantId: testTenantId }
    })
    await prisma.user.deleteMany({
      where: { email: testEmail }
    })
  })

  describe('createInvitation', () => {
    it('should create invitation successfully for new email', async () => {
      const invitationData = {
        email: testEmail,
        firstName: 'John',
        lastName: 'Doe',
        role: 'Staff' as any,
        message: 'Welcome to our team!',
        tenantId: testTenantId,
        invitedByUserId: testUserId
      }

      const invitation = await StaffInvitationService.createInvitation(invitationData)

      expect(invitation).toBeDefined()
      expect(invitation.email).toBe(testEmail)
      expect(invitation.firstName).toBe('John')
      expect(invitation.lastName).toBe('Doe')
      expect(invitation.role).toBe('Staff')
      expect(invitation.status).toBe('pending')
      expect(invitation.invitationToken).toBeDefined()
    })

    it('should allow unlimited invitations to same email', async () => {
      const invitationData = {
        email: testEmail,
        firstName: 'John',
        lastName: 'Doe',
        role: 'Staff' as any,
        message: 'Welcome to our team!',
        tenantId: testTenantId,
        invitedByUserId: testUserId
      }

      // Create first invitation
      const firstInvitation = await StaffInvitationService.createInvitation(invitationData)
      expect(firstInvitation.status).toBe('pending')

      // Create second invitation to same email
      const secondInvitation = await StaffInvitationService.createInvitation(invitationData)
      expect(secondInvitation.status).toBe('pending')

      // Check that first invitation is now expired
      const expiredInvitation = await prisma.staffInvitation.findUnique({
        where: { id: firstInvitation.id }
      })
      expect(expiredInvitation?.status).toBe('expired')

      // Check that second invitation is still pending
      const activeInvitation = await prisma.staffInvitation.findUnique({
        where: { id: secondInvitation.id }
      })
      expect(activeInvitation?.status).toBe('pending')
    })

    it('should throw 409 error if user is already staff member', async () => {
      // Create user
      const user = await prisma.user.create({
        data: {
          email: testEmail,
          firstName: 'John',
          lastName: 'Doe',
          passwordHash: 'hashed-password'
        }
      })

      // Create staff member
      await prisma.staff.create({
        data: {
          tenantId: testTenantId,
          userId: user.id,
          name: 'John Doe',
          role: 'Staff',
          status: 'active'
        }
      })

      const invitationData = {
        email: testEmail,
        firstName: 'John',
        lastName: 'Doe',
        role: 'Staff' as any,
        message: 'Welcome to our team!',
        tenantId: testTenantId,
        invitedByUserId: testUserId
      }

      await expect(StaffInvitationService.createInvitation(invitationData))
        .rejects
        .toThrow('ALREADY_STAFF')
    })

    it('should accept invitation for existing user without password', async () => {
      // Create user
      const user = await prisma.user.create({
        data: {
          email: testEmail,
          firstName: 'John',
          lastName: 'Doe',
          passwordHash: 'hashed-password'
        }
      })

      // Create invitation
      const invitation = await prisma.staffInvitation.create({
        data: {
          email: testEmail,
          firstName: 'John',
          lastName: 'Doe',
          role: 'Staff',
          invitationToken: 'test-token-123',
          tenantId: testTenantId,
          invitedByUserId: testUserId,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
        }
      })

      // Accept invitation
      const result = await StaffInvitationService.acceptInvitation({
        token: invitation.invitationToken,
        phone: '+1234567890'
      })

      expect(result.requiresSignup).toBe(false)
      expect(result.user).toBeDefined()
      expect(result.staff).toBeDefined()

      // Check that staff member was created
      const staff = await prisma.staff.findFirst({
        where: {
          tenantId: testTenantId,
          userId: user.id
        }
      })
      expect(staff).toBeDefined()
      expect(staff?.role).toBe('Staff')
    })

    it('should redirect to signup for new user', async () => {
      // Create invitation
      const invitation = await prisma.staffInvitation.create({
        data: {
          email: testEmail,
          firstName: 'John',
          lastName: 'Doe',
          role: 'Staff',
          invitationToken: 'test-token-123',
          tenantId: testTenantId,
          invitedByUserId: testUserId,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
        }
      })

      // Accept invitation
      const result = await StaffInvitationService.acceptInvitation({
        token: invitation.invitationToken
      })

      expect(result.requiresSignup).toBe(true)
      expect(result.invitation).toBeDefined()
      expect(result.invitation.email).toBe(testEmail)
    })

    it('should invalidate old tokens when new invitation is created', async () => {
      const invitationData = {
        email: testEmail,
        firstName: 'John',
        lastName: 'Doe',
        role: 'Staff' as any,
        message: 'Welcome to our team!',
        tenantId: testTenantId,
        invitedByUserId: testUserId
      }

      // Create first invitation
      const firstInvitation = await StaffInvitationService.createInvitation(invitationData)
      const firstToken = firstInvitation.invitationToken

      // Create second invitation
      const secondInvitation = await StaffInvitationService.createInvitation(invitationData)
      const secondToken = secondInvitation.invitationToken

      // Try to accept with old token - should fail
      await expect(StaffInvitationService.acceptInvitation({
        token: firstToken
      })).rejects.toThrow()

      // Try to accept with new token - should work
      const result = await StaffInvitationService.acceptInvitation({
        token: secondToken
      })
      expect(result.requiresSignup).toBe(true)
    })
  })
})


