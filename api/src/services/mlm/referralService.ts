import { PrismaClient } from '@prisma/client'
import crypto from 'crypto'

const prisma = new PrismaClient()

export class ReferralService {
  /**
   * Generate unique referral code for user
   * Format: SLX + 6 character unique identifier
   */
  static async generateReferralCode(userId: string): Promise<string> {
    try {
      // Check if user already has a referral code
      const existingCode = await prisma.referralCode.findUnique({
        where: { userId }
      })

      if (existingCode) {
        return existingCode.code
      }

      // Generate unique code
      let code: string
      let isUnique = false
      let attempts = 0
      const maxAttempts = 10

      while (!isUnique && attempts < maxAttempts) {
        // Generate 6 character alphanumeric code
        const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase()
        code = `SLX${randomPart}`

        // Check if code already exists
        const existingCodeCheck = await prisma.referralCode.findUnique({
          where: { code }
        })

        if (!existingCodeCheck) {
          isUnique = true
        }
        attempts++
      }

      if (!isUnique) {
        throw new Error('Unable to generate unique referral code after multiple attempts')
      }

      // Create referral code record
      const referralCode = await prisma.referralCode.create({
        data: {
          userId,
          code: code!,
          isActive: true,
          clickCount: 0
        }
      })

      return referralCode.code
    } catch (error) {
      console.error('Error generating referral code:', error)
      throw new Error('Failed to generate referral code')
    }
  }

  /**
   * Track referral click
   */
  static async trackReferralClick(referralCode: string, metadata?: any): Promise<void> {
    try {
      await prisma.referralCode.update({
        where: { code: referralCode },
        data: {
          clickCount: {
            increment: 1
          }
        }
      })

      // TODO: Log click event for analytics
      console.log(`Referral click tracked for code: ${referralCode}`, metadata)
    } catch (error) {
      console.error('Error tracking referral click:', error)
      // Don't throw error as this is non-critical tracking
    }
  }

  /**
   * Create referral relationship when someone signs up with a referral code
   */
  static async createReferralRelationship(
    referralCode: string,
    newUserId: string
  ): Promise<{ success: boolean; referrerId?: string; level?: number }> {
    try {
      // Find the referral code owner
      const referralCodeRecord = await prisma.referralCode.findUnique({
        where: { code: referralCode },
        include: { user: true }
      })

      if (!referralCodeRecord || !referralCodeRecord.isActive) {
        return { success: false }
      }

      const referrerId = referralCodeRecord.userId

      // Check if this user is already referred by someone
      const existingReferral = await prisma.referral.findFirst({
        where: { referredId: newUserId }
      })

      if (existingReferral) {
        return { success: false } // User already has a referrer
      }

      // Create direct referral relationship (Level 1)
      await prisma.referral.create({
        data: {
          referrerId,
          referredId: newUserId,
          referralCode,
          level: 1,
          status: 'pending' // Will be activated when user subscribes
        }
      })

      // Create multi-level referral chain
      await this.createReferralChain(referrerId, newUserId, referralCode)

      return { success: true, referrerId, level: 1 }
    } catch (error) {
      console.error('Error creating referral relationship:', error)
      return { success: false }
    }
  }

  /**
   * Create multi-level referral chain (up to 5 levels)
   */
  private static async createReferralChain(
    directReferrerId: string,
    newUserId: string,
    referralCode: string
  ): Promise<void> {
    try {
      let currentReferrerId = directReferrerId
      let currentLevel = 2
      const maxLevels = 5

      while (currentLevel <= maxLevels) {
        // Find who referred the current referrer
        const parentReferral = await prisma.referral.findFirst({
          where: {
            referredId: currentReferrerId,
            level: 1 // Only look at direct referrals to build chain
          }
        })

        if (!parentReferral) {
          break // No more levels in the chain
        }

        // Create referral relationship at this level
        await prisma.referral.create({
          data: {
            referrerId: parentReferral.referrerId,
            referredId: newUserId,
            referralCode,
            level: currentLevel,
            status: 'pending'
          }
        })

        currentReferrerId = parentReferral.referrerId
        currentLevel++
      }
    } catch (error) {
      console.error('Error creating referral chain:', error)
      // Don't throw as the direct referral was already created
    }
  }

  /**
   * Activate referral when user subscribes
   */
  static async activateReferrals(userId: string): Promise<void> {
    try {
      await prisma.referral.updateMany({
        where: {
          referredId: userId,
          status: 'pending'
        },
        data: {
          status: 'active',
          conversionAt: new Date()
        }
      })

      console.log(`Activated referrals for user: ${userId}`)
    } catch (error) {
      console.error('Error activating referrals:', error)
      throw new Error('Failed to activate referrals')
    }
  }

