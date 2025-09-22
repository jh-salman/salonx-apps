import { Router } from 'express'
import { authenticate, requireTenant, requireStaffOrAbove } from '../middleware/auth'
import { requireActiveSubscription, requireFeature, checkUsageLimits } from '../middleware/subscription'

const router = Router()

// Apply base middleware to all service routes
router.use(authenticate)
router.use(requireTenant)
router.use(requireActiveSubscription)

// GET /api/services - Read services
router.get('/', 
  requireFeature('services:read'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Get services endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

// POST /api/services - Create service (with usage limits)
router.post('/', 
  requireFeature('services:create'),
  checkUsageLimits,
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Create service endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

// PUT /api/services/:id - Update service
router.put('/:id', 
  requireFeature('services:update'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Update service endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

// DELETE /api/services/:id - Delete service
router.delete('/:id', 
  requireFeature('services:update'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Delete service endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

export default router
