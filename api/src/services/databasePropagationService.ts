import { PrismaClient } from '@prisma/client'
import { RealtimeData, Analytics, TimerHistory, DeviceActivity, NotificationLog } from '../config/mongodb'
import { RedisService } from '../config/redis'
import { logger } from '../middleware/requestLogger'

const prisma = new PrismaClient()

export interface PropagationEvent {
  tenantId: string
  entityType: 'appointment' | 'client' | 'staff' | 'service' | 'payment' | 'subscription' | 'hold' | 'waitlist'
  entityId: string
  action: 'create' | 'update' | 'delete'
  data: any
  timestamp: Date
  userId?: string
}

export class DatabasePropagationService {
  // Propagate data changes across all databases
  static async propagateChange(event: PropagationEvent) {
    try {
      console.log(`🔄 Propagating ${event.action} for ${event.entityType}:${event.entityId}`)
      
      // 1. Update PostgreSQL (Primary database)
      await this.updatePostgreSQL(event)
      
      // 2. Update MongoDB (Analytics & Real-time data)
      await this.updateMongoDB(event)
      
      // 3. Update Redis (Cache & Real-time)
      await this.updateRedis(event)
      
      // 4. Log the propagation
      await this.logPropagation(event)
      
      console.log(`✅ Successfully propagated ${event.action} for ${event.entityType}:${event.entityId}`)
      
    } catch (error) {
      console.error(`❌ Failed to propagate ${event.action} for ${event.entityType}:${event.entityId}:`, error)
      logger.error('Database propagation failed', {
        event,
        error: error.message,
        timestamp: new Date().toISOString()
      })
      throw error
    }
  }

  // Update PostgreSQL (Primary database)
  private static async updatePostgreSQL(event: PropagationEvent) {
    try {
      switch (event.entityType) {
        case 'appointment':
          await this.handleAppointmentPostgreSQL(event)
          break
        case 'client':
          await this.handleClientPostgreSQL(event)
          break
        case 'staff':
          await this.handleStaffPostgreSQL(event)
          break
        case 'service':
          await this.handleServicePostgreSQL(event)
          break
        case 'payment':
          await this.handlePaymentPostgreSQL(event)
          break
        case 'subscription':
          await this.handleSubscriptionPostgreSQL(event)
          break
        case 'hold':
          await this.handleHoldPostgreSQL(event)
          break
        case 'waitlist':
          await this.handleWaitlistPostgreSQL(event)
          break
      }
    } catch (error) {
      console.error('PostgreSQL update failed:', error)
      throw error
    }
  }

  // Update MongoDB (Analytics & Real-time data)
  private static async updateMongoDB(event: PropagationEvent) {
    try {
      // Store real-time data
      await RealtimeData.create({
        tenantId: event.tenantId,
        eventType: `${event.entityType}_${event.action}`,
        entityId: event.entityId,
        data: event.data,
        timestamp: event.timestamp
      })

      // Update analytics if applicable
      if (event.entityType === 'appointment' && event.action === 'create') {
        await this.updateAppointmentAnalytics(event)
      }

      if (event.entityType === 'payment' && event.action === 'create') {
        await this.updatePaymentAnalytics(event)
      }

      // Update timer history if applicable
      if (event.entityType === 'appointment' && event.data.timerStatus) {
        await this.updateTimerHistory(event)
      }

    } catch (error) {
      console.error('MongoDB update failed:', error)
      throw error
    }
  }

  // Update Redis (Cache & Real-time)
  private static async updateRedis(event: PropagationEvent) {
    try {
      switch (event.entityType) {
        case 'appointment':
          await this.handleAppointmentRedis(event)
          break
        case 'client':
          await this.handleClientRedis(event)
          break
        case 'staff':
          await this.handleStaffRedis(event)
          break
        case 'service':
          await this.handleServiceRedis(event)
          break
        case 'payment':
          await this.handlePaymentRedis(event)
          break
        case 'subscription':
          await this.handleSubscriptionRedis(event)
          break
        case 'hold':
          await this.handleHoldRedis(event)
          break
        case 'waitlist':
          await this.handleWaitlistRedis(event)
          break
      }
    } catch (error) {
      console.error('Redis update failed:', error)
      throw error
    }
  }

