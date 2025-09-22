import { Router } from 'express'
import { authenticate, requireTenant, requireStaffOrAbove } from '../middleware/auth'
import { requireActiveSubscription, requireFeature } from '../middleware/subscription'

const router = Router()

// Apply base middleware to all analytics routes
router.use(authenticate)
router.use(requireTenant)
router.use(requireActiveSubscription)

// GET /api/analytics/basic - Basic analytics with tenant filtering
router.get('/basic', 
  requireFeature('analytics:basic'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      const tenantId = req.user!.tenantId
      
      // TODO: Fetch basic analytics from database with tenantId filter
      // const analytics = await prisma.analytics.findMany({
      //   where: { tenantId: tenantId }
      // })
      
      res.json({ 
        message: 'Basic analytics endpoint - to be implemented',
        tenantId: tenantId // Include tenant ID for debugging
      })
    } catch (error) {
      next(error)
    }
  }
)

// GET /api/analytics/advanced - Advanced analytics (Standard+)
router.get('/advanced', 
  requireFeature('analytics:advanced'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Advanced analytics endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

// GET /api/analytics/premium - Premium analytics (Premium only)
router.get('/premium', 
  requireFeature('analytics:premium'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Premium analytics endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

// GET /api/analytics/dashboard - Dashboard (basic analytics)
router.get('/dashboard', 
  requireFeature('analytics:basic'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Get analytics dashboard endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

// GET /api/analytics/revenue - Revenue analytics (basic)
router.get('/revenue', 
  requireFeature('analytics:basic'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      res.json({ message: 'Get revenue analytics endpoint - to be implemented' })
    } catch (error) {
      next(error)
    }
  }
)

export default router
