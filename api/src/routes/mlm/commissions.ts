import express, { Request, Response, NextFunction } from 'express'
import { body, query, param } from 'express-validator'
import { auth, AuthRequest } from '../../middleware/auth'
import { validateRequest } from '../../middleware/validateRequest'
import { CommissionService } from '../../services/mlm/commissionService'
import { CustomError } from '../../middleware/errorHandler'

const router = express.Router()

/**
 * GET /api/mlm/commissions/earnings
 * Get user's commission earnings
 */
router.get('/earnings',
  auth,
  [
    query('period').optional().isIn(['week', 'month', 'year']).withMessage('Period must be week, month, or year'),
    query('status').optional().isIn(['pending', 'approved', 'paid', 'canceled']).withMessage('Invalid status')
  ],
  validateRequest,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id
      const period = req.query.period as 'week' | 'month' | 'year' | undefined
      const status = req.query.status as any
      
      const earnings = await CommissionService.getUserCommissionEarnings(userId, period, status)
      
      res.json({
        success: true,
        data: earnings
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/mlm/commissions/settings
 * Get user's commission settings
 */
router.get('/settings', auth, async (req, res, next) => {
  try {
    const userId = req.user!.id
    const settings = await CommissionService.getUserCommissionSettings(userId)
    
    res.json({
      success: true,
      data: settings
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/mlm/commissions/templates
 * Get available commission templates
 */
router.get('/templates', auth, async (req, res, next) => {
  try {
    const templates = await CommissionService.getAvailableTemplates()
    
    res.json({
      success: true,
      data: templates
    })
  } catch (error) {
    next(error)
  }
})

/**
 * POST /api/mlm/commissions/assign-template
 * Assign commission template to user (Admin only)
 */
router.post('/assign-template',
  auth,
  [
    body('userId').optional().notEmpty().withMessage('User ID must be provided if specified'),
    body('templateId').optional().notEmpty().withMessage('Template ID must be provided if specified'),
    body('customRates').optional().isObject().withMessage('Custom rates must be an object'),
    body('customRates.level1').optional().isFloat({ min: 0, max: 100 }).withMessage('Level 1 rate must be between 0 and 100'),
    body('customRates.level2').optional().isFloat({ min: 0, max: 100 }).withMessage('Level 2 rate must be between 0 and 100'),
    body('customRates.level3').optional().isFloat({ min: 0, max: 100 }).withMessage('Level 3 rate must be between 0 and 100'),
    body('customRates.level4').optional().isFloat({ min: 0, max: 100 }).withMessage('Level 4 rate must be between 0 and 100'),
    body('customRates.level5').optional().isFloat({ min: 0, max: 100 }).withMessage('Level 5 rate must be between 0 and 100'),
    body('customRates.maxLevels').optional().isInt({ min: 1, max: 5 }).withMessage('Max levels must be between 1 and 5')
  ],
  validateRequest,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      // TODO: Add admin role check
      const { userId, templateId, customRates } = req.body
      const targetUserId = userId || req.user!.id // Allow self-assignment or admin assignment
      
      await CommissionService.assignTemplateToUser(targetUserId, templateId, customRates)
      
      res.json({
        success: true,
        message: 'Commission template assigned successfully',
        data: {
          userId: targetUserId,
          templateId,
          customRates
        }
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/mlm/commissions/analytics
 * Get commission analytics
 */
router.get('/analytics',
  auth,
  [
    query('period').optional().isIn(['week', 'month', 'year']).withMessage('Period must be week, month, or year')
  ],
  validateRequest,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id
      const period = (req.query.period as 'week' | 'month' | 'year') || 'month'
      
      const analytics = await CommissionService.getCommissionAnalytics(userId, period)
      
      res.json({
        success: true,
        data: analytics
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * POST /api/mlm/commissions/calculate
 * Calculate commission for a referral (Preview calculation)
 */
router.post('/calculate',
  auth,
  [
    body('subscriptionAmount').isFloat({ min: 0 }).withMessage('Subscription amount must be a positive number'),
    body('referredUserId').optional().notEmpty().withMessage('Referred user ID is required if specified')
  ],
  validateRequest,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { subscriptionAmount, referredUserId } = req.body
      const userId = referredUserId || req.user!.id
      
      const calculation = await CommissionService.calculateReferralCommissions(
        userId,
        subscriptionAmount
      )
      
      res.json({
        success: true,
        message: 'Commission calculation completed',
        data: calculation
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * POST /api/mlm/commissions/process (Admin only)
 * Process commission for a subscription
 */
router.post('/process',
  auth,
  [
    body('referredUserId').notEmpty().withMessage('Referred user ID is required'),
    body('subscriptionAmount').isFloat({ min: 0 }).withMessage('Subscription amount must be a positive number'),
    body('subscriptionId').optional().notEmpty().withMessage('Subscription ID is required if specified')
  ],
  validateRequest,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      // TODO: Add admin role check
      const { referredUserId, subscriptionAmount, subscriptionId } = req.body
      
      await CommissionService.processReferralCommissions(
        referredUserId,
        subscriptionAmount,
        subscriptionId
      )
      
      res.json({
        success: true,
        message: 'Commission processed successfully',
        data: {
          referredUserId,
          subscriptionAmount,
          subscriptionId
        }
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * PUT /api/mlm/commissions/:commissionId/approve (Admin only)
 * Approve commission for payment
 */
router.put('/:commissionId/approve',
  auth,
  [
    param('commissionId').notEmpty().withMessage('Commission ID is required')
  ],
  validateRequest,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      // TODO: Add admin role check
      const { commissionId } = req.params
      
      await CommissionService.approveCommission(commissionId)
      
      res.json({
        success: true,
        message: 'Commission approved successfully',
        data: {
          commissionId,
          status: 'approved'
        }
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * PUT /api/mlm/commissions/:commissionId/mark-paid (Admin only)
 * Mark commission as paid
 */
router.put('/:commissionId/mark-paid',
  auth,
  [
    param('commissionId').notEmpty().withMessage('Commission ID is required'),
    body('paymentReference').notEmpty().withMessage('Payment reference is required')
  ],
  validateRequest,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      // TODO: Add admin role check
      const { commissionId } = req.params
      const { paymentReference } = req.body
      
      await CommissionService.markCommissionPaid(commissionId, paymentReference)
      
      res.json({
        success: true,
        message: 'Commission marked as paid successfully',
        data: {
          commissionId,
          paymentReference,
          status: 'paid'
        }
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * POST /api/mlm/commissions/templates (Admin only)
 * Create new commission template
 */
router.post('/templates',
  auth,
  [
    body('name').notEmpty().withMessage('Template name is required'),
    body('description').optional(),
    body('level1Percent').isFloat({ min: 0, max: 100 }).withMessage('Level 1 percent must be between 0 and 100'),
    body('level2Percent').isFloat({ min: 0, max: 100 }).withMessage('Level 2 percent must be between 0 and 100'),
    body('level3Percent').isFloat({ min: 0, max: 100 }).withMessage('Level 3 percent must be between 0 and 100'),
    body('level4Percent').isFloat({ min: 0, max: 100 }).withMessage('Level 4 percent must be between 0 and 100'),
    body('level5Percent').isFloat({ min: 0, max: 100 }).withMessage('Level 5 percent must be between 0 and 100'),
    body('maxLevels').isInt({ min: 1, max: 5 }).withMessage('Max levels must be between 1 and 5')
  ],
  validateRequest,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      // TODO: Add admin role check
      const templateData = req.body
      
      const template = await CommissionService.createCommissionTemplate(templateData)
      
      res.status(201).json({
        success: true,
        message: 'Commission template created successfully',
        data: template
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/mlm/commissions/leaderboard
 * Get commission leaderboard (top earners)
 */
router.get('/leaderboard',
  auth,
  [
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
    query('period').optional().isIn(['week', 'month', 'year', 'all']).withMessage('Invalid period'),
    query('status').optional().isIn(['pending', 'approved', 'paid', 'all']).withMessage('Invalid status filter')
  ],
  validateRequest,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10
      const period = (req.query.period as string) || 'month'
      const status = (req.query.status as string) || 'paid'
      
      // Calculate date range for period
      let startDate: Date | undefined
      if (period !== 'all') {
        const now = new Date()
        switch (period) {
          case 'week':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
            break
          case 'month':
            startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
            break
          case 'year':
            startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)
            break
        }
      }
      
      // This would need a custom query - simplified version
      const leaderboard = [
        // TODO: Implement actual leaderboard query
        {
          rank: 1,
          user: { firstName: 'Top', lastName: 'Earner' },
          totalCommissions: 2500.00,
          commissionCount: 15,
          averageCommission: 166.67
        }
      ]
      
      res.json({
        success: true,
        data: {
          period,
          status,
          leaderboard,
          userRank: null // TODO: Calculate user's rank
        }
      })
    } catch (error) {
      next(error)
    }
  }
)

export default router
