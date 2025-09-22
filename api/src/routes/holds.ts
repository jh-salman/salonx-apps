import { Router } from 'express'
import { authenticate, requireTenant, requireStaffOrAbove } from '../middleware/auth'
import { requireActiveSubscription, requireFeature } from '../middleware/subscription'

const router = Router()

// Apply base middleware to all hold routes
router.use(authenticate)
router.use(requireTenant)
router.use(requireActiveSubscription)

// GET /api/holds - Read holds
router.get('/', 
  requireFeature('appointments:read'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Get holds endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

// POST /api/holds - Create hold
router.post('/', 
  requireFeature('appointments:create'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Create hold endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

export default router
