import { Router } from 'express'
import { authenticate, requireTenant, requireStaffOrAbove } from '../middleware/auth'
import { requireActiveSubscription, requireFeature, checkUsageLimits } from '../middleware/subscription'
import { prisma } from '../lib/prisma'
import { StaffInvitationService } from '../services/staffInvitationService'

const router = Router()

// Apply base middleware to all staff routes
router.use(authenticate)
router.use(requireTenant)
router.use(requireActiveSubscription)

// GET /api/staff - Read staff (basic feature)
router.get('/', 
  requireFeature('staff:read'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      const tenantId = req.tenant?.id
      const queryTenantId = req.query.tenantId as string

      // Use query tenantId if provided, otherwise use current tenant
      const targetTenantId = queryTenantId || tenantId

      if (!targetTenantId) {
        return res.status(400).json({ error: 'Tenant ID is required' })
      }

      // Get staff members for the tenant
      const staff = await prisma.staff.findMany({
        where: {
          tenantId: targetTenantId
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      })

      // Format the response
      const formattedStaff = staff.map(member => ({
        id: member.id,
        name: member.name || (member.user ? `${member.user.firstName} ${member.user.lastName}` : 'Unknown'),
        email: member.user?.email || '',
        phone: member.user?.phone || '',
        role: member.role,
        status: member.status,
        commissionEnabled: member.commissionEnabled,
        commissionRate: member.commissionRate,
        createdAt: member.createdAt,
        updatedAt: member.updatedAt
      }))

      res.json({
        success: true,
        data: formattedStaff
      })
    } catch (error) {
      next(error)
    }
  }
)

// POST /api/staff - Create staff (with usage limits)
router.post('/', 
  requireFeature('staff:create'),
  checkUsageLimits,
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Create staff endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

// PUT /api/staff/:id - Update staff
router.put('/:id', 
  requireFeature('staff:update'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Update staff endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

// DELETE /api/staff/:id - Delete staff
router.delete('/:id', 
  requireFeature('staff:update'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Delete staff endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

// ===== STAFF INVITATION ROUTES =====

// POST /api/staff/invitations - Create staff invitation
router.post('/invitations', 
  requireFeature('staff:create'),
  checkUsageLimits,
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      const { email, firstName, lastName, role, message } = req.body
      const tenantId = req.tenant?.id
      const invitedByUserId = req.user?.id

      if (!email || !firstName || !lastName || !role) {
        return res.status(400).json({ 
          error: 'Email, firstName, lastName, and role are required' 
        })
      }

      const invitation = await StaffInvitationService.createInvitation({
        email,
        firstName,
        lastName,
        role,
        message,
        tenantId: tenantId!,
        invitedByUserId: invitedByUserId!
      })

      res.json({
        success: true,
        data: invitation,
        message: 'Invitation sent successfully'
      })
    } catch (error) {
      next(error)
    }
  }
)

// GET /api/staff/invitations - Get all invitations for tenant
router.get('/invitations', 
  requireFeature('staff:read'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      const tenantId = req.tenant?.id
      const status = req.query.status as string

      const invitations = await StaffInvitationService.getInvitations(
        tenantId!, 
        status as any
      )

      res.json({
        success: true,
        data: invitations
      })
    } catch (error) {
      next(error)
    }
  }
)

// GET /api/staff/invitations/:token - Get invitation by token (public)
router.get('/invitations/:token', async (req, res, next) => {
  try {
    const { token } = req.params

    const invitation = await StaffInvitationService.getInvitationByToken(token)

    res.json({
      success: true,
      data: invitation
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/staff/invitations/:token/accept - Accept invitation
router.post('/invitations/:token/accept', async (req, res, next) => {
  try {
    const { token } = req.params
    const { password, phone } = req.body

    const result = await StaffInvitationService.acceptInvitation({
      token,
      password,
      phone
    })

    if (result.requiresSignup) {
      // User doesn't exist - redirect to signup
      res.json({
        success: true,
        requiresSignup: true,
        data: result.invitation,
        message: 'Please complete signup to join the team'
      })
    } else {
      // User exists - auto-added to staff
      res.json({
        success: true,
        requiresSignup: false,
        data: result,
        message: 'Successfully joined the team!'
      })
    }
  } catch (error) {
    next(error)
  }
})

// POST /api/staff/invitations/:token/signup - Complete signup for invited user
router.post('/invitations/:token/signup', async (req, res, next) => {
  try {
    const { token } = req.params
    const { password, phone } = req.body

    if (!password) {
      return res.status(400).json({ 
        error: 'Password is required for signup' 
      })
    }

    const result = await StaffInvitationService.completeSignupForInvitedUser(
      token, 
      password, 
      phone
    )

    res.json({
      success: true,
      data: result,
      message: 'Account created and successfully joined the team!'
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/staff/invitations/:token/cancel - Cancel invitation
router.post('/invitations/:token/cancel', 
  requireFeature('staff:update'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      const { token } = req.params

      await StaffInvitationService.cancelInvitation(token)

      res.json({
        success: true,
        message: 'Invitation canceled successfully'
      })
    } catch (error) {
      next(error)
    }
  }
)

export default router