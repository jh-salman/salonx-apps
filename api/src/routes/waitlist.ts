import { Router } from 'express'
import { authenticate, requireTenant, requireStaffOrAbove } from '../middleware/auth'
import { requireActiveSubscription, requireFeature } from '../middleware/subscription'

const router = Router()

// Apply base middleware to all waitlist routes
router.use(authenticate)
router.use(requireTenant)
router.use(requireActiveSubscription)

// GET /api/waitlist - Read waitlist
router.get('/', 
  requireFeature('appointments:read'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Get waitlist endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

// POST /api/waitlist - Add to waitlist
router.post('/', 
  requireFeature('appointments:create'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Create waitlist entry endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

export default router
