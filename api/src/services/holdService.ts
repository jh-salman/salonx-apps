import { PrismaClient } from '@prisma/client'
import { CustomError } from '../middleware/errorHandler'
import { RedisService } from '../config/redis'

const prisma = new PrismaClient()

export interface CreateHoldData {
  serviceId: string
  staffId?: string
  clientEmail: string
  clientPhone: string
  clientName: string
  startAt: Date
  endAt: Date
  expiresAt?: Date
}

export interface ExtendHoldData {
  extensionMinutes?: number
}

export class HoldService {
  // Create a hold
  static async createHold(tenantId: string, data: CreateHoldData) {
    const { serviceId, staffId, clientEmail, clientPhone, clientName, startAt, endAt } = data

    // Check for conflicts
    const conflict = await prisma.appointment.findFirst({
      where: {
        tenantId,
        staffId: staffId || undefined,
        startAt: { lt: endAt },
        endAt: { gt: startAt },
        status: { not: 'canceled' }
      }
    })

    if (conflict) {
      throw new CustomError('Time slot is already booked', 409)
    }

    // Check for existing holds
    const existingHold = await prisma.hold.findFirst({
      where: {
        tenantId,
        serviceId,
        staffId: staffId || null,
        startAt: { lt: endAt },
        endAt: { gt: startAt },
        status: 'active'
      }
    })

    if (existingHold) {
      throw new CustomError('Time slot is already held', 409)
    }

    // Set default expiration (3 minutes from now)
    const expiresAt = data.expiresAt || new Date(Date.now() + 3 * 60 * 1000)

    // Create hold
    const hold = await prisma.hold.create({
      data: {
        tenantId,
        serviceId,
        staffId,
        clientEmail,
        clientPhone,
        clientName,
        startAt,
        endAt,
        expiresAt,
        status: 'active',
        extensionCount: 0,
        maxExtensions: 2
      },
      include: {
        service: {
          include: {
            category: true
          }
        },
        staff: true,
        tenant: true
      }
    })

    // Cache hold in Redis with TTL
    const ttlSeconds = Math.floor((expiresAt.getTime() - Date.now()) / 1000)
    await RedisService.setHold(tenantId, hold.id, hold, ttlSeconds)

    return hold
  }

  // Get holds for a tenant
  static async getHolds(tenantId: string, filters: any = {}) {
    const {
      startDate,
      endDate,
      staffId,
      serviceId,
      status,
      page = 1,
      limit = 50
    } = filters

    const where: any = {
      tenantId
    }

    if (startDate && endDate) {
      where.startAt = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      }
    }

    if (staffId) where.staffId = staffId
    if (serviceId) where.serviceId = serviceId
    if (status) where.status = status

    const holds = await prisma.hold.findMany({
      where,
      include: {
        service: {
          include: {
            category: true
          }
        },
        staff: true,
        tenant: true
      },
      orderBy: { startAt: 'asc' },
      skip: (page - 1) * limit,
      take: limit
    })

    const total = await prisma.hold.count({ where })

