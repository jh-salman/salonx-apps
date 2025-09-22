import { Request, Response, NextFunction } from 'express'
// Define enums locally since they might not be exported from Prisma client
type Plan = 'basic' | 'standard' | 'premium'
type SubscriptionStatus = 'active' | 'past_due' | 'canceled' | 'trialing'
import { CustomError } from './errorHandler'
import { AuthRequest } from './auth'
import { prisma } from '../config/database'

// Constants
const PLAN_HIERARCHY: Plan[] = ['basic', 'standard', 'premium']
const GRACE_PERIOD_DAYS = 5

// Price structure for subscription plans
interface PriceStructure {
  amount: number
  currency: string
  interval: 'month' | 'year'
}

// Subscription plan features interface
interface PlanFeatures {
  maxBrands: number // NEW: Brand limit
  maxStaff: number
  maxClients: number
  maxAppointments: number
  maxServices: number
  emailNotifications: boolean
  smsNotifications: boolean
  emailMarketing: boolean
  smsMarketing: boolean
  imageUploads: boolean
  analytics: 'basic' | 'advanced' | 'premium'
  integrations: boolean
  customDomain: boolean
  apiAccess: boolean
  whiteLabel: boolean
  prioritySupport: boolean
  staffInvitations: boolean
  maxInvitationsPerMonth: number
}

// Subscription plan structure
interface SubscriptionPlan {
  name: string
  price: PriceStructure
  features: PlanFeatures
}

// Subscription plans configuration
const SUBSCRIPTION_PLANS: Record<Plan, SubscriptionPlan> = {
  basic: {
    name: 'Basic',
    price: {
      amount: 29,
      currency: 'USD',
      interval: 'month'
    },
    features: {
      maxBrands: 2,           // NEW: Brand limit
      maxStaff: 3,
      maxClients: 100,
      maxAppointments: 500,
      maxServices: 20,
      emailNotifications: true,
      smsNotifications: false,
      emailMarketing: false,
      smsMarketing: false,
      imageUploads: false,
      analytics: 'basic',
      integrations: false,
      customDomain: false,
      apiAccess: false,
      whiteLabel: false,
      prioritySupport: false,
      staffInvitations: true,
      maxInvitationsPerMonth: 5
    }
  },
  standard: {
    name: 'Standard',
    price: {
      amount: 79,
      currency: 'USD',
      interval: 'month'
    },
    features: {
      maxBrands: 5,           // NEW: Brand limit
      maxStaff: 10,
      maxClients: 500,
      maxAppointments: 2000,
      maxServices: 50,
      emailNotifications: true,
      smsNotifications: true,
      emailMarketing: true,
      smsMarketing: false,
      imageUploads: true,
      analytics: 'advanced',
      integrations: true,
      customDomain: true,
      apiAccess: true,
      whiteLabel: false,
      prioritySupport: false,
      staffInvitations: true,
      maxInvitationsPerMonth: 20
    }
  },
  premium: {
    name: 'Premium',
    price: {
      amount: 149,
      currency: 'USD',
      interval: 'month'
    },
    features: {
      maxBrands: 15,          // NEW: Brand limit
      maxStaff: -1,          // unlimited
      maxClients: -1,        // unlimited
      maxAppointments: -1,   // unlimited
      maxServices: -1,       // unlimited
      emailNotifications: true,
      smsNotifications: true,
      emailMarketing: true,
      smsMarketing: true,
      imageUploads: true,
      analytics: 'premium',
      integrations: true,
      customDomain: true,
      apiAccess: true,
      whiteLabel: true,
      prioritySupport: true,
      staffInvitations: true,
      maxInvitationsPerMonth: -1 // unlimited
    }
  }
}

// Feature requirements mapping - aligned with SUBSCRIPTION_PLANS.features
const FEATURE_REQUIREMENTS = {
  // Basic features (available in all plans)
  'appointments:create': { plan: 'basic' as Plan },
  'appointments:read': { plan: 'basic' as Plan },
  'appointments:update': { plan: 'basic' as Plan },
  'appointments:delete': { plan: 'basic' as Plan },
  'clients:create': { plan: 'basic' as Plan },
  'clients:read': { plan: 'basic' as Plan },
  'clients:update': { plan: 'basic' as Plan },
  'services:create': { plan: 'basic' as Plan },
  'services:read': { plan: 'basic' as Plan },
  'services:update': { plan: 'basic' as Plan },
  'staff:create': { plan: 'basic' as Plan },
  'staff:read': { plan: 'basic' as Plan },
  'staff:update': { plan: 'basic' as Plan },
  'staff:invite': { plan: 'basic' as Plan },
  'email:notifications': { plan: 'basic' as Plan },
  'analytics:b  runasic': { plan: 'basic' as Plan },

  // Standard features
  'sms:notifications': { plan: 'standard' as Plan },
  'email:marketing': { plan: 'standard' as Plan },
  'uploads:images': { plan: 'standard' as Plan },
  'analytics:advanced': { plan: 'standard' as Plan },
  'integrations:basic': { plan: 'standard' as Plan },
  'domain:custom': { plan: 'standard' as Plan },
  'api:access': { plan: 'standard' as Plan },

  // Premium features
  'sms:marketing': { plan: 'premium' as Plan },
  'analytics:premium': { plan: 'premium' as Plan },
  'integrations:advanced': { plan: 'premium' as Plan },
  'white:label': { plan: 'premium' as Plan },
  'support:priority': { plan: 'premium' as Plan }
} as const

