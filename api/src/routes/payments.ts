import { Router } from 'express'
import { authenticate, requireTenant, requireStaffOrAbove } from '../middleware/auth'
import { requireActiveSubscription, requireFeature } from '../middleware/subscription'

const router = Router()

// Apply base middleware to all payment routes
router.use(authenticate)
router.use(requireTenant)
router.use(requireActiveSubscription)

// GET /api/payments - Read payments
router.get('/', 
  requireFeature('appointments:read'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Get payments endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

// POST /api/payments - Process payment
router.post('/', 
  requireFeature('appointments:create'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Create payment endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

export default router
