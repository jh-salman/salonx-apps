import { PrismaClient } from '@prisma/client'
import { ReferralService } from './referralService'
import { TokenService } from './tokenService'
import { CommissionService } from './commissionService'

const prisma = new PrismaClient()

export class MLMIntegrationService {
  /**
   * Initialize MLM system for new user
   * This is called during user registration
   */
  static async initializeUserMLMSystem(
    userId: string,
    referralCode?: string,
    userType: 'individual' | 'brand_owner' | 'staff_member' | 'hybrid' = 'individual'
  ): Promise<void> {
    try {
      console.log(`Initializing MLM system for user ${userId}`)

      // 1. Update user with MLM fields
      await prisma.user.update({
        where: { id: userId },
        data: {
          userType,
          isMLMActive: true,
          mlmJoinedAt: new Date()
        }
      })

      // 2. Generate referral code for the user
      const userReferralCode = await ReferralService.generateReferralCode(userId)
      console.log(`Generated referral code: ${userReferralCode}`)

      // 3. Initialize token wallet with welcome bonus
      const welcomeBonus = this.getWelcomeBonusAmount(userType)
      await TokenService.initializeWallet(userId, welcomeBonus)
      console.log(`Initialized token wallet with ${welcomeBonus} tokens`)

      // 4. Assign default commission template
      await CommissionService.assignTemplateToUser(userId)
      console.log(`Assigned default commission template`)

      // 5. Process referral if user was referred
      if (referralCode) {
        const referralResult = await ReferralService.createReferralRelationship(referralCode, userId)
        if (referralResult.success) {
          console.log(`Created referral relationship with referrer: ${referralResult.referrerId}`)
          
          // Track referral click for analytics
          await ReferralService.trackReferralClick(referralCode, {
            newUserId: userId,
            userType,
            timestamp: new Date().toISOString()
          })
        }
      }

      console.log(`MLM system initialization completed for user ${userId}`)
    } catch (error) {
      console.error('Error initializing MLM system for user:', error)
      // Don't throw error to prevent registration failure
      // MLM system can be initialized later if needed
    }
  }

  /**
   * Handle user subscription activation
   * This triggers commission calculations and referral activation
   */
  static async handleSubscriptionActivation(
    userId: string,
    subscriptionAmount: number,
    subscriptionId: string,
    planType: string
  ): Promise<void> {
    try {
      console.log(`Processing subscription activation for user ${userId}`)

      // 1. Activate user's referrals (they are now a paying customer)
      await ReferralService.activateReferrals(userId)
      console.log(`Activated referrals for user ${userId}`)

      // 2. Process commission payments to referrers
      await CommissionService.processReferralCommissions(
        userId,
        subscriptionAmount,
        subscriptionId
      )
      console.log(`Processed referral commissions for user ${userId}`)

      // 3. Award subscription bonus tokens to the user
      const subscriptionBonus = this.getSubscriptionBonusTokens(planType)
      if (subscriptionBonus > 0) {
        await TokenService.awardTokens(
          userId,
          subscriptionBonus,
          'bonus_campaign',
          `Subscription activation bonus (${planType})`,
          subscriptionId,
          {
            planType,
            subscriptionAmount,
            source: 'subscription_activation'
          }
        )
        console.log(`Awarded ${subscriptionBonus} subscription bonus tokens`)
      }

      console.log(`Subscription activation processing completed for user ${userId}`)
    } catch (error) {
      console.error('Error processing subscription activation:', error)
      // Don't throw error to prevent subscription failure
      // Commission processing can be retried later
    }
  }

