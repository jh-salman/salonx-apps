import { PrismaClient, CommissionStatus } from '@prisma/client'
import { TokenService } from './tokenService'

const prisma = new PrismaClient()

export class CommissionService {
  /**
   * Initialize default commission templates
   */
  static async initializeDefaultTemplates(): Promise<void> {
    try {
      // Check if default templates already exist
      const existingDefaults = await prisma.commissionTemplate.findMany({
        where: { isDefault: true }
      })

      if (existingDefaults.length > 0) {
        return // Default templates already exist
      }

      // Create default templates
      const defaultTemplates = [
        {
          name: 'Basic',
          description: 'Standard commission structure for most users',
          level1Percent: 10.00,
          level2Percent: 5.00,
          level3Percent: 2.00,
          level4Percent: 0.00,
          level5Percent: 0.00,
          maxLevels: 3,
          isDefault: true,
          isActive: true
        },
        {
          name: 'Premium',
          description: 'Enhanced commission structure for high performers',
          level1Percent: 15.00,
          level2Percent: 8.00,
          level3Percent: 4.00,
          level4Percent: 2.00,
          level5Percent: 1.00,
          maxLevels: 5,
          isDefault: false,
          isActive: true
        },
        {
          name: 'Starter',
          description: 'Simplified structure for beginners',
          level1Percent: 8.00,
          level2Percent: 3.00,
          level3Percent: 0.00,
          level4Percent: 0.00,
          level5Percent: 0.00,
          maxLevels: 2,
          isDefault: false,
          isActive: true
        }
      ]

      await prisma.commissionTemplate.createMany({
        data: defaultTemplates
      })

      console.log('Default commission templates initialized')
    } catch (error) {
      console.error('Error initializing default commission templates:', error)
      throw new Error('Failed to initialize default commission templates')
    }
  }

  /**
   * Assign commission template to user
   */
  static async assignTemplateToUser(
    userId: string,
    templateId?: string,
    customRates?: {
      level1?: number
      level2?: number
      level3?: number
      level4?: number
      level5?: number
      maxLevels?: number
    }
  ): Promise<void> {
    try {
      // If no template specified, use default
      let template
      if (templateId) {
        template = await prisma.commissionTemplate.findUnique({
          where: { id: templateId }
        })
      } else {
        template = await prisma.commissionTemplate.findFirst({
          where: { isDefault: true, isActive: true }
        })
      }

      if (!template) {
        throw new Error('Commission template not found')
      }

      // Remove existing settings
      await prisma.userCommissionSettings.deleteMany({
        where: { userId }
      })

      // Create new settings
      await prisma.userCommissionSettings.create({
        data: {
          userId,
          templateId: template.id,
          customLevel1: customRates?.level1,
          customLevel2: customRates?.level2,
          customLevel3: customRates?.level3,
          customLevel4: customRates?.level4,
          customLevel5: customRates?.level5,
          customMaxLevels: customRates?.maxLevels,
          effectiveFrom: new Date()
        }
      })

      console.log(`Assigned commission template ${template.name} to user ${userId}`)
    } catch (error) {
      console.error('Error assigning commission template:', error)
      throw new Error('Failed to assign commission template')
    }
  }

  /**
   * Get user's commission settings
   */
  static async getUserCommissionSettings(userId: string) {
    try {
      const settings = await prisma.userCommissionSettings.findUnique({
        where: { userId },
        include: {
          template: true
        }
      })

      if (!settings) {
        // Assign default template
        await this.assignTemplateToUser(userId)
        return this.getUserCommissionSettings(userId)
      }

      // Calculate effective rates (custom rates override template rates)
      const effectiveRates = {
        level1: settings.customLevel1 || settings.template.level1Percent,
        level2: settings.customLevel2 || settings.template.level2Percent,
        level3: settings.customLevel3 || settings.template.level3Percent,
        level4: settings.customLevel4 || settings.template.level4Percent,
        level5: settings.customLevel5 || settings.template.level5Percent,
        maxLevels: settings.customMaxLevels || settings.template.maxLevels
      }

      return {
        ...settings,
        effectiveRates
      }
    } catch (error) {
      console.error('Error getting user commission settings:', error)
      throw new Error('Failed to get user commission settings')
    }
  }