  // PostgreSQL handlers
  private static async handleAppointmentPostgreSQL(event: PropagationEvent) {
    if (event.action === 'create') {
      // Appointment already created in PostgreSQL
      return
    } else if (event.action === 'update') {
      await prisma.appointment.update({
        where: { id: event.entityId },
        data: event.data
      })
    } else if (event.action === 'delete') {
      await prisma.appointment.delete({
        where: { id: event.entityId }
      })
    }
  }

  private static async handleClientPostgreSQL(event: PropagationEvent) {
    if (event.action === 'create') {
      return
    } else if (event.action === 'update') {
      await prisma.client.update({
        where: { id: event.entityId },
        data: event.data
      })
    } else if (event.action === 'delete') {
      await prisma.client.delete({
        where: { id: event.entityId }
      })
    }
  }

  private static async handleStaffPostgreSQL(event: PropagationEvent) {
    if (event.action === 'create') {
      return
    } else if (event.action === 'update') {
      await prisma.staff.update({
        where: { id: event.entityId },
        data: event.data
      })
    } else if (event.action === 'delete') {
      await prisma.staff.delete({
        where: { id: event.entityId }
      })
    }
  }

  private static async handleServicePostgreSQL(event: PropagationEvent) {
    if (event.action === 'create') {
      return
    } else if (event.action === 'update') {
      await prisma.service.update({
        where: { id: event.entityId },
        data: event.data
      })
    } else if (event.action === 'delete') {
      await prisma.service.delete({
        where: { id: event.entityId }
      })
    }
  }

  private static async handlePaymentPostgreSQL(event: PropagationEvent) {
    if (event.action === 'create') {
      return
    } else if (event.action === 'update') {
      await prisma.payment.update({
        where: { id: event.entityId },
        data: event.data
      })
    } else if (event.action === 'delete') {
      await prisma.payment.delete({
        where: { id: event.entityId }
      })
    }
  }

  private static async handleSubscriptionPostgreSQL(event: PropagationEvent) {
    if (event.action === 'create') {
      return
    } else if (event.action === 'update') {
      await prisma.subscription.update({
        where: { id: event.entityId },
        data: event.data
      })
    } else if (event.action === 'delete') {
      await prisma.subscription.delete({
        where: { id: event.entityId }
      })
    }
  }

  private static async handleHoldPostgreSQL(event: PropagationEvent) {
    if (event.action === 'create') {
      return
    } else if (event.action === 'update') {
      await prisma.hold.update({
        where: { id: event.entityId },
        data: event.data
      })
    } else if (event.action === 'delete') {
      await prisma.hold.delete({
        where: { id: event.entityId }
      })
    }
  }

  private static async handleWaitlistPostgreSQL(event: PropagationEvent) {
    if (event.action === 'create') {
      return
    } else if (event.action === 'update') {
      await prisma.waitlist.update({
        where: { id: event.entityId },
        data: event.data
      })
    } else if (event.action === 'delete') {
      await prisma.waitlist.delete({
        where: { id: event.entityId }
      })
    }
  }

