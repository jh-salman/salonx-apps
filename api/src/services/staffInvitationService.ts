import { PrismaClient, Role, InvitationStatus } from '@prisma/client'
import { randomBytes } from 'crypto'
import bcrypt from 'bcryptjs'
import { NotificationService } from './notificationService'
import { CustomError } from '../middleware/errorHandler'

const prisma = new PrismaClient()

export interface CreateInvitationData {
  email: string
  firstName: string
  lastName: string
  role: Role
  message?: string
  tenantId: string
  invitedByUserId: string
}

export interface AcceptInvitationData {
  token: string
  password?: string
  phone?: string
}

export class StaffInvitationService {
  /**
   * Create a new staff invitation
   * Allows unlimited invitations to same email - latest token is always valid
   */
  static async createInvitation(data: CreateInvitationData) {
    const { email, firstName, lastName, role, message, tenantId, invitedByUserId } = data

    console.log('Creating invitation for email:', email, 'tenantId:', tenantId)
    
    // Check if user already exists and is already a staff member in this tenant
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      const existingStaff = await prisma.staff.findFirst({
        where: {
          tenantId,
          userId: existingUser.id
        }
      })

      if (existingStaff) {
        throw new CustomError('ALREADY_STAFF', 409)
      }
    }

    // Mark ALL existing invitations for this email as 'expired' (unlimited invitations allowed)
    const updatedInvitations = await prisma.staffInvitation.updateMany({
      where: {
        tenantId,
        email,
        status: 'pending'
      },
      data: {
        status: 'expired'
      }
    })
    
    console.log('Marked existing invitations as expired:', updatedInvitations.count)

    // Generate new secure token
    const token = randomBytes(32).toString('hex')
    