  /**
   * Handle subscription renewal
   * This processes recurring commissions
   */
  static async handleSubscriptionRenewal(
    userId: string,
    subscriptionAmount: number,
    subscriptionId: string,
    renewalCount: number
  ): Promise<void> {
    try {
      console.log(`Processing subscription renewal for user ${userId} (renewal #${renewalCount})`)

      // Process recurring commissions for referrers
      await CommissionService.processReferralCommissions(
        userId,
        subscriptionAmount,
        subscriptionId
      )

      // Award loyalty bonus tokens for renewals
      const loyaltyBonus = this.getLoyaltyBonusTokens(renewalCount)
      if (loyaltyBonus > 0) {
        await TokenService.awardTokens(
          userId,
          loyaltyBonus,
          'bonus_campaign',
          `Loyalty bonus for renewal #${renewalCount}`,
          subscriptionId,
          {
            renewalCount,
            subscriptionAmount,
            source: 'subscription_renewal'
          }
        )
        console.log(`Awarded ${loyaltyBonus} loyalty bonus tokens`)
      }

      console.log(`Subscription renewal processing completed for user ${userId}`)
    } catch (error) {
      console.error('Error processing subscription renewal:', error)
      // Don't throw error to prevent renewal failure
    }
  }

  /**
   * Handle subscription cancellation
   * This deactivates referrals and processes final commissions
   */
  static async handleSubscriptionCancellation(
    userId: string,
    subscriptionId: string
  ): Promise<void> {
    try {
      console.log(`Processing subscription cancellation for user ${userId}`)

      // Deactivate user's referrals (they are no longer a paying customer)
      await prisma.referral.updateMany({
        where: {
          referredId: userId,
          status: 'active'
        },
        data: {
          status: 'inactive'
        }
      })

      // Cancel any pending commissions related to this user
      await prisma.commission.updateMany({
        where: {
          referralId: {
            in: await prisma.referral
              .findMany({
                where: { referredId: userId },
                select: { id: true }
              })
              .then(refs => refs.map(r => r.id))
          },
          status: 'pending'
        },
        data: {
          status: 'canceled'
        }
      })

      console.log(`Subscription cancellation processing completed for user ${userId}`)
    } catch (error) {
      console.error('Error processing subscription cancellation:', error)
      // Don't throw error to prevent cancellation failure
    }
  }

  /**
   * Get user's complete MLM dashboard data
   */
  static async getUserMLMDashboard(userId: string) {
    try {
      const [
        referralStats,
        tokenWallet,
        commissionEarnings,
        earningOpportunities,
        recentActivity
      ] = await Promise.all([
        ReferralService.getUserReferralStats(userId),
        TokenService.getWalletBalance(userId),
        CommissionService.getUserCommissionEarnings(userId, 'month'),
        TokenService.getEarningOpportunities(userId),
        this.getRecentMLMActivity(userId)
      ])

      return {
        referrals: referralStats,
        tokens: tokenWallet,
        commissions: commissionEarnings,
        opportunities: earningOpportunities,
        recentActivity,
        summary: {
          totalReferrals: referralStats.totalReferrals,
          activeReferrals: referralStats.activeReferrals,
          tokenBalance: tokenWallet.balance,
          monthlyCommissions: commissionEarnings.totals.total,
          pendingCommissions: commissionEarnings.totals.pending
        }
      }
    } catch (error) {
      console.error('Error getting user MLM dashboard:', error)
      throw new Error('Failed to get MLM dashboard data')
    }
  }