export interface SubscriptionRequest extends AuthRequest {
  subscription?: {
    id: string
    plan: Plan
    status: SubscriptionStatus
    currentPeriodEnd: Date
    trialEnd?: Date
  }
}

// Helper functions
const withinLimit = (limit: number, count: number): boolean => {
  return limit === -1 || count < limit
}

const getPlanIndex = (plan: Plan): number => {
  return PLAN_HIERARCHY.indexOf(plan)
}

const planMeetsRequirement = (userPlan: Plan, requiredPlan: Plan): boolean => {
  return getPlanIndex(userPlan) >= getPlanIndex(requiredPlan)
}

const getUTCDate = (date?: Date): Date => {
  return date ? new Date(date.getTime() + date.getTimezoneOffset() * 60000) : new Date()
}

const isSubscriptionExpired = (
  currentPeriodEnd: Date,
  trialEnd?: Date,
  status: SubscriptionStatus = 'active'
): { isExpired: boolean; isTrialExpired: boolean; isInGracePeriod: boolean } => {
  const now = getUTCDate()
  const gracePeriodEnd = new Date(currentPeriodEnd.getTime() + GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000)
  
  const isExpired = currentPeriodEnd < now
  const isTrialExpired = status === 'trialing' && trialEnd && trialEnd < now
  const isInGracePeriod = isExpired && now < gracePeriodEnd

  return { isExpired, isTrialExpired, isInGracePeriod }
}

// Updated subscription middleware for user-level subscriptions
export const requireActiveSubscription = async (
  req: SubscriptionRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user?.id) {
      throw new CustomError('User authentication required', 401)
    }

    // Get active subscription for user
    const subscription = await prisma.subscription.findFirst({
      where: {
        userId: req.user.id,
        status: { in: ['active', 'trialing'] }
      },
      orderBy: [
        { currentPeriodEnd: 'desc' },
        { updatedAt: 'desc' }
      ]
    })

    if (!subscription) {
      throw new CustomError('No active subscription found', 402)
    }

    // Check subscription expiry
    const { isExpired, isTrialExpired, isInGracePeriod } = isSubscriptionExpired(
      subscription.currentPeriodEnd,
      subscription.trialEnd,
      subscription.status
    )

    if (isTrialExpired) {
      throw new CustomError('Trial period has expired. Please upgrade to continue using the service.', 402)
    }

    if (isExpired && !isInGracePeriod) {
      throw new CustomError('Subscription has expired. Please renew to continue using the service.', 402)
    }

    // Attach subscription info to request
    req.subscription = {
      id: subscription.id,
      plan: subscription.plan,
      status: subscription.status,
      currentPeriodEnd: subscription.currentPeriodEnd,
      trialEnd: subscription.trialEnd
    }

    next()
  } catch (error) {
    next(error)
  }
}

// Check brand creation limits
export const checkBrandLimits = async (
  req: SubscriptionRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.subscription) {
      throw new CustomError('Active subscription required', 402)
    }

    const plan = SUBSCRIPTION_PLANS[req.subscription.plan]
    const userId = req.user!.id

    if (!plan) {
      throw new CustomError('Invalid subscription plan', 400)
    }

    // Check brand limit
    if (plan.features.maxBrands !== -1) {
      const brandCount = await prisma.userTenant.count({
        where: { userId }
      })

      if (brandCount >= plan.features.maxBrands) {
        throw new CustomError(`Brand limit reached. Maximum ${plan.features.maxBrands} brands allowed in ${plan.name} plan.`, 403)
      }
    }

    next()
  } catch (error) {
    next(error)
  }
}

