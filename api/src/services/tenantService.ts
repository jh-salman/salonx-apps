import { PrismaClient } from '@prisma/client'
import { CustomError } from '../middleware/errorHandler'

const prisma = new PrismaClient()

export interface CreateTenantData {
  name: string
  domain: string
  address: string
  phone: string
  email: string
  website?: string
  timezone: string
  currency: string
}

export interface UpdateTenantData {
  name?: string
  address?: string
  phone?: string
  email?: string
  website?: string
  timezone?: string
  currency?: string
  businessHours?: any
  policies?: any
}

export class TenantService {
  // Create new tenant
  static async createTenant(userId: string, data: CreateTenantData) {
    const { name, domain, address, phone, email, website, timezone, currency } = data

    // Check if domain is already taken
    const existingTenant = await prisma.tenant.findUnique({
      where: { domain: `${domain}.salonx.com` }
    })

    if (existingTenant) {
      throw new CustomError('Domain is already taken', 409)
    }

    // Create tenant
    const tenant = await prisma.tenant.create({
      data: {
        name,
        domain: `${domain}.salonx.com`,
        timezone,
        businessHours: {
          monday: ['09:00-17:00'],
          tuesday: ['09:00-17:00'],
          wednesday: ['09:00-17:00'],
          thursday: ['09:00-17:00'],
          friday: ['09:00-17:00'],
          saturday: ['10:00-16:00'],
          sunday: []
        },
        policies: {
          cancellation: '24h notice required',
          deposit: '50% for premium services',
          noShow: 'Full charge after 2 no-shows'
        }
      }
    })

    // Create user-tenant membership
    await prisma.userTenant.create({
      data: {
        userId,
        tenantId: tenant.id,
        role: 'Owner',
        isDefault: true
      }
    })

    // Create default subscription
    await prisma.subscription.create({
      data: {
        tenantId: tenant.id,
        plan: 'basic',
        status: 'trialing',
        trialEnd: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
      }
    })

    return tenant
  }

  // Get tenant by ID
  static async getTenantById(tenantId: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        memberships: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true
              }
            }
          }
        },
        subscriptions: {
          where: { status: 'active' },
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    })

    if (!tenant) {
      throw new CustomError('Tenant not found', 404)
    }

    return tenant
  }

  // Update tenant
  static async updateTenant(tenantId: string, data: UpdateTenantData) {
    const tenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        ...data,
        updatedAt: new Date()
      }
    })

    return tenant
  }

  // Get user's tenants
  static async getUserTenants(userId: string) {
    const memberships = await prisma.userTenant.findMany({
      where: { userId },
      include: {
        tenant: {
          include: {
            memberships: true,
            staffs: true,
            services: true,
            serviceCategories: true,
            clients: true,
            colorSchema: true,
            staffInvitations: true,
            otpRecords: true
          }
        }
      },
      orderBy: [
        { isDefault: 'desc' },
        { createdAt: 'asc' }
      ]
    })

    return memberships.map(membership => ({
      ...membership.tenant,
      role: membership.role,
      isDefault: membership.isDefault,
      subscription: null
    }))
  }

  // Switch user's default tenant
  static async switchDefaultTenant(userId: string, tenantId: string) {
    // First, unset all default flags for this user
    await prisma.userTenant.updateMany({
      where: { userId },
      data: { isDefault: false }
    })

    // Set the new default tenant
    await prisma.userTenant.updateMany({
      where: { 
        userId,
        tenantId 
      },
      data: { isDefault: true }
    })

    return { success: true }
  }
}
