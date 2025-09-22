import { PrismaClient } from '@prisma/client'
import { CustomError } from '../middleware/errorHandler'
import { HoldService } from './holdService'
import { WaitlistService } from './waitlistService'
import { PaymentService } from './paymentService'

const prisma = new PrismaClient()

export interface PublicBookingData {
  serviceId: string
  staffId?: string
  clientName: string
  clientEmail: string
  clientPhone: string
  startAt: Date
  endAt: Date
  depositPaidCents?: number
  paymentMethod: 'stripe' | 'swipe' | 'cash'
}

export interface PublicHoldData {
  serviceId: string
  staffId?: string
  clientName: string
  clientEmail: string
  clientPhone: string
  startAt: Date
  endAt: Date
}

export interface PublicWaitlistData {
  serviceId: string
  staffId?: string
  clientName: string
  clientEmail: string
  clientPhone: string
  preferredDate: Date
  preferredTime: string
  flexibleDays?: number
  autoAccept?: boolean
}

export class PublicBookingService {
  // Get public services for a tenant
  static async getPublicServices(tenantDomain: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { domain: tenantDomain },
      include: {
        services: {
          where: { active: true },
          include: {
            category: true,
            staffs: {
              include: {
                staff: true
              }
            }
          }
        }
      }
    })

    if (!tenant) {
      throw new CustomError('Salon not found', 404)
    }

    return {
      tenant: {
        id: tenant.id,
        name: tenant.name,
        timezone: tenant.timezone,
        businessHours: tenant.businessHours
      },
      services: tenant.services
    }
  }

  // Get public availability
  static async getPublicAvailability(tenantDomain: string, serviceId: string, date: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { domain: tenantDomain }
    })

    if (!tenant) {
      throw new CustomError('Salon not found', 404)
    }

    const service = await prisma.service.findFirst({
      where: {
        id: serviceId,
        tenantId: tenant.id,
        active: true
      },
      include: {
        staffs: {
          include: {
            staff: true
          }
        }
      }
    })

    if (!service) {
      throw new CustomError('Service not found', 404)
    }

    const startOfDay = new Date(date)
    const endOfDay = new Date(date)
    endOfDay.setHours(23, 59, 59, 999)

    // Get existing appointments
    const appointments = await prisma.appointment.findMany({
      where: {
        tenantId: tenant.id,
        serviceId,
        startAt: { gte: startOfDay, lte: endOfDay },
        status: { not: 'canceled' }
      },
      select: {
        startAt: true,
        endAt: true,
        staffId: true,
        status: true,
        isParked: true
      }
    })

    // Get active holds
    const holds = await prisma.hold.findMany({
      where: {
        tenantId: tenant.id,
        serviceId,
        startAt: { gte: startOfDay, lte: endOfDay },
        status: 'active'
      },
      select: {
        startAt: true,
        endAt: true,
        staffId: true
      }
    })

    // Generate availability for each staff member
    const availability = []
    const staffMembers = service.staffs.map(s => s.staff)

    for (const staff of staffMembers) {
      const staffAppointments = appointments.filter(apt => apt.staffId === staff.id)
      const staffHolds = holds.filter(hold => hold.staffId === staff.id)

      // Generate time slots (9 AM to 6 PM, 30-minute intervals)
      const timeSlots = []
      const startHour = 9
      const endHour = 18

      for (let hour = startHour; hour < endHour; hour++) {
        for (let minute = 0; minute < 60; minute += 30) {
          const slotStart = new Date(startOfDay)
          slotStart.setHours(hour, minute, 0, 0)
          
          const slotEnd = new Date(slotStart)
          slotEnd.setMinutes(slotEnd.getMinutes() + service.durationMin)

          const isBooked = staffAppointments.some(apt => 
            apt.startAt < slotEnd && apt.endAt > slotStart
          )

          const isHeld = staffHolds.some(hold => 
            hold.startAt < slotEnd && hold.endAt > slotStart
          )

          const appointment = staffAppointments.find(apt => 
            apt.startAt < slotEnd && apt.endAt > slotStart
          )

          timeSlots.push({
            start: slotStart,
            end: slotEnd,
            available: !isBooked && !isHeld,
            isHeld,
            appointment: appointment ? {
              status: appointment.status,
              isParked: appointment.isParked
            } : null
          })
        }
      }

      availability.push({
        staffId: staff.id,
        staffName: staff.name,
        timeSlots
      })
    }

    return {
      service: {
        id: service.id,
        name: service.name,
        durationMin: service.durationMin,
        priceCents: service.priceCents,
        depositRequired: service.depositRequired,
        depositCents: service.depositCents
      },
      date,
      availability
    }
  }

  // Create public booking
  static async createPublicBooking(tenantDomain: string, data: PublicBookingData) {
    const tenant = await prisma.tenant.findUnique({
      where: { domain: tenantDomain }
    })

    if (!tenant) {
      throw new CustomError('Salon not found', 404)
    }

    // Check for conflicts
    const conflict = await prisma.appointment.findFirst({
      where: {
        tenantId: tenant.id,
        staffId: data.staffId,
        startAt: { lt: data.endAt },
        endAt: { gt: data.startAt },
        status: { not: 'canceled' }
      }
    })

    if (conflict) {
      throw new CustomError('Time slot is no longer available', 409)
    }

    // Check for active holds
    const hold = await prisma.hold.findFirst({
      where: {
        tenantId: tenant.id,
        staffId: data.staffId,
        startAt: { lt: data.endAt },
        endAt: { gt: data.startAt },
        status: 'active'
      }
    })

    if (hold) {
      throw new CustomError('Time slot is currently held', 409)
    }

    // Find or create client
    let client = await prisma.client.findFirst({
      where: {
        tenantId: tenant.id,
        email: data.clientEmail
      }
    })

    if (!client) {
      client = await prisma.client.create({
        data: {
          tenantId: tenant.id,
          name: data.clientName,
          email: data.clientEmail,
          phone: data.clientPhone
        }
      })
    }

    // Create order
    const order = await prisma.order.create({
      data: {
        tenantId: tenant.id,
        clientId: client.id,
        staffId: data.staffId,
        status: 'pending',
        subtotalCents: data.depositPaidCents || 0,
        totalCents: data.depositPaidCents || 0,
        createdByUserId: 'public' // Special identifier for public bookings
      }
    })

    // Create order item
    await prisma.orderItem.create({
      data: {
        tenantId: tenant.id,
        orderId: order.id,
        itemType: 'service',
        serviceId: data.serviceId,
        qty: 1,
        unitPriceCents: data.depositPaidCents || 0,
        totalCents: data.depositPaidCents || 0,
        staffId: data.staffId
      }
    })

    // Process payment if deposit is required
    let payment = null
    if (data.depositPaidCents && data.depositPaidCents > 0) {
      const paymentResult = await PaymentService.createPaymentIntent(tenant.id, {
        orderId: order.id,
        amountCents: data.depositPaidCents,
        method: data.paymentMethod,
        clientId: client.id
      })

      payment = await PaymentService.confirmPayment(paymentResult.paymentId, tenant.id)
    }

    // Create appointment
    const appointment = await prisma.appointment.create({
      data: {
        tenantId: tenant.id,
        clientId: client.id,
        serviceId: data.serviceId,
        staffId: data.staffId!,
        startAt: data.startAt,
        endAt: data.endAt,
        status: 'scheduled',
        depositPaidCents: data.depositPaidCents,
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

    return {
      appointment,
      client,
      order,
      payment
    }
  }

  // Create public hold
  static async createPublicHold(tenantDomain: string, data: PublicHoldData) {
    const tenant = await prisma.tenant.findUnique({
      where: { domain: tenantDomain }
    })

    if (!tenant) {
      throw new CustomError('Salon not found', 404)
    }

    return await HoldService.createHold(tenant.id, data)
  }

  // Add to public waitlist
  static async addToPublicWaitlist(tenantDomain: string, data: PublicWaitlistData) {
    const tenant = await prisma.tenant.findUnique({
      where: { domain: tenantDomain }
    })

    if (!tenant) {
      throw new CustomError('Salon not found', 404)
    }

    return await WaitlistService.addToWaitlist(tenant.id, data)
  }

  // Get public booking by ID
  static async getPublicBooking(tenantDomain: string, bookingId: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { domain: tenantDomain }
    })

    if (!tenant) {
      throw new CustomError('Salon not found', 404)
    }

    const appointment = await prisma.appointment.findFirst({
      where: {
        id: bookingId,
        tenantId: tenant.id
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

    if (!appointment) {
      throw new CustomError('Booking not found', 404)
    }

    return appointment
  }

  // Cancel public booking
  static async cancelPublicBooking(tenantDomain: string, bookingId: string, reason?: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { domain: tenantDomain }
    })

    if (!tenant) {
      throw new CustomError('Salon not found', 404)
    }

    const appointment = await prisma.appointment.findFirst({
      where: {
        id: bookingId,
        tenantId: tenant.id
      }
    })

    if (!appointment) {
      throw new CustomError('Booking not found', 404)
    }

    if (appointment.status === 'canceled') {
      throw new CustomError('Booking is already canceled', 400)
    }

    if (appointment.status === 'completed') {
      throw new CustomError('Cannot cancel completed booking', 400)
    }

    const updatedAppointment = await prisma.appointment.update({
      where: { id: bookingId },
      data: { status: 'canceled' },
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

    return updatedAppointment
  }

  // Get public booking statistics
  static async getPublicBookingStats(tenantDomain: string, startDate: Date, endDate: Date) {
    const tenant = await prisma.tenant.findUnique({
      where: { domain: tenantDomain }
    })

    if (!tenant) {
      throw new CustomError('Salon not found', 404)
    }

    const appointments = await prisma.appointment.findMany({
      where: {
        tenantId: tenant.id,
        createdAt: {
          gte: startDate,
          lte: endDate
        }
      }
    })

    const stats = {
      totalBookings: appointments.length,
      completed: appointments.filter(a => a.status === 'completed').length,
      canceled: appointments.filter(a => a.status === 'canceled').length,
      noShow: appointments.filter(a => a.status === 'no_show').length,
      totalRevenue: appointments
        .filter(a => a.status === 'completed')
        .reduce((sum, a) => sum + (a.depositPaidCents || 0), 0)
    }

    return stats
  }
}