// Updated usage limits middleware
export const checkUsageLimits = async (
  req: SubscriptionRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.subscription) {
      throw new CustomError('Active subscription required', 402)
    }

    const plan = SUBSCRIPTION_PLANS[req.subscription.plan]
    const userId = req.user!.id

    if (!plan) {
      throw new CustomError('Invalid subscription plan', 400)
    }

    // Get user's brands
    const userBrands = await prisma.userTenant.findMany({
      where: { userId },
      select: { tenantId: true }
    })

    const brandIds = userBrands.map(ut => ut.tenantId)

    // Use transaction for concurrency-safe checks
    await prisma.$transaction(async (tx: any) => {
      // Check staff limit across all brands
      if (plan.features.maxStaff !== -1) {
        const staffCount = await tx.staff.count({
          where: { tenantId: { in: brandIds } }
        })

        if (staffCount >= plan.features.maxStaff) {
          throw new CustomError(`Staff limit reached. Maximum ${plan.features.maxStaff} staff allowed in ${plan.name} plan.`, 403)
        }
      }

      // Check client limit across all brands
      if (plan.features.maxClients !== -1) {
        const clientCount = await tx.client.count({
          where: { tenantId: { in: brandIds } }
        })

        if (clientCount >= plan.features.maxClients) {
          throw new CustomError(`Client limit reached. Maximum ${plan.features.maxClients} clients allowed in ${plan.name} plan.`, 403)
        }
      }

      // Check service limit across all brands
      if (plan.features.maxServices !== -1) {
        const serviceCount = await tx.service.count({
          where: { tenantId: { in: brandIds } }
        })

        if (serviceCount >= plan.features.maxServices) {
          throw new CustomError(`Service limit reached. Maximum ${plan.features.maxServices} services allowed in ${plan.name} plan.`, 403)
        }
      }
    })

    next()
  } catch (error) {
    next(error)
  }
}

// Check if user has access to specific feature
export const requireFeature = (feature: string) => {
  return async (req: SubscriptionRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.subscription) {
        throw new CustomError('Active subscription required', 402)
      }

      const featureRequirement = FEATURE_REQUIREMENTS[feature as keyof typeof FEATURE_REQUIREMENTS]
      
      if (!featureRequirement) {
        throw new CustomError('Feature not found', 404)
      }

      const userPlan = req.subscription.plan
      const requiredPlan = featureRequirement.plan

      if (!planMeetsRequirement(userPlan, requiredPlan)) {
        const requiredPlanName = SUBSCRIPTION_PLANS[requiredPlan].name
        throw new CustomError(`This feature requires ${requiredPlanName} plan or higher`, 403)
      }

      next()
    } catch (error) {
      next(error)
    }
  }
}

// Get subscription info
export const getSubscriptionInfo = async (tenantId: string) => {
  const subscription = await prisma.subscription.findFirst({
    where: {
      tenantId,
      status: { in: ['active', 'trialing'] }
    },
    orderBy: [
      { currentPeriodEnd: 'desc' },
      { updatedAt: 'desc' }
    ]
  })

  if (!subscription) {
    return null
  }

  const plan = SUBSCRIPTION_PLANS[subscription.plan]
  if (!plan) {
    return null
  }

  const { isExpired, isTrialExpired, isInGracePeriod } = isSubscriptionExpired(
    subscription.currentPeriodEnd,
    subscription.trialEnd,
    subscription.status
  )

  return {
    id: subscription.id,
    plan: subscription.plan,
    planName: plan.name,
    status: subscription.status,
    currentPeriodEnd: subscription.currentPeriodEnd,
    trialEnd: subscription.trialEnd,
    isExpired,
    isTrialExpired,
    isInGracePeriod,
    features: plan.features,
    price: plan.price
  }
}

// Check if subscription allows specific action
export const canUseFeature = (subscription: any, feature: string): boolean => {
  if (!subscription) return false

  const featureRequirement = FEATURE_REQUIREMENTS[feature as keyof typeof FEATURE_REQUIREMENTS]
  if (!featureRequirement) return false

  return planMeetsRequirement(subscription.plan, featureRequirement.plan)
}

// Middleware to check specific plan
export const requirePlan = (requiredPlan: Plan) => {
  return async (req: SubscriptionRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.subscription) {
        throw new CustomError('Active subscription required', 402)
      }

      if (!planMeetsRequirement(req.subscription.plan, requiredPlan)) {
        const requiredPlanConfig = SUBSCRIPTION_PLANS[requiredPlan]
        if (!requiredPlanConfig) {
          throw new CustomError('Invalid plan configuration', 500)
        }
        const requiredPlanName = requiredPlanConfig.name
        throw new CustomError(`This feature requires ${requiredPlanName} plan or higher`, 403)
      }

      next()
    } catch (error) {
      next(error)
    }
  }
}

// Export constants for external use
export { SUBSCRIPTION_PLANS, FEATURE_REQUIREMENTS, PLAN_HIERARCHY, GRACE_PERIOD_DAYS }