  /**
   * Calculate commission for a referral conversion
   */
  static async calculateReferralCommissions(
    referredUserId: string,
    subscriptionAmount: number,
    subscriptionId?: string
  ): Promise<{ commissions: any[]; totalAmount: number }> {
    try {
      // Get all referrals for this user (the referral chain)
      const referrals = await prisma.referral.findMany({
        where: {
          referredId: referredUserId,
          status: 'active'
        },
        include: {
          referrer: {
            include: {
              userCommissionSettings: {
                include: {
                  template: true
                }
              }
            }
          }
        },
        orderBy: { level: 'asc' }
      })

      const commissions = []
      let totalCommissionAmount = 0

      for (const referral of referrals) {
        // Get referrer's commission settings
        const commissionSettings = await this.getUserCommissionSettings(referral.referrerId)
        
        // Get the commission rate for this level
        let rate = 0
        switch (referral.level) {
          case 1: rate = Number(commissionSettings.effectiveRates.level1); break
          case 2: rate = Number(commissionSettings.effectiveRates.level2); break
          case 3: rate = Number(commissionSettings.effectiveRates.level3); break
          case 4: rate = Number(commissionSettings.effectiveRates.level4); break
          case 5: rate = Number(commissionSettings.effectiveRates.level5); break
          default: rate = 0
        }

        // Skip if rate is 0 or level exceeds maxLevels
        if (rate === 0 || referral.level > commissionSettings.effectiveRates.maxLevels) {
          continue
        }

        // Calculate commission amount
        const commissionAmount = (subscriptionAmount * rate) / 100

        const commission = {
          userId: referral.referrerId,
          referralId: referral.id,
          subscriptionId,
          level: referral.level,
          rate,
          baseAmount: subscriptionAmount,
          commissionAmount,
          status: 'pending' as CommissionStatus,
          periodStart: new Date(),
          periodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
        }

        commissions.push(commission)
        totalCommissionAmount += commissionAmount
      }

      return {
        commissions,
        totalAmount: totalCommissionAmount
      }
    } catch (error) {
      console.error('Error calculating referral commissions:', error)
      throw new Error('Failed to calculate referral commissions')
    }
  }

  /**
   * Process referral commissions (create commission records and award tokens)
   */
  static async processReferralCommissions(
    referredUserId: string,
    subscriptionAmount: number,
    subscriptionId?: string
  ): Promise<void> {
    try {
      // Calculate commissions
      const { commissions } = await this.calculateReferralCommissions(
        referredUserId,
        subscriptionAmount,
        subscriptionId
      )

      // Create commission records and award tokens
      for (const commissionData of commissions) {
        // Create commission record
        const commission = await prisma.commission.create({
          data: commissionData
        })

        // Award tokens based on commission level
        let tokenAmount = 0
        switch (commissionData.level) {
          case 1: tokenAmount = 500; break // Direct referral
          case 2: tokenAmount = 250; break // Second level
          case 3: tokenAmount = 100; break // Third level
          case 4: tokenAmount = 50; break  // Fourth level
          case 5: tokenAmount = 25; break  // Fifth level
          default: tokenAmount = 0
        }

        if (tokenAmount > 0) {
          await TokenService.awardTokens(
            commissionData.userId,
            tokenAmount,
            `referral_level${commissionData.level}` as any,
            `Level ${commissionData.level} referral commission`,
            commission.id,
            {
              referralLevel: commissionData.level,
              commissionAmount: commissionData.commissionAmount,
              baseAmount: commissionData.baseAmount
            }
          )
        }

        console.log(`Processed commission for user ${commissionData.userId}: $${commissionData.commissionAmount} + ${tokenAmount} tokens`)
      }

      // Check for milestone achievements
      await this.checkMilestoneAchievements(commissions)
    } catch (error) {
      console.error('Error processing referral commissions:', error)
      throw new Error('Failed to process referral commissions')
    }
  }

