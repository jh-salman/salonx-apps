import express, { Request, Response, NextFunction } from 'express'
import { body, query, param } from 'express-validator'
import { auth, AuthRequest } from '../../middleware/auth'
import { validateRequest } from '../../middleware/validateRequest'
import { ReferralService } from '../../services/mlm/referralService'
import { CustomError } from '../../middleware/errorHandler'

const router = express.Router()

/**
 * GET /api/mlm/referrals/my-code
 * Get user's referral code
 */
router.get('/my-code', auth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id
    const referralCode = await ReferralService.generateReferralCode(userId)
    
    res.json({
      success: true,
      data: {
        referralCode,
        shareUrl: `${process.env.FRONTEND_URL}/register?ref=${referralCode}`,
        demoUrl: `${process.env.FRONTEND_URL}/demo?ref=${referralCode}`
      }
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/mlm/referrals/stats
 * Get user's referral statistics
 */
router.get('/stats', auth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id
    const stats = await ReferralService.getUserReferralStats(userId)
    
    res.json({
      success: true,
      data: stats
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/mlm/referrals/tree
 * Get user's referral tree
 */
router.get('/tree', 
  auth,
  [
    query('depth').optional().isInt({ min: 1, max: 5 }).withMessage('Depth must be between 1 and 5')
  ],
  validateRequest,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id
      const depth = parseInt(req.query.depth as string) || 3
      
      const tree = await ReferralService.getReferralTree(userId, depth)
      
      res.json({
        success: true,
        data: {
          tree,
          maxDepth: depth
        }
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/mlm/referrals/analytics
 * Get referral performance analytics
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
      
      const analytics = await ReferralService.getReferralAnalytics(userId, period)
      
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
 * POST /api/mlm/referrals/track-click
 * Track referral link click (public endpoint)
 */
router.post('/track-click',
  [
    body('referralCode').notEmpty().withMessage('Referral code is required'),
    body('metadata').optional().isObject().withMessage('Metadata must be an object')
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { referralCode, metadata } = req.body
      
      // Validate referral code exists
      const validation = await ReferralService.validateReferralCode(referralCode)
      if (!validation.valid) {
        throw new CustomError('Invalid referral code', 400)
      }
      
      await ReferralService.trackReferralClick(referralCode, {
        ...metadata,
        timestamp: new Date().toISOString(),
        userAgent: req.get('User-Agent'),
        ip: req.ip
      })
      
      res.json({
        success: true,
        message: 'Click tracked successfully',
        data: {
          referrer: validation.referrer
        }
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/mlm/referrals/validate/:code
 * Validate referral code (public endpoint)
 */
router.get('/validate/:code',
  [
    param('code').notEmpty().withMessage('Referral code is required')
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { code } = req.params
      const validation = await ReferralService.validateReferralCode(code)
      
      if (!validation.valid) {
        return res.json({
          success: true,
          data: {
            valid: false,
            message: 'Invalid or inactive referral code'
          }
        })
      }
      
      res.json({
        success: true,
        data: {
          valid: true,
          referrer: validation.referrer,
          message: `You've been invited by ${validation.referrer?.firstName} ${validation.referrer?.lastName}`
        }
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/mlm/referrals/leaderboard
 * Get referral leaderboard (top referrers)
 */
router.get('/leaderboard',
  auth,
  [
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
    query('period').optional().isIn(['week', 'month', 'year', 'all']).withMessage('Invalid period')
  ],
  validateRequest,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10
      const period = (req.query.period as string) || 'month'
      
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
          user: { firstName: 'Top', lastName: 'Referrer' },
          referralCount: 25,
          activeReferrals: 20,
          conversionRate: '80.00'
        }
      ]
      
      res.json({
        success: true,
        data: {
          period,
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
