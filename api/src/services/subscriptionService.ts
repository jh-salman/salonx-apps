import { PrismaClient } from '@prisma/client'
import { CustomError } from '../middleware/errorHandler'
import { SUBSCRIPTION_PLANS } from '../middleware/subscription'

const prisma = new PrismaClient()

export interface CreateSubscriptionData {
  plan: 'basic' | 'standard' | 'premium'
  stripeCustomerId?: string
  stripeSubscriptionId?: string
  trialDays?: number
}

export interface UpdateSubscriptionData {
  plan?: 'basic' | 'standard' | 'premium'
  status?: 'active' | 'past_due' | 'canceled' | 'trialing'
  currentPeriodEnd?: Date
  trialEnd?: Date
}

export class SubscriptionService {
  // Create new subscription for user
  static async createSubscription(userId: string, data: CreateSubscriptionData) {
    const { plan, stripeCustomerId, stripeSubscriptionId, trialDays = 14 } = data

    // Check if user already has an active subscription
    const existingSubscription = await prisma.subscription.findFirst({
      where: {
        userId,
        status: { in: ['active', 'trialing'] }
      }
    })

    if (existingSubscription) {
      throw new CustomError('User already has an active subscription', 409)
    }

    const now = new Date()
    const trialEnd = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000)
    const currentPeriodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000) // 30 days

    const subscription = await prisma.subscription.create({
      data: {
        userId,
        plan,
        status: 'trialing',
        trialEnd,
        currentPeriodEnd,
        stripeCustomerId,
        stripeSubscriptionId
      }
    })

    return subscription
  }

  // Update subscription
  static async updateSubscription(subscriptionId: string, tenantId: string, data: UpdateSubscriptionData) {
    const subscription = await prisma.subscription.findFirst({
      where: {
        id: subscriptionId,
        userId: tenantId // Assuming tenantId is userId for this context
      }
    })

    if (!subscription) {
      throw new CustomError('Subscription not found', 404)
    }

    const updatedSubscription = await prisma.subscription.update({
      where: { id: subscriptionId },
      data
    })

    return updatedSubscription
  }

  // Cancel subscription
  static async cancelSubscription(subscriptionId: string, tenantId: string) {
    const subscription = await prisma.subscription.findFirst({
      where: {
        id: subscriptionId,
        userId: tenantId // Assuming tenantId is userId for this context
      }
    })

    if (!subscription) {
      throw new CustomError('Subscription not found', 404)
    }

    const updatedSubscription = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        status: 'canceled'
      }
    })

    return updatedSubscription
  }

  // Get subscription details for user
  static async getSubscription(userId: string) {
    const subscription = await prisma.subscription.findFirst({
      where: {
        userId,
        status: { in: ['active', 'trialing', 'past_due'] }
      },
      orderBy: { createdAt: 'desc' }
    })

    if (!subscription) {
      return null
    }

    const plan = SUBSCRIPTION_PLANS[subscription.plan]
    const now = new Date()
    const isExpired = subscription.currentPeriodEnd < now
    const isTrialExpired = subscription.status === 'trialing' && subscription.trialEnd && subscription.trialEnd < now

    return {
      id: subscription.id,
      plan: subscription.plan,
      planName: plan.name,
      status: subscription.status,
      currentPeriodEnd: subscription.currentPeriodEnd,
      trialEnd: subscription.trialEnd,
      isExpired,
      isTrialExpired,
      features: plan.features,
      price: plan.price,
      createdAt: subscription.createdAt,
      updatedAt: subscription.updatedAt
    }
  }

  // Get subscription history
  static async getSubscriptionHistory(tenantId: string) {
    const subscriptions = await prisma.subscription.findMany({
      where: { userId: tenantId }, // Assuming tenantId is userId for this context
      orderBy: { createdAt: 'desc' }
    })

    return subscriptions.map(sub => {
      const plan = SUBSCRIPTION_PLANS[sub.plan]
      return {
        id: sub.id,
        plan: sub.plan,
        planName: plan.name,
        status: sub.status,
        currentPeriodEnd: sub.currentPeriodEnd,
        trialEnd: sub.trialEnd,
        price: plan.price,
        createdAt: sub.createdAt,
        updatedAt: sub.updatedAt
      }
    })
  }

  // Check subscription status
  static async checkSubscriptionStatus(tenantId: string) {
    const subscription = await prisma.subscription.findFirst({
      where: {
        userId: tenantId, // Assuming tenantId is userId for this context
        status: { in: ['active', 'trialing'] }
      },
      orderBy: { createdAt: 'desc' }
    })

    if (!subscription) {
      return {
        hasActiveSubscription: false,
        status: 'no_subscription',
        message: 'No active subscription found'
      }
    }

    const now = new Date()
    const isExpired = subscription.currentPeriodEnd < now
    const isTrialExpired = subscription.status === 'trialing' && subscription.trialEnd && subscription.trialEnd < now

    if (isExpired || isTrialExpired) {
      return {
        hasActiveSubscription: false,
        status: 'expired',
        message: 'Subscription has expired',
        expiredAt: isExpired ? subscription.currentPeriodEnd : subscription.trialEnd
      }
    }

    return {
      hasActiveSubscription: true,
      status: subscription.status,
      message: 'Subscription is active',
      plan: subscription.plan,
      currentPeriodEnd: subscription.currentPeriodEnd,
      trialEnd: subscription.trialEnd
    }
  }

  // Renew subscription
  static async renewSubscription(subscriptionId: string, tenantId: string, newPeriodEnd: Date) {
    const subscription = await prisma.subscription.findFirst({
      where: {
        id: subscriptionId,
        userId: tenantId // Assuming tenantId is userId for this context
      }
    })

    if (!subscription) {
      throw new CustomError('Subscription not found', 404)
    }

    const updatedSubscription = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        status: 'active',
        currentPeriodEnd: newPeriodEnd
      }
    })

    return updatedSubscription
  }

  // Get usage statistics for user (across all brands)
  static async getUsageStats(userId: string) {
    const subscription = await prisma.subscription.findFirst({
      where: {
        userId,
        status: { in: ['active', 'trialing'] }
      },
      orderBy: { createdAt: 'desc' }
    })

    if (!subscription) {
      throw new CustomError('No active subscription found', 404)
    }

    const plan = SUBSCRIPTION_PLANS[subscription.plan]

    // Get user's brands
    const userBrands = await prisma.userTenant.findMany({
      where: { userId },
      include: { tenant: true }
    })

    const brandIds = userBrands.map(ut => ut.tenantId)

    // Get current usage across all brands
    const [brandCount, staffCount, clientCount, serviceCount, appointmentCount] = await Promise.all([
      prisma.userTenant.count({ where: { userId } }),
      prisma.staff.count({ where: { tenantId: { in: brandIds } } }),
      prisma.client.count({ where: { tenantId: { in: brandIds } } }),
      prisma.service.count({ where: { tenantId: { in: brandIds } } }),
      prisma.appointment.count({ 
        where: { 
          tenantId: { in: brandIds },
          createdAt: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) // This month
          }
        } 
      })
    ])

    return {
      plan: subscription.plan,
      planName: plan.name,
      limits: {
        maxBrands: plan.features.maxBrands,
        maxStaff: plan.features.maxStaff,
        maxClients: plan.features.maxClients,
        maxServices: plan.features.maxServices,
        maxAppointments: plan.features.maxAppointments
      },
      usage: {
        brands: brandCount,
        staff: staffCount,
        clients: clientCount,
        services: serviceCount,
        appointments: appointmentCount
      },
      usagePercentages: {
        brands: plan.features.maxBrands > 0 ? (brandCount / plan.features.maxBrands) * 100 : 0,
        staff: plan.features.maxStaff > 0 ? (staffCount / plan.features.maxStaff) * 100 : 0,
        clients: plan.features.maxClients > 0 ? (clientCount / plan.features.maxClients) * 100 : 0,
        services: plan.features.maxServices > 0 ? (serviceCount / plan.features.maxServices) * 100 : 0,
        appointments: plan.features.maxAppointments > 0 ? (appointmentCount / plan.features.maxAppointments) * 100 : 0
      },
      brands: userBrands.map(ut => ({
        id: ut.tenant.id,
        name: ut.tenant.name,
        domain: ut.tenant.domain,
        role: ut.role,
        isDefault: ut.isDefault
      }))
    }
  }

  // Clean up expired subscriptions
  static async cleanupExpiredSubscriptions() {
    const now = new Date()
    
    // Find expired subscriptions
    const expiredSubscriptions = await prisma.subscription.findMany({
      where: {
        status: { in: ['active', 'trialing'] },
        OR: [
          {
            currentPeriodEnd: { lt: now },
            status: 'active'
          },
          {
            trialEnd: { lt: now },
            status: 'trialing'
          }
        ]
      }
    })

    // Update expired subscriptions
    for (const subscription of expiredSubscriptions) {
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: { status: 'past_due' }
      })
    }

    return { cleaned: expiredSubscriptions.length }
  }

  // Get available plans
  static getAvailablePlans() {
    return Object.entries(SUBSCRIPTION_PLANS).map(([key, plan]) => ({
      id: key,
      name: plan.name,
      price: plan.price,
      features: plan.features
    }))
  }

  // Compare plans
  static comparePlans() {
    const plans = this.getAvailablePlans()
    const features = Object.keys(SUBSCRIPTION_PLANS.basic.features)

    return {
      features,
      plans: plans.map(plan => ({
        ...plan,
        featureValues: features.map(feature => ({
          feature,
          value: plan.features[feature as keyof typeof plan.features]
        }))
      }))
    }
  }

  // Check if user can create new brand
  static async canCreateBrand(userId: string): Promise<boolean> {
    const subscription = await prisma.subscription.findFirst({
      where: {
        userId,
        status: { in: ['active', 'trialing'] }
      }
    })

    if (!subscription) {
      return false
    }

    const plan = SUBSCRIPTION_PLANS[subscription.plan]
    const brandCount = await prisma.userTenant.count({ where: { userId } })

    return plan.features.maxBrands === -1 || brandCount < plan.features.maxBrands
  }
}