  /**
   * Check and award milestone achievements
   */
  private static async checkMilestoneAchievements(commissions: any[]): Promise<void> {
    try {
      for (const commission of commissions) {
        // Only check milestones for direct referrals (level 1)
        if (commission.level !== 1) continue

        // Get user's total active referrals
        const activeReferrals = await prisma.referral.count({
          where: {
            referrerId: commission.userId,
            level: 1,
            status: 'active'
          }
        })

        // Check milestone achievements
        const milestones = [
          { count: 5, tokens: 1000, description: '5 Active Referrals Milestone' },
          { count: 10, tokens: 2500, description: '10 Active Referrals Milestone' },
          { count: 25, tokens: 5000, description: '25 Active Referrals Milestone' },
          { count: 50, tokens: 10000, description: '50 Active Referrals Milestone' },
          { count: 100, tokens: 25000, description: '100 Active Referrals Milestone' }
        ]

        for (const milestone of milestones) {
          if (activeReferrals === milestone.count) {
            // Award milestone tokens
            await TokenService.awardTokens(
              commission.userId,
              milestone.tokens,
              'milestone_achievement',
              milestone.description,
              null,
              {
                milestone: milestone.count,
                totalActiveReferrals: activeReferrals
              }
            )

            console.log(`Milestone achieved! User ${commission.userId} reached ${milestone.count} active referrals`)
          }
        }
      }
    } catch (error) {
      console.error('Error checking milestone achievements:', error)
      // Don't throw as this is bonus functionality
    }
  }