  /**
   * Get recent MLM activity for user
   */
  private static async getRecentMLMActivity(userId: string) {
    try {
      const [recentReferrals, recentTokens, recentCommissions] = await Promise.all([
        // Recent referrals
        prisma.referral.findMany({
          where: { referrerId: userId },
          include: {
            referred: {
              select: {
                firstName: true,
                lastName: true,
                email: true
              }
            }
          },
          orderBy: { createdAt: 'desc' },
          take: 5
        }),

        // Recent token transactions
        prisma.tokenTransaction.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: 5
        }),

        // Recent commissions
        prisma.commission.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: 5
        })
      ])

      // Combine and sort all activities
      const activities = [
        ...recentReferrals.map(r => ({
          type: 'referral',
          title: `New referral: ${r.referred.firstName} ${r.referred.lastName}`,
          description: `Level ${r.level} referral joined`,
          amount: null,
          timestamp: r.createdAt,
          status: r.status
        })),
        ...recentTokens.map(t => ({
          type: 'token',
          title: t.type === 'earn' ? 'Tokens earned' : 'Tokens spent',
          description: t.description || `${t.source} transaction`,
          amount: t.amount,
          timestamp: t.createdAt,
          status: 'completed'
        })),
        ...recentCommissions.map(c => ({
          type: 'commission',
          title: 'Commission earned',
          description: `Level ${c.level} commission`,
          amount: Number(c.commissionAmount),
          timestamp: c.createdAt,
          status: c.status
        }))
      ]

      return activities
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, 10)
    } catch (error) {
      console.error('Error getting recent MLM activity:', error)
      return []
    }
  }

  /**
   * Get welcome bonus amount based on user type
   */
  private static getWelcomeBonusAmount(userType: string): number {
    switch (userType) {
      case 'brand_owner': return 200
      case 'individual': return 100
      case 'staff_member': return 50
      case 'hybrid': return 150
      default: return 100
    }
  }

  /**
   * Get subscription bonus tokens based on plan type
   */
  private static getSubscriptionBonusTokens(planType: string): number {
    switch (planType.toLowerCase()) {
      case 'basic': return 200
      case 'standard': return 500
      case 'premium': return 1000
      default: return 200
    }
  }

  /**
   * Get loyalty bonus tokens based on renewal count
   */
  private static getLoyaltyBonusTokens(renewalCount: number): number {
    if (renewalCount % 12 === 0) return 1000 // Annual loyalty bonus
    if (renewalCount % 6 === 0) return 500   // Semi-annual bonus
    if (renewalCount % 3 === 0) return 200   // Quarterly bonus
    return 50 // Regular monthly bonus
  }

  /**
   * Check if user can create demo session
   */
  static async canCreateDemoSession(userId: string): Promise<boolean> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { isMLMActive: true }
      })

      return user?.isMLMActive || false
    } catch (error) {
      console.error('Error checking demo session permission:', error)
      return false
    }
  }

  /**
   * Get MLM system health metrics (admin only)
   */
  static async getMLMSystemMetrics() {
    try {
      const [
        totalUsers,
        activeMLMUsers,
        totalReferrals,
        activeReferrals,
        totalCommissions,
        paidCommissions,
        totalTokens,
        redeemedTokens
      ] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { isMLMActive: true } }),
        prisma.referral.count(),
        prisma.referral.count({ where: { status: 'active' } }),
        prisma.commission.aggregate({ _sum: { commissionAmount: true } }),
        prisma.commission.aggregate({ 
          where: { status: 'paid' },
          _sum: { commissionAmount: true } 
        }),
        prisma.tokenWallet.aggregate({ _sum: { lifetimeEarned: true } }),
        prisma.tokenWallet.aggregate({ _sum: { lifetimeSpent: true } })
      ])

      return {
        users: {
          total: totalUsers,
          mlmActive: activeMLMUsers,
          mlmParticipationRate: totalUsers > 0 ? (activeMLMUsers / totalUsers * 100).toFixed(2) : '0.00'
        },
        referrals: {
          total: totalReferrals,
          active: activeReferrals,
          conversionRate: totalReferrals > 0 ? (activeReferrals / totalReferrals * 100).toFixed(2) : '0.00'
        },
        commissions: {
          total: Number(totalCommissions._sum.commissionAmount || 0),
          paid: Number(paidCommissions._sum.commissionAmount || 0),
          pending: Number(totalCommissions._sum.commissionAmount || 0) - Number(paidCommissions._sum.commissionAmount || 0)
        },
        tokens: {
          totalEarned: Number(totalTokens._sum.lifetimeEarned || 0),
          totalRedeemed: Number(redeemedTokens._sum.lifetimeSpent || 0),
          inCirculation: Number(totalTokens._sum.lifetimeEarned || 0) - Number(redeemedTokens._sum.lifetimeSpent || 0)
        }
      }
    } catch (error) {
      console.error('Error getting MLM system metrics:', error)
      throw new Error('Failed to get MLM system metrics')
    }
  }

  /**
   * Bulk initialize MLM system for existing users
   * This is for migrating existing users to the MLM system
   */
  static async bulkInitializeExistingUsers(): Promise<void> {
    try {
      console.log('Starting bulk MLM initialization for existing users...')

      // Get all users who don't have MLM system initialized
      const users = await prisma.user.findMany({
        where: {
          OR: [
            { isMLMActive: null },
            { isMLMActive: false },
            { referralCode: null }
          ]
        },
        select: {
          id: true,
          userType: true
        }
      })

      console.log(`Found ${users.length} users to initialize`)

      let successCount = 0
      let errorCount = 0

      for (const user of users) {
        try {
          await this.initializeUserMLMSystem(
            user.id,
            undefined, // No referral code for existing users
            user.userType || 'individual'
          )
          successCount++
          
          if (successCount % 10 === 0) {
            console.log(`Initialized MLM for ${successCount}/${users.length} users`)
          }
        } catch (error) {
          console.error(`Failed to initialize MLM for user ${user.id}:`, error)
          errorCount++
        }
      }

      console.log(`Bulk MLM initialization completed: ${successCount} successful, ${errorCount} failed`)
    } catch (error) {
      console.error('Error in bulk MLM initialization:', error)
      throw new Error('Failed to bulk initialize MLM system')
    }
  }

  /**
   * Initialize default system data (commission templates, token rewards, etc.)
   */
  static async initializeSystemDefaults(): Promise<void> {
    try {
      console.log('Initializing MLM system defaults...')

      // Initialize commission templates
      await CommissionService.initializeDefaultTemplates()

      // Initialize default token rewards
      await this.initializeDefaultTokenRewards()

      console.log('MLM system defaults initialized successfully')
    } catch (error) {
      console.error('Error initializing MLM system defaults:', error)
      throw new Error('Failed to initialize MLM system defaults')
    }
  }

  /**
   * Initialize default token rewards
   */
  private static async initializeDefaultTokenRewards(): Promise<void> {
    try {
      // Check if default rewards already exist
      const existingRewards = await prisma.tokenReward.count()
      if (existingRewards > 0) {
        return // Default rewards already exist
      }

      const defaultRewards = [
        {
          name: '1 Month Free - Basic Plan',
          description: 'Waive your next monthly subscription fee for Basic plan',
          tokenCost: 2900,
          rewardType: 'subscription_waiver',
          rewardValue: 29.00,
          rewardData: { planType: 'basic', months: 1 }
        },
        {
          name: '1 Month Free - Standard Plan',
          description: 'Waive your next monthly subscription fee for Standard plan',
          tokenCost: 4900,
          rewardType: 'subscription_waiver',
          rewardValue: 49.00,
          rewardData: { planType: 'standard', months: 1 }
        },
        {
          name: '1 Month Free - Premium Plan',
          description: 'Waive your next monthly subscription fee for Premium plan',
          tokenCost: 9900,
          rewardType: 'subscription_waiver',
          rewardValue: 99.00,
          rewardData: { planType: 'premium', months: 1 }
        },
        {
          name: '10% Service Discount',
          description: 'Get 10% off your next service booking',
          tokenCost: 500,
          rewardType: 'service_discount',
          rewardValue: null,
          rewardData: { discountPercent: 10, validDays: 30 }
        },
        {
          name: '20% Service Discount',
          description: 'Get 20% off your next service booking',
          tokenCost: 1000,
          rewardType: 'service_discount',
          rewardValue: null,
          rewardData: { discountPercent: 20, validDays: 30 }
        },
        {
          name: 'Custom Branding Unlock',
          description: 'Unlock custom branding features for your salon',
          tokenCost: 800,
          rewardType: 'feature_unlock',
          rewardValue: null,
          rewardData: { feature: 'custom_branding', duration: 'permanent' }
        },
        {
          name: 'Advanced Analytics Access',
          description: 'Get access to advanced analytics and reporting',
          tokenCost: 1200,
          rewardType: 'feature_unlock',
          rewardValue: null,
          rewardData: { feature: 'advanced_analytics', validDays: 90 }
        }
      ]

      await prisma.tokenReward.createMany({
        data: defaultRewards
      })

      console.log('Default token rewards initialized')
    } catch (error) {
      console.error('Error initializing default token rewards:', error)
      throw new Error('Failed to initialize default token rewards')
    }
  }
}