    return {
      holds,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }
  }

  // Get hold by ID
  static async getHoldById(holdId: string, tenantId: string) {
    // Try to get from cache first
    const cached = await RedisService.getHold(tenantId, holdId)
    if (cached) {
      return cached
    }

    const hold = await prisma.hold.findFirst({
      where: {
        id: holdId,
        tenantId
      },
      include: {
        service: {
          include: {
            category: true
          }
        },
        staff: true,
        tenant: true
      }
    })

    if (!hold) {
      throw new CustomError('Hold not found', 404)
    }

    return hold
  }

  // Extend hold
  static async extendHold(holdId: string, tenantId: string, data: ExtendHoldData) {
    const hold = await this.getHoldById(holdId, tenantId)

    if (hold.status !== 'active') {
      throw new CustomError('Hold is not active', 400)
    }

    if (hold.extensionCount >= hold.maxExtensions) {
      throw new CustomError('Maximum extensions reached', 400)
    }

    const extensionMinutes = data.extensionMinutes || 3 // Default 3 minutes
    const newExpiresAt = new Date(hold.expiresAt.getTime() + extensionMinutes * 60 * 1000)

    const updatedHold = await prisma.hold.update({
      where: { id: holdId },
      data: {
        expiresAt: newExpiresAt,
        extensionCount: hold.extensionCount + 1
      },
      include: {
        service: {
          include: {
            category: true
          }
        },
        staff: true,
        tenant: true
      }
    })

    // Update cache with new TTL
    const ttlSeconds = Math.floor((newExpiresAt.getTime() - Date.now()) / 1000)
    await RedisService.setHold(tenantId, holdId, updatedHold, ttlSeconds)

    return updatedHold
  }

  // Confirm hold (convert to appointment)
  static async confirmHold(holdId: string, tenantId: string, appointmentData: any) {
    const hold = await this.getHoldById(holdId, tenantId)

    if (hold.status !== 'active') {
      throw new CustomError('Hold is not active', 400)
    }

    if (hold.expiresAt < new Date()) {
      throw new CustomError('Hold has expired', 400)
    }

    // Create appointment
    const appointment = await prisma.appointment.create({
      data: {
        tenantId: hold.tenantId,
        clientId: appointmentData.clientId,
        serviceId: hold.serviceId,
        staffId: hold.staffId || appointmentData.staffId,
        startAt: hold.startAt,
        endAt: hold.endAt,
        status: 'scheduled',
        depositPaidCents: appointmentData.depositPaidCents,
        timerStatus: 'not_started'
      },
      include: {
        client: true,
        service: {
          include: {
            category: true
          }
        },
        staff: true,
        tenant: true
      }
    })

    // Update hold status
    await prisma.hold.update({
      where: { id: holdId },
      data: { status: 'confirmed' }
    })

    // Clear hold cache
    await RedisService.deleteHold(tenantId, holdId)

    return appointment
  }

  // Cancel hold
  static async cancelHold(holdId: string, tenantId: string) {
    const hold = await this.getHoldById(holdId, tenantId)

    if (hold.status !== 'active') {
      throw new CustomError('Hold is not active', 400)
    }

    const updatedHold = await prisma.hold.update({
      where: { id: holdId },
      data: { status: 'canceled' },
      include: {
        service: {
          include: {
            category: true
          }
        },
        staff: true,
        tenant: true
      }
    })

    // Clear hold cache
    await RedisService.deleteHold(tenantId, holdId)

    return updatedHold
  }

  // Clean up expired holds
  static async cleanupExpiredHolds() {
    const expiredHolds = await prisma.hold.findMany({
      where: {
        status: 'active',
        expiresAt: { lt: new Date() }
      }
    })

    for (const hold of expiredHolds) {
      await prisma.hold.update({
        where: { id: hold.id },
        data: { status: 'expired' }
      })

      // Clear from cache
      await RedisService.deleteHold(hold.tenantId, hold.id)
    }

    return { cleaned: expiredHolds.length }
  }

  // Get hold statistics
  static async getHoldStats(tenantId: string, startDate: Date, endDate: Date) {
    const holds = await prisma.hold.findMany({
      where: {
        tenantId,
        createdAt: {
          gte: startDate,
          lte: endDate
        }
      }
    })

    const stats = {
      total: holds.length,
      active: holds.filter(h => h.status === 'active').length,
      confirmed: holds.filter(h => h.status === 'confirmed').length,
      expired: holds.filter(h => h.status === 'expired').length,
      canceled: holds.filter(h => h.status === 'canceled').length,
      totalExtensions: holds.reduce((sum, h) => sum + h.extensionCount, 0),
      averageExtensions: holds.length > 0 ? holds.reduce((sum, h) => sum + h.extensionCount, 0) / holds.length : 0
    }

    return stats
  }
}
