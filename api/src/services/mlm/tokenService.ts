import { PrismaClient, TokenTransactionType, TokenTransactionSource, RewardType } from '@prisma/client'

const prisma = new PrismaClient()

export class TokenService {
  /**
   * Initialize token wallet for new user
   */
  static async initializeWallet(userId: string, welcomeBonus: number = 100): Promise<void> {
    try {
      // Check if wallet already exists
      const existingWallet = await prisma.tokenWallet.findUnique({
        where: { userId }
      })

      if (existingWallet) {
        return // Wallet already exists
      }

      // Create wallet
      const wallet = await prisma.tokenWallet.create({
        data: {
          userId,
          balance: welcomeBonus,
          lifetimeEarned: welcomeBonus,
          lifetimeSpent: 0
        }
      })

      // Record welcome bonus transaction
      if (welcomeBonus > 0) {
        await this.recordTransaction(
          userId,
          wallet.id,
          'earn',
          welcomeBonus,
          'bonus_campaign',
          'Welcome bonus for joining SalonX',
          null,
          { source: 'welcome_bonus', automated: true }
        )
      }

      console.log(`Token wallet initialized for user ${userId} with ${welcomeBonus} tokens`)
    } catch (error) {
      console.error('Error initializing token wallet:', error)
      throw new Error('Failed to initialize token wallet')
    }
  }

  /**
   * Get user's token wallet balance and stats
   */
  static async getWalletBalance(userId: string) {
    try {
      const wallet = await prisma.tokenWallet.findUnique({
        where: { userId },
        include: {
          transactions: {
            orderBy: { createdAt: 'desc' },
            take: 10 // Recent 10 transactions
          }
        }
      })

      if (!wallet) {
        // Initialize wallet if it doesn't exist
        await this.initializeWallet(userId)
        return this.getWalletBalance(userId)
      }

      return {
        balance: wallet.balance,
        lifetimeEarned: wallet.lifetimeEarned,
        lifetimeSpent: wallet.lifetimeSpent,
        recentTransactions: wallet.transactions.map(tx => ({
          id: tx.id,
          type: tx.type,
          amount: tx.amount,
          source: tx.source,
          description: tx.description,
          createdAt: tx.createdAt,
          metadata: tx.metadata
        }))
      }
    } catch (error) {
      console.error('Error getting wallet balance:', error)
      throw new Error('Failed to get wallet balance')
    }
  }

  /**
   * Award tokens to user
   */
  static async awardTokens(
    userId: string,
    amount: number,
    source: TokenTransactionSource,
    description: string,
    referenceId?: string,
    metadata?: any
  ): Promise<void> {
    try {
      // Get or create wallet
      let wallet = await prisma.tokenWallet.findUnique({
        where: { userId }
      })

      if (!wallet) {
        await this.initializeWallet(userId, 0)
        wallet = await prisma.tokenWallet.findUnique({
          where: { userId }
        })
      }

      if (!wallet) {
        throw new Error('Failed to create wallet')
      }

      // Update wallet balance
      const updatedWallet = await prisma.tokenWallet.update({
        where: { userId },
        data: {
          balance: { increment: amount },
          lifetimeEarned: { increment: amount }
        }
      })

      // Record transaction
      await this.recordTransaction(
        userId,
        wallet.id,
        'earn',
        amount,
        source,
        description,
        referenceId,
        metadata
      )

      console.log(`Awarded ${amount} tokens to user ${userId}. New balance: ${updatedWallet.balance}`)
    } catch (error) {
      console.error('Error awarding tokens:', error)
      throw new Error('Failed to award tokens')
    }
  }

  /**
   * Spend tokens from user's wallet
   */
  static async spendTokens(
    userId: string,
    amount: number,
    description: string,
    referenceId?: string,
    metadata?: any
  ): Promise<{ success: boolean; newBalance?: number; error?: string }> {
    try {
      const wallet = await prisma.tokenWallet.findUnique({
        where: { userId }
      })

      if (!wallet) {
        return { success: false, error: 'Wallet not found' }
      }

      if (wallet.balance < amount) {
        return { success: false, error: 'Insufficient token balance' }
      }

      // Update wallet balance
      const updatedWallet = await prisma.tokenWallet.update({
        where: { userId },
        data: {
          balance: { decrement: amount },
          lifetimeSpent: { increment: amount }
        }
      })

      // Record transaction
      await this.recordTransaction(
        userId,
        wallet.id,
        'spend',
        -amount, // Negative amount for spending
        'redemption_reversal',
        description,
        referenceId,
        metadata
      )

      console.log(`User ${userId} spent ${amount} tokens. New balance: ${updatedWallet.balance}`)

      return { success: true, newBalance: updatedWallet.balance }
    } catch (error) {
      console.error('Error spending tokens:', error)
      return { success: false, error: 'Failed to spend tokens' }
    }
  }

