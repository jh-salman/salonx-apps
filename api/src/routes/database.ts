import { Router } from 'express'
import { authenticate, requireTenant, requireOwnerOrAdmin, AuthRequest } from '../middleware/auth'
import { requireActiveSubscription } from '../middleware/subscription'
import { DatabasePropagationService } from '../services/databasePropagationService'

const router = Router()

// Apply authentication to all database routes
router.use(authenticate)
router.use(requireTenant)
router.use(requireActiveSubscription)

// GET /api/database/health
router.get('/health', async (req, res, next) => {
  try {
    const health = await DatabasePropagationService.checkDatabaseHealth()
    res.json({
      success: true,
      data: health
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/database/sync
router.post('/sync', requireOwnerOrAdmin, async (req: AuthRequest, res, next) => {
  try {
    await DatabasePropagationService.syncDatabases(req.user!.tenantId!)
    res.json({
      success: true,
      message: 'Database sync completed successfully'
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/database/propagate
router.post('/propagate', requireOwnerOrAdmin, async (req: AuthRequest, res, next) => {
  try {
    const { entityType, entityId, action, data } = req.body

    if (!entityType || !entityId || !action || !data) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: entityType, entityId, action, data'
      })
    }

    const event = {
      tenantId: req.user!.tenantId!,
      entityType,
      entityId,
      action,
      data,
      timestamp: new Date(),
      userId: req.user!.id
    }

    await DatabasePropagationService.propagateChange(event)
    
    res.json({
      success: true,
      message: 'Data propagation completed successfully'
    })
  } catch (error) {
    next(error)
  }
})

export default router
