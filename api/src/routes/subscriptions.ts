import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import { authenticate, requireTenant, requireOwnerOrAdmin, AuthRequest } from '../middleware/auth'
import { requireActiveSubscription, requireFeature, requirePlan } from '../middleware/subscription'
import { SubscriptionService } from '../services/subscriptionService'

const router = Router()

// Apply authentication to all subscription routes
router.use(authenticate)
router.use(requireTenant)

// GET /api/subscriptions/plans
router.get('/plans', async (req, res, next) => {
  try {
    const plans = SubscriptionService.getAvailablePlans()
    res.json({
      success: true,
      data: plans
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/subscriptions/compare
router.get('/compare', async (req, res, next) => {
  try {
    const comparison = SubscriptionService.comparePlans()
    res.json({
      success: true,
      data: comparison
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/subscriptions/current
router.get('/current', async (req: AuthRequest, res, next) => {
  try {
    const subscription = await SubscriptionService.getSubscription(req.user!.id)
    res.json({
      success: true,
      data: subscription
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/subscriptions/history
router.get('/history', requireOwnerOrAdmin, async (req: AuthRequest, res, next) => {
  try {
    const history = await SubscriptionService.getSubscriptionHistory(req.user!.tenantId!)
    res.json({
      success: true,
      data: history
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/subscriptions/status
router.get('/status', async (req: AuthRequest, res, next) => {
  try {
    const status = await SubscriptionService.checkSubscriptionStatus(req.user!.tenantId!)
    res.json({
      success: true,
      data: status
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/subscriptions/usage
router.get('/usage', requireActiveSubscription, async (req: AuthRequest, res, next) => {
  try {
    const usage = await SubscriptionService.getUsageStats(req.user!.id)
    res.json({
      success: true,
      data: usage
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/subscriptions/create
router.post('/create', [
  body('plan').isIn(['basic', 'standard', 'premium']),
  body('trialDays').optional().isInt({ min: 1, max: 30 }),
  body('stripeCustomerId').optional().isString(),
  body('stripeSubscriptionId').optional().isString()
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const subscription = await SubscriptionService.createSubscription(req.user!.id, req.body)
    res.status(201).json({
      success: true,
      message: 'Subscription created successfully',
      data: subscription
    })
  } catch (error) {
    next(error)
  }
})

// PUT /api/subscriptions/:id
router.put('/:id', requireOwnerOrAdmin, [
  body('plan').optional().isIn(['basic', 'standard', 'premium']),
  body('status').optional().isIn(['active', 'past_due', 'canceled', 'trialing']),
  body('currentPeriodEnd').optional().isISO8601(),
  body('trialEnd').optional().isISO8601()
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const subscription = await SubscriptionService.updateSubscription(
      req.params.id,
      req.user!.tenantId!,
      req.body
    )
    res.json({
      success: true,
      message: 'Subscription updated successfully',
      data: subscription
    })
  } catch (error) {
    next(error)
  }
})

// DELETE /api/subscriptions/:id
router.delete('/:id', requireOwnerOrAdmin, async (req: AuthRequest, res, next) => {
  try {
    const subscription = await SubscriptionService.cancelSubscription(
      req.params.id,
      req.user!.tenantId!
    )
    res.json({
      success: true,
      message: 'Subscription canceled successfully',
      data: subscription
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/subscriptions/:id/renew
router.post('/:id/renew', requireOwnerOrAdmin, [
  body('newPeriodEnd').isISO8601()
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const subscription = await SubscriptionService.renewSubscription(
      req.params.id,
      req.user!.tenantId!,
      new Date(req.body.newPeriodEnd)
    )
    res.json({
      success: true,
      message: 'Subscription renewed successfully',
      data: subscription
    })
  } catch (error) {
    next(error)
  }
})

export default router