  /**
   * Record token transaction
   */
  private static async recordTransaction(
    userId: string,
    walletId: string,
    type: TokenTransactionType,
    amount: number,
    source: TokenTransactionSource,
    description: string,
    referenceId?: string | null,
    metadata?: any
  ): Promise<void> {
    try {
      await prisma.tokenTransaction.create({
        data: {
          userId,
          walletId,
          type,
          amount,
          source,
          description,
          referenceId,
          metadata
        }
      })
    } catch (error) {
      console.error('Error recording token transaction:', error)
      // Don't throw error as the main operation might have succeeded
    }
  }

  /**
   * Get token transaction history
   */
  static async getTransactionHistory(
    userId: string,
    page: number = 1,
    limit: number = 20,
    type?: TokenTransactionType
  ) {
    try {
      const offset = (page - 1) * limit

      const where: any = { userId }
      if (type) {
        where.type = type
      }

      const [transactions, total] = await Promise.all([
        prisma.tokenTransaction.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: offset,
          take: limit
        }),
        prisma.tokenTransaction.count({ where })
      ])

      return {
        transactions,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      }
    } catch (error) {
      console.error('Error getting transaction history:', error)
      throw new Error('Failed to get transaction history')
    }
  }

  /**
   * Get available token rewards
   */
  static async getAvailableRewards(userId?: string) {
    try {
      const now = new Date()

      const rewards = await prisma.tokenReward.findMany({
        where: {
          isActive: true,
          OR: [
            { validFrom: null },
            { validFrom: { lte: now } }
          ],
          AND: [
            {
              OR: [
                { validUntil: null },
                { validUntil: { gte: now } }
              ]
            },
            {
              OR: [
                { maxRedemptions: null },
                { currentRedemptions: { lt: prisma.tokenReward.fields.maxRedemptions } }
              ]
            }
          ]
        },
        orderBy: [
          { tokenCost: 'asc' },
          { name: 'asc' }
        ]
      })

      // If userId provided, check user's balance
      let userBalance = null
      if (userId) {
        const wallet = await prisma.tokenWallet.findUnique({
          where: { userId },
          select: { balance: true }
        })
        userBalance = wallet?.balance || 0
      }

      return rewards.map(reward => ({
        ...reward,
        canAfford: userBalance !== null ? userBalance >= reward.tokenCost : null,
        available: reward.maxRedemptions === null || reward.currentRedemptions < reward.maxRedemptions
      }))
    } catch (error) {
      console.error('Error getting available rewards:', error)
      throw new Error('Failed to get available rewards')
    }
  }

  /**
   * Redeem token reward
   */
  static async redeemReward(
    userId: string,
    rewardId: string
  ): Promise<{ success: boolean; reward?: any; error?: string }> {
    try {
      // Get reward details
      const reward = await prisma.tokenReward.findUnique({
        where: { id: rewardId }
      })

      if (!reward || !reward.isActive) {
        return { success: false, error: 'Reward not found or inactive' }
      }

      // Check if reward is still available
      const now = new Date()
      if (reward.validFrom && reward.validFrom > now) {
        return { success: false, error: 'Reward not yet available' }
      }
      if (reward.validUntil && reward.validUntil < now) {
        return { success: false, error: 'Reward has expired' }
      }
      if (reward.maxRedemptions && reward.currentRedemptions >= reward.maxRedemptions) {
        return { success: false, error: 'Reward redemption limit reached' }
      }

      // Check user's token balance
      const wallet = await prisma.tokenWallet.findUnique({
        where: { userId }
      })

      if (!wallet || wallet.balance < reward.tokenCost) {
        return { success: false, error: 'Insufficient token balance' }
      }

      // Perform redemption in transaction
      const result = await prisma.$transaction(async (tx) => {
        // Spend tokens
        await tx.tokenWallet.update({
          where: { userId },
          data: {
            balance: { decrement: reward.tokenCost },
            lifetimeSpent: { increment: reward.tokenCost }
          }
        })

        // Record transaction
        await tx.tokenTransaction.create({
          data: {
            userId,
            walletId: wallet.id,
            type: 'spend',
            amount: -reward.tokenCost,
            source: 'redemption_reversal',
            description: `Redeemed: ${reward.name}`,
            referenceId: rewardId,
            metadata: {
              rewardType: reward.rewardType,
              rewardData: reward.rewardData
            }
          }
        })

        // Update reward redemption count
        await tx.tokenReward.update({
          where: { id: rewardId },
          data: {
            currentRedemptions: { increment: 1 }
          }
        })

        return reward
      })

      // Process the reward based on its type
      await this.processRewardRedemption(userId, result)

      console.log(`User ${userId} redeemed reward: ${result.name} for ${result.tokenCost} tokens`)

      return { success: true, reward: result }
    } catch (error) {
      console.error('Error redeeming reward:', error)
      return { success: false, error: 'Failed to redeem reward' }
    }
  }

  /**
   * Process reward redemption based on reward type
   */
  private static async processRewardRedemption(userId: string, reward: any): Promise<void> {
    try {
      switch (reward.rewardType) {
        case 'subscription_waiver':
          await this.processSubscriptionWaiver(userId, reward)
          break
        case 'service_discount':
          await this.processServiceDiscount(userId, reward)
          break
        case 'feature_unlock':
          await this.processFeatureUnlock(userId, reward)
          break
        case 'partner_product':
          await this.processPartnerProduct(userId, reward)
          break
        case 'cash_equivalent':
          await this.processCashEquivalent(userId, reward)
          break
        default:
          console.log(`Unknown reward type: ${reward.rewardType}`)
      }
    } catch (error) {
      console.error('Error processing reward redemption:', error)
      // Don't throw as the token transaction was already completed
    }
  }

  /**
   * Process subscription waiver reward
   */
  private static async processSubscriptionWaiver(userId: string, reward: any): Promise<void> {
    // TODO: Implement subscription waiver logic
    // This would integrate with the subscription system to extend the user's subscription
    console.log(`Processing subscription waiver for user ${userId}:`, reward.rewardData)
  }

  /**
   * Process service discount reward
   */
  private static async processServiceDiscount(userId: string, reward: any): Promise<void> {
    // TODO: Implement service discount logic
    // This would create a discount code or credit for the user
    console.log(`Processing service discount for user ${userId}:`, reward.rewardData)
  }

  /**
   * Process feature unlock reward
   */
  private static async processFeatureUnlock(userId: string, reward: any): Promise<void> {
    // TODO: Implement feature unlock logic
    // This would enable premium features for the user
    console.log(`Processing feature unlock for user ${userId}:`, reward.rewardData)
  }

  /**
   * Process partner product reward
   */
  private static async processPartnerProduct(userId: string, reward: any): Promise<void> {
    // TODO: Implement partner product logic
    // This would generate a coupon code or initiate product delivery
    console.log(`Processing partner product for user ${userId}:`, reward.rewardData)
  }

  /**
   * Process cash equivalent reward
   */
  private static async processCashEquivalent(userId: string, reward: any): Promise<void> {
    // TODO: Implement cash equivalent logic
    // This would initiate a payout or credit to the user's account
    console.log(`Processing cash equivalent for user ${userId}:`, reward.rewardData)
  }

  /**
   * Get token earning opportunities for user
   */
  static async getEarningOpportunities(userId: string) {
    try {
      // Get user's current referral stats
      const referralStats = await prisma.referral.groupBy({
        by: ['level'],
        where: {
          referrerId: userId,
          status: 'active'
        },
        _count: { id: true }
      })

      // Calculate potential earnings
      const opportunities = [
        {
          type: 'direct_referral',
          title: 'Refer a Friend',
          description: 'Earn 500 tokens for each person you refer who subscribes',
          tokenReward: 500,
          action: 'Share your referral link',
          difficulty: 'Easy'
        },
        {
          type: 'milestone_5',
          title: '5 Active Referrals',
          description: 'Earn 1000 bonus tokens when you have 5 active referrals',
          tokenReward: 1000,
          action: 'Refer more friends',
          difficulty: 'Medium',
          progress: Math.min(referralStats.find(s => s.level === 1)?._count.id || 0, 5),
          target: 5
        },
        {
          type: 'milestone_10',
          title: '10 Active Referrals',
          description: 'Earn 2500 bonus tokens when you have 10 active referrals',
          tokenReward: 2500,
          action: 'Build your network',
          difficulty: 'Hard',
          progress: Math.min(referralStats.find(s => s.level === 1)?._count.id || 0, 10),
          target: 10
        },
        {
          type: 'network_builder',
          title: 'Network Builder',
          description: 'Earn tokens when your referrals refer others',
          tokenReward: 250,
          action: 'Help your referrals grow their network',
          difficulty: 'Medium'
        }
      ]

      return opportunities
    } catch (error) {
      console.error('Error getting earning opportunities:', error)
      throw new Error('Failed to get earning opportunities')
    }
  }

  /**
   * Get token analytics for user
   */
  static async getTokenAnalytics(userId: string, period: 'week' | 'month' | 'year' = 'month') {
    try {
      const now = new Date()
      let startDate: Date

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

      const [wallet, transactions, earningSources] = await Promise.all([
        // Current wallet state
        prisma.tokenWallet.findUnique({
          where: { userId }
        }),

        // Transactions in period
        prisma.tokenTransaction.findMany({
          where: {
            userId,
            createdAt: { gte: startDate }
          },
          orderBy: { createdAt: 'asc' }
        }),

        // Earning sources breakdown
        prisma.tokenTransaction.groupBy({
          by: ['source'],
          where: {
            userId,
            type: 'earn',
            createdAt: { gte: startDate }
          },
          _sum: { amount: true },
          _count: { id: true }
        })
      ])

      const analytics = {
        period,
        currentBalance: wallet?.balance || 0,
        lifetimeEarned: wallet?.lifetimeEarned || 0,
        lifetimeSpent: wallet?.lifetimeSpent || 0,
        periodStats: {
          totalEarned: transactions
            .filter(t => t.type === 'earn')
            .reduce((sum, t) => sum + t.amount, 0),
          totalSpent: transactions
            .filter(t => t.type === 'spend')
            .reduce((sum, t) => sum + Math.abs(t.amount), 0),
          transactionCount: transactions.length
        },
        earningSources: earningSources.map(source => ({
          source: source.source,
          totalTokens: source._sum.amount || 0,
          transactionCount: source._count.id
        })),
        timeline: this.generateTokenTimeline(transactions, startDate, period)
      }

      return analytics
    } catch (error) {
      console.error('Error getting token analytics:', error)
      throw new Error('Failed to get token analytics')
    }
  }

  /**
   * Generate timeline data for token analytics
   */
  private static generateTokenTimeline(transactions: any[], startDate: Date, period: string) {
    const timeline = []
    const now = new Date()
    
    // Create time buckets based on period
    const buckets = period === 'week' ? 7 : period === 'month' ? 30 : 12
    const bucketSize = period === 'year' ? 'month' : 'day'

    for (let i = 0; i < buckets; i++) {
      let bucketStart: Date
      let bucketEnd: Date
      let label: string

      if (period === 'year') {
        bucketStart = new Date(now.getFullYear(), now.getMonth() - (buckets - 1 - i), 1)
        bucketEnd = new Date(now.getFullYear(), now.getMonth() - (buckets - 1 - i) + 1, 0)
        label = bucketStart.toLocaleDateString('en-US', { month: 'short' })
      } else {
        const daysBack = buckets - 1 - i
        bucketStart = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000)
        bucketStart.setHours(0, 0, 0, 0)
        bucketEnd = new Date(bucketStart.getTime() + 24 * 60 * 60 * 1000 - 1)
        label = bucketStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      }

      const bucketTransactions = transactions.filter(t => 
        t.createdAt >= bucketStart && t.createdAt <= bucketEnd
      )

      const earned = bucketTransactions
        .filter(t => t.type === 'earn')
        .reduce((sum, t) => sum + t.amount, 0)
      
      const spent = bucketTransactions
        .filter(t => t.type === 'spend')
        .reduce((sum, t) => sum + Math.abs(t.amount), 0)

      timeline.push({
        label,
        date: bucketStart.toISOString().split('T')[0],
        earned,
        spent,
        net: earned - spent
      })
    }

    return timeline
  }
}