    // Set expiration date (7 days from now)
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 7)

    // Create new invitation (latest token is always valid)
    const invitation = await prisma.staffInvitation.create({
      data: {
        email,
        firstName,
        lastName,
        role,
        invitationToken: token,
        message,
        tenantId,
        invitedByUserId,
        expiresAt
      } as any,
      include: {
        invitedBy: {
          select: {
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    })

    // Send invitation email
    await this.sendInvitationEmail(invitation)

    return invitation
  }

  /**
   * Get all invitations for a tenant
   */
  static async getInvitations(tenantId: string, status?: InvitationStatus) {
    const where: any = { tenantId }
    
    if (status) {
      where.status = status
    }

    return await prisma.staffInvitation.findMany({
      where,
      include: {
        invitedBy: {
          select: {
            firstName: true,
            lastName: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })
  }

  /**
   * Get invitation by token
   * Only latest token is valid - all others are automatically expired
   */
  static async getInvitationByToken(token: string) {
    const invitation = await prisma.staffInvitation.findUnique({
      where: { invitationToken: token } as any,
      include: {
        invitedBy: {
          select: {
            firstName: true,
            lastName: true,
            email: true
          }
        },
        tenant: {
          select: {
            id: true,
            name: true,
            domain: true
          }
        }
      }
    })

    if (!invitation) {
      throw new CustomError('Invalid invitation token', 404)
    }

    // Check if invitation is expired
    if (invitation.expiresAt < new Date()) {
      // Mark as expired
      await prisma.staffInvitation.update({
        where: { id: invitation.id },
        data: { status: 'expired' }
      })
      throw new CustomError('Invitation has expired', 410)
    }

    // Check if invitation is already accepted or canceled
    if (invitation.status !== 'pending') {
      throw new CustomError(`Invitation has been ${invitation.status}`, 410)
    }

    return invitation
  }

  /**
   * Accept invitation and create staff member
   * Auto-adds to staff if user exists, redirects to signup if new user
   */
  static async acceptInvitation(data: AcceptInvitationData) {
    const { token, password, phone } = data

    // Get invitation
    const invitation = await this.getInvitationByToken(token)

    // Check if user already exists
    let user = await prisma.user.findUnique({
      where: { email: invitation.email }
    })

    if (!user) {
      // User doesn't exist - redirect to signup (no password required here)
      // Return special response indicating signup required
      return {
        requiresSignup: true,
        invitation: {
          email: invitation.email,
          firstName: (invitation as any).firstName,
          lastName: (invitation as any).lastName,
          tenantId: invitation.tenantId,
          role: invitation.role,
          token: (invitation as any).invitationToken
        }
      }
    }

    // User exists - auto-add to staff (no password required)
    // Update user with invitation details
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        firstName: (invitation as any).firstName,
        lastName: (invitation as any).lastName,
        phone: phone || user.phone,
        emailVerified: true
      }
    })

    // Create staff member
    const staff = await prisma.staff.create({
      data: {
        tenantId: invitation.tenantId,
        userId: user.id,
        name: `${(invitation as any).firstName} ${(invitation as any).lastName}`,
        role: invitation.role,
        status: 'active'
      }
    })

    // Create or update user-tenant membership
    await prisma.userTenant.upsert({
      where: {
        userId_tenantId: {
          userId: user.id,
          tenantId: invitation.tenantId
        }
      },
      update: {
        role: invitation.role,
        isDefault: false
      },
      create: {
        userId: user.id,
        tenantId: invitation.tenantId,
        role: invitation.role,
        isDefault: false
      }
    })

    // Update invitation status
    await prisma.staffInvitation.update({
      where: { id: invitation.id },
      data: {
        status: 'accepted',
        acceptedAt: new Date()
      }
    })

    return {
      requiresSignup: false,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName
      },
      staff: {
        id: staff.id,
        name: staff.name,
        role: staff.role
      }
    }
  }

  /**
   * Complete signup for invited user
   */
  static async completeSignupForInvitedUser(token: string, password: string, phone?: string) {
    const invitation = await this.getInvitationByToken(token)

    // Check if user already exists (should not happen at this point)
    const existingUser = await prisma.user.findUnique({
      where: { email: invitation.email }
    })

    if (existingUser) {
      throw new CustomError('User already exists', 409)
    }

    // Create new user
    const hashedPassword = await bcrypt.hash(password, 12)

    const user = await prisma.user.create({
      data: {
        email: invitation.email,
        passwordHash: hashedPassword,
        firstName: (invitation as any).firstName,
        lastName: (invitation as any).lastName,
        phone: phone || null,
        emailVerified: true // Auto-verify email for invited users
      }
    })

    // Create staff member
    const staff = await prisma.staff.create({
      data: {
        tenantId: invitation.tenantId,
        userId: user.id,
        name: `${(invitation as any).firstName} ${(invitation as any).lastName}`,
        role: invitation.role,
        status: 'active'
      }
    })

    // Create user-tenant membership
    await prisma.userTenant.create({
      data: {
        userId: user.id,
        tenantId: invitation.tenantId,
        role: invitation.role,
        isDefault: false
      }
    })

    // Update invitation status
    await prisma.staffInvitation.update({
      where: { id: invitation.id },
      data: {
        status: 'accepted',
        acceptedAt: new Date()
      }
    })

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName
      },
      staff: {
        id: staff.id,
        name: staff.name,
        role: staff.role
      }
    }
  }

  /**
   * Cancel invitation
   */
  static async cancelInvitation(id: string, tenantId: string) {
    // Find invitation by ID and tenant
    const invitation = await prisma.staffInvitation.findFirst({
      where: {
        id: id,
        tenantId: tenantId,
        status: 'pending'
      }
    })

    if (!invitation) {
      throw new CustomError('Invitation not found or already processed')
    }

    await prisma.staffInvitation.update({
      where: { id: invitation.id },
      data: {
        status: 'canceled'
      }
    })

    return { success: true }
  }

  /**
   * Send invitation email
   */
  private static async sendInvitationEmail(invitation: any) {
    try {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000'
      const acceptUrl = `${frontendUrl}/staff/invitation/accept?token=${invitation.invitationToken}`

      const emailData = {
        to: invitation.email,
        subject: `You're invited to join ${"SalonX Business"}`,
        template: 'staff-invitation',
        data: {
          firstName: (invitation as any).firstName,
          lastName: (invitation as any).lastName,
          tenantName: "SalonX Business",
          inviterName: `${invitation.invitedBy.firstName} ${invitation.invitedBy.lastName}`,
          role: invitation.role,
          message: invitation.message,
          acceptUrl,
          expiresAt: invitation.expiresAt
        }
      }

      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #f0741a;">You're Invited to Join SalonX!</h2>
          <p>Hello ${(invitation as any).firstName} ${(invitation as any).lastName},</p>
          <p>You have been invited to join <strong>SalonX Business</strong> as a <strong>${invitation.role}</strong>.</p>
          <p><strong>Invited by:</strong> ${invitation.invitedBy.firstName} ${invitation.invitedBy.lastName}</p>
          ${invitation.message ? `<p><strong>Message:</strong> ${invitation.message}</p>` : ""}
          <div style="text-align: center; margin: 30px 0;">
            <a href="${acceptUrl}" style="background-color: #f0741a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Accept Invitation</a>
          </div>
          <p><strong>This invitation expires on:</strong> ${new Date(invitation.expiresAt).toLocaleDateString()}</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">© 2024 SalonX. All rights reserved.</p>
        </div>
      `;

      await NotificationService.sendEmail(invitation.email, emailData.subject, html)
      console.log('Email data:', emailData)
      console.log('Invitation email sent to:', invitation.email)
    } catch (error) {
      console.error('Failed to send invitation email:', error)
      // Don't throw error - invitation is still created
    }
  }
}