  // MongoDB handlers
  private static async updateAppointmentAnalytics(event: PropagationEvent) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    await Analytics.findOneAndUpdate(
      { tenantId: event.tenantId, date: today },
      { $inc: { 'metrics.appointments': 1 } },
      { upsert: true, new: true }
    )
  }

  private static async updatePaymentAnalytics(event: PropagationEvent) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const amount = event.data.amount || 0
    await Analytics.findOneAndUpdate(
      { tenantId: event.tenantId, date: today },
      { $inc: { 'metrics.revenue': amount } },
      { upsert: true, new: true }
    )
  }

  private static async updateTimerHistory(event: PropagationEvent) {
    if (event.data.timerStatus === 'running') {
      await TimerHistory.create({
        tenantId: event.tenantId,
        appointmentId: event.entityId,
        staffId: event.data.staffId,
        clientId: event.data.clientId,
        startTime: new Date(),
        scheduledDuration: event.data.scheduledDuration,
        status: 'running'
      })
    } else if (event.data.timerStatus === 'completed') {
      await TimerHistory.findOneAndUpdate(
        { appointmentId: event.entityId, status: 'running' },
        {
          endTime: new Date(),
          actualDuration: event.data.actualDuration,
          status: 'completed'
        }
      )
    }
  }

  // Redis handlers
  private static async handleAppointmentRedis(event: PropagationEvent) {
    if (event.action === 'create' || event.action === 'update') {
      await RedisService.setAppointmentCache(event.tenantId, event.entityId, event.data, 300)
    } else if (event.action === 'delete') {
      await RedisService.deleteAppointmentCache(event.tenantId, event.entityId)
    }

    // Handle parking
    if (event.data.isParked) {
      await RedisService.setParkedAppointment(event.tenantId, event.entityId, event.data)
    } else {
      await RedisService.deleteParkedAppointment(event.tenantId, event.entityId)
    }

    // Handle timers
    if (event.data.timerStatus) {
      await RedisService.setActiveTimer(event.tenantId, event.entityId, event.data)
    } else {
      await RedisService.deleteActiveTimer(event.tenantId, event.entityId)
    }
  }

  private static async handleClientRedis(event: PropagationEvent) {
    const key = `client:${event.tenantId}:${event.entityId}`
    if (event.action === 'create' || event.action === 'update') {
      await RedisService.setSession(key, event.data, 3600)
    } else if (event.action === 'delete') {
      await RedisService.deleteSession(key)
    }
  }

  private static async handleStaffRedis(event: PropagationEvent) {
    const key = `staff:${event.tenantId}:${event.entityId}`
    if (event.action === 'create' || event.action === 'update') {
      await RedisService.setSession(key, event.data, 3600)
    } else if (event.action === 'delete') {
      await RedisService.deleteSession(key)
    }
  }

  private static async handleServiceRedis(event: PropagationEvent) {
    const key = `service:${event.tenantId}:${event.entityId}`
    if (event.action === 'create' || event.action === 'update') {
      await RedisService.setSession(key, event.data, 3600)
    } else if (event.action === 'delete') {
      await RedisService.deleteSession(key)
    }
  }

  private static async handlePaymentRedis(event: PropagationEvent) {
    const key = `payment:${event.tenantId}:${event.entityId}`
    if (event.action === 'create' || event.action === 'update') {
      await RedisService.setSession(key, event.data, 3600)
    } else if (event.action === 'delete') {
      await RedisService.deleteSession(key)
    }
  }

  private static async handleSubscriptionRedis(event: PropagationEvent) {
    const key = `subscription:${event.tenantId}:${event.entityId}`
    if (event.action === 'create' || event.action === 'update') {
      await RedisService.setSession(key, event.data, 3600)
    } else if (event.action === 'delete') {
      await RedisService.deleteSession(key)
    }
  }

  private static async handleHoldRedis(event: PropagationEvent) {
    if (event.action === 'create' || event.action === 'update') {
      await RedisService.setHold(event.tenantId, event.entityId, event.data, 180)
    } else if (event.action === 'delete') {
      await RedisService.deleteHold(event.tenantId, event.entityId)
    }
  }

  private static async handleWaitlistRedis(event: PropagationEvent) {
    if (event.action === 'create') {
      await RedisService.addToWaitlist(event.tenantId, event.data.serviceId, event.data)
    } else if (event.action === 'delete') {
      await RedisService.removeFromWaitlist(event.tenantId, event.data.serviceId, event.entityId)
    }
  }

  // Log propagation
  private static async logPropagation(event: PropagationEvent) {
    try {
      await NotificationLog.create({
        tenantId: event.tenantId,
        type: 'email', // Using as log type
        recipient: 'system',
        content: {
          event: event.entityType,
          action: event.action,
          entityId: event.entityId,
          timestamp: event.timestamp
        },
        status: 'delivered',
        sentAt: new Date()
      })
    } catch (error) {
      console.error('Failed to log propagation:', error)
    }
  }

  // Sync data between databases
  static async syncDatabases(tenantId: string) {
    try {
      console.log(`🔄 Starting database sync for tenant: ${tenantId}`)
      
      // 1. Sync appointments
      await this.syncAppointments(tenantId)
      
      // 2. Sync clients
      await this.syncClients(tenantId)
      
      // 3. Sync staff
      await this.syncStaff(tenantId)
      
      // 4. Sync services
      await this.syncServices(tenantId)
      
      // 5. Sync payments
      await this.syncPayments(tenantId)
      
      // 6. Sync subscriptions
      await this.syncSubscriptions(tenantId)
      
      console.log(`✅ Database sync completed for tenant: ${tenantId}`)
      
    } catch (error) {
      console.error(`❌ Database sync failed for tenant: ${tenantId}:`, error)
      throw error
    }
  }

  // Sync specific entities
  private static async syncAppointments(tenantId: string) {
    const appointments = await prisma.appointment.findMany({
      where: { tenantId },
      include: { client: true, staff: true, service: true }
    })

    for (const appointment of appointments) {
      await RedisService.setAppointmentCache(tenantId, appointment.id, appointment, 300)
      
      if (appointment.isParked) {
        await RedisService.setParkedAppointment(tenantId, appointment.id, appointment)
      }
      
      if (appointment.timerStatus && appointment.timerStatus !== 'not_started') {
        await RedisService.setActiveTimer(tenantId, appointment.id, appointment)
      }
    }
  }

  private static async syncClients(tenantId: string) {
    const clients = await prisma.client.findMany({
      where: { tenantId }
    })

    for (const client of clients) {
      const key = `client:${tenantId}:${client.id}`
      await RedisService.setSession(key, client, 3600)
    }
  }

  private static async syncStaff(tenantId: string) {
    const staff = await prisma.staff.findMany({
      where: { tenantId }
    })

    for (const staffMember of staff) {
      const key = `staff:${tenantId}:${staffMember.id}`
      await RedisService.setSession(key, staffMember, 3600)
    }
  }

  private static async syncServices(tenantId: string) {
    const services = await prisma.service.findMany({
      where: { tenantId }
    })

    for (const service of services) {
      const key = `service:${tenantId}:${service.id}`
      await RedisService.setSession(key, service, 3600)
    }
  }

  private static async syncPayments(tenantId: string) {
    const payments = await prisma.payment.findMany({
      where: { tenantId }
    })

    for (const payment of payments) {
      const key = `payment:${tenantId}:${payment.id}`
      await RedisService.setSession(key, payment, 3600)
    }
  }

  private static async syncSubscriptions(tenantId: string) {
    const subscriptions = await prisma.subscription.findMany({
      where: { tenantId }
    })

    for (const subscription of subscriptions) {
      const key = `subscription:${tenantId}:${subscription.id}`
      await RedisService.setSession(key, subscription, 3600)
    }
  }

  // Health check for all databases
  static async checkDatabaseHealth() {
    try {
      const health = {
        postgresql: { status: 'healthy', timestamp: new Date().toISOString() },
        mongodb: { status: 'healthy', timestamp: new Date().toISOString() },
        redis: { status: 'healthy', timestamp: new Date().toISOString() }
      }

      // Check PostgreSQL
      try {
        await prisma.$queryRaw`SELECT 1`
      } catch (error) {
        health.postgresql = { status: 'unhealthy', error: error.message, timestamp: new Date().toISOString() }
      }

      // Check MongoDB
      try {
        await RealtimeData.findOne()
      } catch (error) {
        health.mongodb = { status: 'unhealthy', error: error.message, timestamp: new Date().toISOString() }
      }

      // Check Redis
      try {
        await RedisService.getSession('health_check')
      } catch (error) {
        health.redis = { status: 'unhealthy', error: error.message, timestamp: new Date().toISOString() }
      }

      return health
    } catch (error) {
      console.error('Database health check failed:', error)
      throw error
    }
  }
}
