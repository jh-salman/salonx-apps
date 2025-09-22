import express, { Request, Response, NextFunction } from 'express'
import { body, query, param } from 'express-validator'
import { auth, AuthRequest } from '../../middleware/auth'
import { validateRequest } from '../../middleware/validateRequest'
import { TokenService } from '../../services/mlm/tokenService'
import { CustomError } from '../../middleware/errorHandler'

const router = express.Router()

/**
 * GET /api/mlm/tokens/wallet
 * Get user's token wallet balance and stats
 */
router.get('/wallet', auth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id
    const wallet = await TokenService.getWalletBalance(userId)
    
    res.json({
      success: true,
      data: wallet
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/mlm/tokens/transactions
 * Get user's token transaction history
 */
router.get('/transactions',
  auth,
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('type').optional().isIn(['earn', 'spend', 'bonus', 'refund', 'commission']).withMessage('Invalid transaction type')
  ],
  validateRequest,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id
      const page = parseInt(req.query.page as string) || 1
      const limit = parseInt(req.query.limit as string) || 20
      const type = req.query.type as any
      
      const history = await TokenService.getTransactionHistory(userId, page, limit, type)
      
      res.json({
        success: true,
        data: history
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/mlm/tokens/rewards
 * Get available token rewards
 */
router.get('/rewards', auth, async (req, res, next) => {
  try {
    const userId = req.user!.id
    const rewards = await TokenService.getAvailableRewards(userId)
    
    res.json({
      success: true,
      data: rewards
    })
  } catch (error) {
    next(error)
  }
})

/**
 * POST /api/mlm/tokens/redeem
 * Redeem token reward
 */
router.post('/redeem',
  auth,
  [
    body('rewardId').notEmpty().withMessage('Reward ID is required')
  ],
  validateRequest,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id
      const { rewardId } = req.body
      
      const result = await TokenService.redeemReward(userId, rewardId)
      
      if (!result.success) {
        throw new CustomError(result.error || 'Failed to redeem reward', 400)
      }
      
      res.json({
        success: true,
        message: 'Reward redeemed successfully',
        data: {
          reward: result.reward,
          message: `You've successfully redeemed: ${result.reward.name}`
        }
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/mlm/tokens/opportunities
 * Get token earning opportunities
 */
router.get('/opportunities', auth, async (req, res, next) => {
  try {
    const userId = req.user!.id
    const opportunities = await TokenService.getEarningOpportunities(userId)
    
    res.json({
      success: true,
      data: opportunities
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/mlm/tokens/analytics
 * Get token analytics for user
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
      
      const analytics = await TokenService.getTokenAnalytics(userId, period)
      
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
 * POST /api/mlm/tokens/award (Admin only)
 * Award tokens to a user
 */
router.post('/award',
  auth,
  [
    body('userId').notEmpty().withMessage('User ID is required'),
    body('amount').isInt({ min: 1 }).withMessage('Amount must be a positive integer'),
    body('source').notEmpty().withMessage('Source is required'),
    body('description').notEmpty().withMessage('Description is required'),
    body('referenceId').optional(),
    body('metadata').optional().isObject()
  ],
  validateRequest,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      // TODO: Add admin role check
      const { userId, amount, source, description, referenceId, metadata } = req.body
      
      await TokenService.awardTokens(
        userId,
        amount,
        source,
        description,
        referenceId,
        metadata
      )
      
      res.json({
        success: true,
        message: `Awarded ${amount} tokens to user`,
        data: {
          userId,
          amount,
          description
        }
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/mlm/tokens/leaderboard
 * Get token leaderboard (highest earners)
 */
router.get('/leaderboard',
  auth,
  [
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
    query('period').optional().isIn(['week', 'month', 'year', 'all']).withMessage('Invalid period'),
    query('type').optional().isIn(['earned', 'balance', 'spent']).withMessage('Type must be earned, balance, or spent')
  ],
  validateRequest,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10
      const period = (req.query.period as string) || 'month'
      const type = (req.query.type as string) || 'earned'
      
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
          tokens: 15000,
          change: '+500'
        }
      ]
      
      res.json({
        success: true,
        data: {
          period,
          type,
          leaderboard,
          userRank: null // TODO: Calculate user's rank
        }
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/mlm/tokens/exchange-rate
 * Get current token to USD exchange rate
 */
router.get('/exchange-rate', async (req, res, next) => {
  try {
    // Static exchange rate for now
    const exchangeRate = {
      tokensPerDollar: 100,
      dollarsPerToken: 0.01,
      lastUpdated: new Date().toISOString(),
      note: 'Exchange rate is currently fixed at 100 tokens = $1 USD'
    }
    
    res.json({
      success: true,
      data: exchangeRate
    })
  } catch (error) {
    next(error)
  }
})

export default router
