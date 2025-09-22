import { Router, Response, NextFunction } from 'express'
import { body, param, query, validationResult } from 'express-validator'
import { authenticate, requireTenant, requireStaffOrAbove, AuthRequest } from '../middleware/auth'
import { requireActiveSubscription, requireFeature, checkUsageLimits } from '../middleware/subscription'
import { StaffInvitationService } from '../services/staffInvitationService'
import { CustomError } from '../middleware/errorHandler'

const router = Router()

// Apply base middleware to authenticated staff invitation routes only
// Public endpoints (get by token, accept invitation) are excluded

/**
 * POST /api/staff/invitations - Create staff invitation
 */
router.post('/',
  authenticate,
  requireTenant,
  requireActiveSubscription,
  requireFeature('staff:create'),
  checkUsageLimits,
  requireStaffOrAbove,
  [
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Valid email is required'),
    body('firstName')
      .trim()
      .isLength({ min: 1, max: 50 })
      .withMessage('First name is required (max 50 characters)'),
    body('lastName')
      .trim()
      .isLength({ min: 1, max: 50 })
      .withMessage('Last name is required (max 50 characters)'),
    body('role')
      .isIn(['Staff', 'Manager', 'Admin'])
      .withMessage('Role must be Staff, Manager, or Admin'),
    body('message')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Message must be less than 500 characters')
  ],
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      // Check validation errors
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          error: 'Validation failed',
          details: errors.array()
        })
      }

      const { email, firstName, lastName, role, message } = req.body
      const tenantId = req.user.tenantId!
      const invitedByUserId = req.user.id

      const invitation = await StaffInvitationService.createInvitation({
        email,
        firstName,
        lastName,
        role,
        message,
        tenantId,
        invitedByUserId
      })

      res.status(201).json({
        success: true,
        message: 'Staff invitation sent successfully',
        data: invitation
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/staff/invitations - Get all staff invitations
 */
router.get('/',
  authenticate,
  requireTenant,
  requireActiveSubscription,
  requireFeature('staff:read'),
  requireStaffOrAbove,
  [
    query('status')
      .optional()
      .isIn(['pending', 'accepted', 'expired', 'canceled'])
      .withMessage('Status must be pending, accepted, expired, or canceled')
  ],
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const tenantId = req.user.tenantId!
      const status = req.query.status as any

      const invitations = await StaffInvitationService.getInvitations(tenantId, status)

      res.json({
        success: true,
        data: invitations
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/staff/invitations/:token - Get invitation by token (public endpoint)
 */
router.get('/:token',
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { token } = req.params

      if (!token) {
        return res.status(400).json({
          error: 'Invitation token is required'
        })
      }

      const invitation = await StaffInvitationService.getInvitationByToken(token)

      return res.json({
        success: true,
        data: invitation
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * POST /api/staff/invitations/:token/accept - Accept invitation (public endpoint)
 */
router.post('/:token/accept',
  [
    body('password')
      .optional()
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long'),
    body('phone')
      .optional()
      .isMobilePhone('any')
      .withMessage('Valid phone number is required')
  ],
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      // Check validation errors
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          error: 'Validation failed',
          details: errors.array()
        })
      }

      const { token } = req.params
      const { password, phone } = req.body

      const result = await StaffInvitationService.acceptInvitation({
        token,
        password,
        phone
      })

      if (result.requiresSignup) {
        // User doesn't exist - redirect to signup
        res.status(200).json({
          success: true,
          requiresSignup: true,
          data: result.invitation,
          message: 'Please complete signup to join the team'
        })
      } else {
        // User exists - auto-added to staff
        res.status(200).json({
          success: true,
          message: 'Invitation accepted successfully. Welcome to the team!',
          data: {
            user: {
              id: result.user.id,
              email: result.user.email,
              firstName: result.user.firstName,
              lastName: result.user.lastName
            },
            staff: {
              id: result.staff.id,
              name: result.staff.name,
              role: result.staff.role
            }
          }
        })
      }
    } catch (error) {
      next(error)
    }
  }
)

/**
 * DELETE /api/staff/invitations/:id - Cancel invitation
 */
router.delete('/:id',
  authenticate,
  requireTenant,
  requireActiveSubscription,
  requireFeature('staff:update'),
  requireStaffOrAbove,
  [
    param('id')
      .isUUID()
      .withMessage('Valid invitation ID is required')
  ],
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params
      const tenantId = req.user.tenantId!

      await StaffInvitationService.cancelInvitation(id, tenantId)

      res.json({
        success: true,
        message: 'Invitation canceled successfully'
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * POST /api/staff/invitations/:id/resend - Resend invitation
 */
router.post('/:id/resend',
  authenticate,
  requireTenant,
  requireActiveSubscription,
  requireFeature('staff:update'),
  requireStaffOrAbove,
  [
    param('id')
      .isUUID()
      .withMessage('Valid invitation ID is required')
  ],
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params
      const tenantId = req.user.tenantId!

      const invitation = await StaffInvitationService.resendInvitation(id, tenantId)

      res.json({
        success: true,
        message: 'Invitation resent successfully',
        data: invitation
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * POST /api/staff/invitations/cleanup - Clean up expired invitations (admin only)
 */
router.post('/cleanup',
  requireFeature('staff:update'),
  requireStaffOrAbove,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const cleanedCount = await StaffInvitationService.cleanupExpiredInvitations()

      res.json({
        success: true,
        message: `Cleaned up ${cleanedCount} expired invitations`,
        data: { cleanedCount }
      })
    } catch (error) {
      next(error)
    }
  }
)

export default router
