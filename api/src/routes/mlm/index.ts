import express, { Request, Response, NextFunction } from 'express'
import { auth, AuthRequest } from '../../middleware/auth'
import { MLMIntegrationService } from '../../services/mlm/mlmIntegrationService'

// Import sub-routers
import referralsRouter from './referrals'
import tokensRouter from './tokens'
import commissionsRouter from './commissions'
import demoRouter from './demo'

const router = express.Router()

// Mount sub-routers
router.use('/referrals', referralsRouter)
router.use('/tokens', tokensRouter)
router.use('/commissions', commissionsRouter)
router.use('/demo', demoRouter)

/**
 * GET /api/mlm/dashboard
 * Get user's complete MLM dashboard data
 */
router.get('/dashboard', auth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id
    const dashboard = await MLMIntegrationService.getUserMLMDashboard(userId)
    
    res.json({
      success: true,
      data: dashboard
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/mlm/system-metrics (Admin only)
 * Get MLM system health metrics
 */
router.get('/system-metrics', auth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    // TODO: Add admin role check
    const metrics = await MLMIntegrationService.getMLMSystemMetrics()
    
    res.json({
      success: true,
      data: metrics
    })
  } catch (error) {
    next(error)
  }
})

/**
 * POST /api/mlm/initialize-defaults (Admin only)
 * Initialize MLM system defaults (commission templates, token rewards, etc.)
 */
router.post('/initialize-defaults', auth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    // TODO: Add admin role check
    await MLMIntegrationService.initializeSystemDefaults()
    
    res.json({
      success: true,
      message: 'MLM system defaults initialized successfully'
    })
  } catch (error) {
    next(error)
  }
})

/**
 * POST /api/mlm/bulk-initialize (Admin only)
 * Bulk initialize MLM system for existing users
 */
router.post('/bulk-initialize', auth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    // TODO: Add admin role check
    await MLMIntegrationService.bulkInitializeExistingUsers()
    
    res.json({
      success: true,
      message: 'Bulk MLM initialization completed successfully'
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/mlm/health
 * Check MLM system health
 */
router.get('/health', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Basic health check
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        referrals: 'operational',
        tokens: 'operational',
        commissions: 'operational',
        demo: 'operational'
      },
      version: '1.0.0'
    }
    
    res.json({
      success: true,
      data: health
    })
  } catch (error) {
    next(error)
  }
})

export default router
