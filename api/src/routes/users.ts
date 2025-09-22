import { Router } from 'express'
import { authenticate, requireTenant } from '../middleware/auth'
import { requireActiveSubscription } from '../middleware/subscription'

const router = Router()

// Apply base middleware to all user routes
router.use(authenticate)
router.use(requireTenant)
router.use(requireActiveSubscription)

// GET /api/users/profile - Get user profile
router.get('/profile', async (req, res, next) => {
  try {
    res.json({ message: 'Get user profile endpoint - to be implemented' })
  } catch (error) {
    next(error)
  }
})

// PUT /api/users/profile - Update user profile
router.put('/profile', async (req, res, next) => {
  try {
    res.json({ message: 'Update user profile endpoint - to be implemented' })
  } catch (error) {
    next(error)
  }
})

export default router
