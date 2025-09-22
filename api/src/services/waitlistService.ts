import { PrismaClient } from '@prisma/client'
import { CustomError } from '../middleware/errorHandler'
import { RedisService } from '../config/redis'

const prisma = new PrismaClient()

export interface CreateWaitlistData {
  serviceId: string
  staffId?: string
  clientEmail: string
  clientPhone: string
  clientName: string
  preferredDate: Date
  preferredTime: string
  flexibleDays?: number
  autoAccept?: boolean
  maxOffers?: number
  metadata?: any
}

export interface UpdateWaitlistData {
  status?: 'waiting' | 'offered' | 'accepted' | 'expired' | 'canceled'
  metadata?: any
}

export class WaitlistService {
  // Add client to waitlist
  static async addToWaitlist(tenantId: string, data: CreateWaitlistData) {
    const {
      serviceId,
      staffId,
      clientEmail,
      clientPhone,
      clientName,
      preferredDate,
      preferredTime,
      flexibleDays = 7,
      autoAccept = false,
      maxOffers = 3,
      metadata
    } = data

    // Check if client is already on waitlist for this service
    const existingEntry = await prisma.waitlist.findFirst({
      where: {
        tenantId,
        serviceId,
        staffId: staffId || null,
        clientEmail,
        status: { in: ['waiting', 'offered'] }
      }
    })

    if (existingEntry) {
      throw new CustomError('Client is already on waitlist for this service', 409)
    }

    // Create waitlist entry
    const waitlistEntry = await prisma.waitlist.create({
      data: {
        tenantId,
        serviceId,
        staffId,
        clientEmail,
        clientPhone,
        clientName,
        preferredDate,
        preferredTime,
        flexibleDays,
        autoAccept,
        maxOffers,
        status: 'waiting',
        metadata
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

    // Add to Redis waitlist
    await RedisService.addToWaitlist(tenantId, serviceId, waitlistEntry)

    return waitlistEntry
  }

  // Get waitlist for a tenant
  static async getWaitlist(tenantId: string, filters: any = {}) {
    const {
      serviceId,
      staffId,
      status,
      page = 1,
      limit = 50
    } = filters

    const where: any = {
      tenantId
    }

    if (serviceId) where.serviceId = serviceId
    if (staffId) where.staffId = staffId
    if (status) where.status = status

    const waitlist = await prisma.waitlist.findMany({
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
      orderBy: { createdAt: 'asc' },
      skip: (page - 1) * limit,
      take: limit
    })

    const total = await prisma.waitlist.count({ where })

    return {
      waitlist,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }
  }

  // Get waitlist entry by ID
  static async getWaitlistById(waitlistId: string, tenantId: string) {
    const waitlistEntry = await prisma.waitlist.findFirst({
      where: {
        id: waitlistId,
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

    if (!waitlistEntry) {
      throw new CustomError('Waitlist entry not found', 404)
    }

    return waitlistEntry
  }

  // Update waitlist entry
  static async updateWaitlist(waitlistId: string, tenantId: string, data: UpdateWaitlistData) {
    const waitlistEntry = await this.getWaitlistById(waitlistId, tenantId)

    const updatedEntry = await prisma.waitlist.update({
      where: { id: waitlistId },
      data,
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

    // Update Redis cache
    if (data.status) {
      await RedisService.removeFromWaitlist(tenantId, waitlistEntry.serviceId, waitlistId)
      if (data.status === 'waiting' || data.status === 'offered') {
        await RedisService.addToWaitlist(tenantId, waitlistEntry.serviceId, updatedEntry)
      }
    }

    return updatedEntry
  }

  // Offer appointment to waitlist client
  static async offerAppointment(waitlistId: string, tenantId: string, appointmentData: any) {
    const waitlistEntry = await this.getWaitlistById(waitlistId, tenantId)

    if (waitlistEntry.status !== 'waiting') {
      throw new CustomError('Waitlist entry is not in waiting status', 400)
    }

    // Set expiration for the offer (24 hours)
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)

    const updatedEntry = await prisma.waitlist.update({
      where: { id: waitlistId },
      data: {
        status: 'offered',
        offeredAt: new Date(),
        expiresAt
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

    // Update Redis cache
    await RedisService.removeFromWaitlist(tenantId, waitlistEntry.serviceId, waitlistId)
    await RedisService.addToWaitlist(tenantId, waitlistEntry.serviceId, updatedEntry)

    return updatedEntry
  }

  // Accept waitlist offer
  static async acceptOffer(waitlistId: string, tenantId: string, appointmentData: any) {
    const waitlistEntry = await this.getWaitlistById(waitlistId, tenantId)

    if (waitlistEntry.status !== 'offered') {
      throw new CustomError('Waitlist entry is not offered', 400)
    }

    if (waitlistEntry.expiresAt && waitlistEntry.expiresAt < new Date()) {
      throw new CustomError('Waitlist offer has expired', 400)
    }

    // Create appointment
    const appointment = await prisma.appointment.create({
      data: {
        tenantId: waitlistEntry.tenantId,
        clientId: appointmentData.clientId,
        serviceId: waitlistEntry.serviceId,
        staffId: waitlistEntry.staffId || appointmentData.staffId,
        startAt: appointmentData.startAt,
        endAt: appointmentData.endAt,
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

    // Update waitlist entry
    await prisma.waitlist.update({
      where: { id: waitlistId },
      data: {
        status: 'accepted',
        acceptedAt: new Date()
      }
    })

    // Remove from Redis waitlist
    await RedisService.removeFromWaitlist(tenantId, waitlistEntry.serviceId, waitlistId)

    return appointment
  }

  // Cancel waitlist entry
  static async cancelWaitlist(waitlistId: string, tenantId: string) {
    const waitlistEntry = await this.getWaitlistById(waitlistId, tenantId)

    if (waitlistEntry.status === 'accepted') {
      throw new CustomError('Cannot cancel accepted waitlist entry', 400)
    }

    const updatedEntry = await prisma.waitlist.update({
      where: { id: waitlistId },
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

    // Remove from Redis waitlist
    await RedisService.removeFromWaitlist(tenantId, waitlistEntry.serviceId, waitlistId)

    return updatedEntry
  }

  // Auto-match waitlist with available slots
  static async autoMatchWaitlist(tenantId: string, serviceId: string, availableSlots: any[]) {
    // Get waiting clients for this service
    const waitingClients = await prisma.waitlist.findMany({
      where: {
        tenantId,
        serviceId,
        status: 'waiting',
        autoAccept: true
      },
      include: {
        service: true
      },
      orderBy: { createdAt: 'asc' }
    })

    const matches = []

    for (const slot of availableSlots) {
      for (const client of waitingClients) {
        // Check if slot matches client preferences
        const slotDate = new Date(slot.start)
        const preferredDate = new Date(client.preferredDate)
        const daysDiff = Math.abs((slotDate.getTime() - preferredDate.getTime()) / (1000 * 60 * 60 * 24))

        if (daysDiff <= client.flexibleDays) {
          // Check if time matches (within 1 hour)
          const slotTime = slotDate.getHours() * 60 + slotDate.getMinutes()
          const [preferredHour, preferredMinute] = client.preferredTime.split(':').map(Number)
          const preferredTime = preferredHour * 60 + preferredMinute
          const timeDiff = Math.abs(slotTime - preferredTime)

          if (timeDiff <= 60) { // Within 1 hour
            matches.push({
              waitlistId: client.id,
              client: client,
              slot: slot
            })
            break // Move to next slot
          }
        }
      }
    }

    return matches
  }

  // Clean up expired offers
  static async cleanupExpiredOffers() {
    const expiredOffers = await prisma.waitlist.findMany({
      where: {
        status: 'offered',
        expiresAt: { lt: new Date() }
      }
    })

    for (const offer of expiredOffers) {
      await prisma.waitlist.update({
        where: { id: offer.id },
        data: { status: 'expired' }
      })

      // Remove from Redis
      await RedisService.removeFromWaitlist(offer.tenantId, offer.serviceId, offer.id)
    }

    return { cleaned: expiredOffers.length }
  }

  // Get waitlist statistics
  static async getWaitlistStats(tenantId: string, startDate: Date, endDate: Date) {
    const waitlistEntries = await prisma.waitlist.findMany({
      where: {
        tenantId,
        createdAt: {
          gte: startDate,
          lte: endDate
        }
      }
    })

    const stats = {
      total: waitlistEntries.length,
      waiting: waitlistEntries.filter(w => w.status === 'waiting').length,
      offered: waitlistEntries.filter(w => w.status === 'offered').length,
      accepted: waitlistEntries.filter(w => w.status === 'accepted').length,
      expired: waitlistEntries.filter(w => w.status === 'expired').length,
      canceled: waitlistEntries.filter(w => w.status === 'canceled').length,
      conversionRate: waitlistEntries.length > 0 
        ? (waitlistEntries.filter(w => w.status === 'accepted').length / waitlistEntries.length) * 100 
        : 0
    }

    return stats
  }
}