  /**
   * Get user's referral statistics
   */
  static async getUserReferralStats(userId: string) {
    try {
      const [referralCode, directReferrals, allReferrals] = await Promise.all([
        // Get user's referral code
        prisma.referralCode.findUnique({
          where: { userId }
        }),

        // Get direct referrals (level 1)
        prisma.referral.findMany({
          where: {
            referrerId: userId,
            level: 1
          },
          include: {
            referred: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                createdAt: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        }),

        // Get all referrals made by this user
        prisma.referral.groupBy({
          by: ['level', 'status'],
          where: { referrerId: userId },
          _count: { id: true }
        })
      ])

      // Calculate statistics
      const stats = {
        referralCode: referralCode?.code || null,
        clickCount: referralCode?.clickCount || 0,
        totalReferrals: directReferrals.length,
        activeReferrals: directReferrals.filter(r => r.status === 'active').length,
        pendingReferrals: directReferrals.filter(r => r.status === 'pending').length,
        directReferrals: directReferrals,
        levelBreakdown: allReferrals.reduce((acc, curr) => {
          const key = `level${curr.level}`
          if (!acc[key]) acc[key] = { active: 0, pending: 0, inactive: 0 }
          acc[key][curr.status] = curr._count.id
          return acc
        }, {} as any)
      }

      return stats
    } catch (error) {
      console.error('Error getting user referral stats:', error)
      throw new Error('Failed to get referral statistics')
    }
  }

  /**
   * Get referral tree for user (hierarchical view)
   */
  static async getReferralTree(userId: string, maxDepth: number = 3) {
    try {
      const buildTree = async (referrerId: string, currentDepth: number): Promise<any[]> => {
        if (currentDepth > maxDepth) return []

        const directReferrals = await prisma.referral.findMany({
          where: {
            referrerId,
            level: 1
          },
          include: {
            referred: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                userType: true,
                createdAt: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        })

        const tree = []
        for (const referral of directReferrals) {
          const children = await buildTree(referral.referredId, currentDepth + 1)
          tree.push({
            ...referral,
            children,
            depth: currentDepth
          })
        }

        return tree
      }

      const tree = await buildTree(userId, 1)
      return tree
    } catch (error) {
      console.error('Error getting referral tree:', error)
      throw new Error('Failed to get referral tree')
    }
  }

  /**
   * Validate referral code
   */
  static async validateReferralCode(code: string): Promise<{
    valid: boolean
    referrer?: {
      id: string
      firstName: string
      lastName: string
      email: string
    }
  }> {
    try {
      const referralCode = await prisma.referralCode.findUnique({
        where: { code },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          }
        }
      })

      if (!referralCode || !referralCode.isActive) {
        return { valid: false }
      }

      return {
        valid: true,
        referrer: referralCode.user
      }
    } catch (error) {
      console.error('Error validating referral code:', error)
      return { valid: false }
    }
  }

  /**
   * Get referral performance analytics
   */
  static async getReferralAnalytics(userId: string, period: 'week' | 'month' | 'year' = 'month') {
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

      const [newReferrals, conversions, clickData] = await Promise.all([
        // New referrals in period
        prisma.referral.findMany({
          where: {
            referrerId: userId,
            createdAt: { gte: startDate }
          },
          select: {
            level: true,
            status: true,
            createdAt: true,
            conversionAt: true
          }
        }),

        // Conversion rate
        prisma.referral.groupBy({
          by: ['status'],
          where: {
            referrerId: userId,
            createdAt: { gte: startDate }
          },
          _count: { id: true }
        }),

        // Click data
        prisma.referralCode.findUnique({
          where: { userId },
          select: { clickCount: true }
        })
      ])

      const analytics = {
        period,
        totalReferrals: newReferrals.length,
        activeReferrals: newReferrals.filter(r => r.status === 'active').length,
        conversionRate: newReferrals.length > 0 
          ? (newReferrals.filter(r => r.status === 'active').length / newReferrals.length * 100).toFixed(2)
          : '0.00',
        totalClicks: clickData?.clickCount || 0,
        levelDistribution: newReferrals.reduce((acc, curr) => {
          acc[curr.level] = (acc[curr.level] || 0) + 1
          return acc
        }, {} as Record<number, number>),
        timeline: this.generateTimeline(newReferrals, startDate, period)
      }

      return analytics
    } catch (error) {
      console.error('Error getting referral analytics:', error)
      throw new Error('Failed to get referral analytics')
    }
  }

  /**
   * Generate timeline data for analytics
   */
  private static generateTimeline(referrals: any[], startDate: Date, period: string) {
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

      const bucketReferrals = referrals.filter(r => 
        r.createdAt >= bucketStart && r.createdAt <= bucketEnd
      )

      timeline.push({
        label,
        date: bucketStart.toISOString().split('T')[0],
        referrals: bucketReferrals.length,
        conversions: bucketReferrals.filter(r => r.status === 'active').length
      })
    }

    return timeline
  }
}