  /**
   * Get user's commission earnings
   */
  static async getUserCommissionEarnings(
    userId: string,
    period?: 'week' | 'month' | 'year',
    status?: CommissionStatus
  ) {
    try {
      let startDate: Date | undefined
      
      if (period) {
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

      const where: any = { userId }
      if (startDate) {
        where.createdAt = { gte: startDate }
      }
      if (status) {
        where.status = status
      }

      const [commissions, summary] = await Promise.all([
        // Detailed commissions
        prisma.commission.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          take: 50 // Limit to recent 50 commissions
        }),

        // Summary statistics
        prisma.commission.groupBy({
          by: ['status', 'level'],
          where: { userId },
          _sum: { commissionAmount: true },
          _count: { id: true }
        })
      ])

      // Calculate totals
      const totals = {
        pending: 0,
        approved: 0,
        paid: 0,
        canceled: 0,
        total: 0
      }

      summary.forEach(group => {
        const amount = Number(group._sum.commissionAmount || 0)
        totals[group.status] += amount
        totals.total += amount
      })

      // Level breakdown
      const levelBreakdown = summary.reduce((acc, curr) => {
        const level = `level${curr.level}`
        if (!acc[level]) acc[level] = { amount: 0, count: 0 }
        acc[level].amount += Number(curr._sum.commissionAmount || 0)
        acc[level].count += curr._count.id
        return acc
      }, {} as any)

      return {
        commissions,
        totals,
        levelBreakdown,
        period: period || 'all-time'
      }
    } catch (error) {
      console.error('Error getting user commission earnings:', error)
      throw new Error('Failed to get commission earnings')
    }
  }

  /**
   * Approve commission for payment
   */
  static async approveCommission(commissionId: string): Promise<void> {
    try {
      await prisma.commission.update({
        where: { id: commissionId },
        data: {
          status: 'approved',
          updatedAt: new Date()
        }
      })

      console.log(`Commission ${commissionId} approved for payment`)
    } catch (error) {
      console.error('Error approving commission:', error)
      throw new Error('Failed to approve commission')
    }
  }

  /**
   * Mark commission as paid
   */
  static async markCommissionPaid(
    commissionId: string,
    paymentReference: string
  ): Promise<void> {
    try {
      await prisma.commission.update({
        where: { id: commissionId },
        data: {
          status: 'paid',
          paidAt: new Date(),
          paymentReference,
          updatedAt: new Date()
        }
      })

      console.log(`Commission ${commissionId} marked as paid with reference: ${paymentReference}`)
    } catch (error) {
      console.error('Error marking commission as paid:', error)
      throw new Error('Failed to mark commission as paid')
    }
  }

  /**
   * Get commission analytics
   */
  static async getCommissionAnalytics(
    userId?: string,
    period: 'week' | 'month' | 'year' = 'month'
  ) {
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

      const where: any = {
        createdAt: { gte: startDate }
      }
      if (userId) {
        where.userId = userId
      }

      const [totalStats, levelStats, statusStats, timeline] = await Promise.all([
        // Total commission stats
        prisma.commission.aggregate({
          where,
          _sum: { commissionAmount: true },
          _count: { id: true }
        }),

        // Level breakdown
        prisma.commission.groupBy({
          by: ['level'],
          where,
          _sum: { commissionAmount: true },
          _count: { id: true }
        }),

        // Status breakdown
        prisma.commission.groupBy({
          by: ['status'],
          where,
          _sum: { commissionAmount: true },
          _count: { id: true }
        }),

        // Timeline data
        prisma.commission.findMany({
          where,
          select: {
            commissionAmount: true,
            status: true,
            level: true,
            createdAt: true
          },
          orderBy: { createdAt: 'asc' }
        })
      ])

      const analytics = {
        period,
        totalCommissions: Number(totalStats._sum.commissionAmount || 0),
        totalCount: totalStats._count.id,
        averageCommission: totalStats._count.id > 0 
          ? Number(totalStats._sum.commissionAmount || 0) / totalStats._count.id 
          : 0,
        levelBreakdown: levelStats.map(stat => ({
          level: stat.level,
          amount: Number(stat._sum.commissionAmount || 0),
          count: stat._count.id,
          percentage: totalStats._count.id > 0 
            ? (stat._count.id / totalStats._count.id * 100).toFixed(2)
            : '0.00'
        })),
        statusBreakdown: statusStats.map(stat => ({
          status: stat.status,
          amount: Number(stat._sum.commissionAmount || 0),
          count: stat._count.id,
          percentage: totalStats._count.id > 0 
            ? (stat._count.id / totalStats._count.id * 100).toFixed(2)
            : '0.00'
        })),
        timeline: this.generateCommissionTimeline(timeline, startDate, period)
      }

      return analytics
    } catch (error) {
      console.error('Error getting commission analytics:', error)
      throw new Error('Failed to get commission analytics')
    }
  }

  /**
   * Generate timeline data for commission analytics
   */
  private static generateCommissionTimeline(commissions: any[], startDate: Date, period: string) {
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

      const bucketCommissions = commissions.filter(c => 
        c.createdAt >= bucketStart && c.createdAt <= bucketEnd
      )

      const totalAmount = bucketCommissions.reduce((sum, c) => sum + Number(c.commissionAmount), 0)
      const paidAmount = bucketCommissions
        .filter(c => c.status === 'paid')
        .reduce((sum, c) => sum + Number(c.commissionAmount), 0)

      timeline.push({
        label,
        date: bucketStart.toISOString().split('T')[0],
        totalAmount,
        paidAmount,
        count: bucketCommissions.length
      })
    }

    return timeline
  }

  /**
   * Get available commission templates
   */
  static async getAvailableTemplates() {
    try {
      return await prisma.commissionTemplate.findMany({
        where: { isActive: true },
        orderBy: [
          { isDefault: 'desc' },
          { name: 'asc' }
        ]
      })
    } catch (error) {
      console.error('Error getting available templates:', error)
      throw new Error('Failed to get available templates')
    }
  }

  /**
   * Create custom commission template (admin only)
   */
  static async createCommissionTemplate(templateData: {
    name: string
    description?: string
    level1Percent: number
    level2Percent: number
    level3Percent: number
    level4Percent: number
    level5Percent: number
    maxLevels: number
  }) {
    try {
      const template = await prisma.commissionTemplate.create({
        data: {
          ...templateData,
          isActive: true,
          isDefault: false
        }
      })

      console.log(`Created new commission template: ${template.name}`)
      return template
    } catch (error) {
      console.error('Error creating commission template:', error)
      throw new Error('Failed to create commission template')
    }
  }
}
