import cron from 'node-cron'
import { PrismaClient } from '@prisma/client'
import { RedisService } from '../config/redis'
import { logger } from '../middleware/requestLogger'
import { sendSMS, sendEmail } from '../services/notificationService'

const prisma = new PrismaClient()

export interface ReminderData {
  appointmentId: string
  tenantId: string
  clientId: string
  serviceId: string
  staffId: string
  startAt: Date
  reminderType: 'onCreate' | '3DaysBefore' | '1HourBefore'
}

export class ReminderJobs {
  /**
   * Send immediate reminder on appointment creation
   */
  static async sendOnCreate(appointmentId: string): Promise<void> {
    try {
      const appointment = await prisma.appointment.findUnique({
        where: { id: appointmentId },
        include: {
          tenant: {
            include: { reminderSettings: true }
          },
          client: true,
          service: true,
          staff: {
            include: { user: true }
          }
        }
      })

      if (!appointment) {
        logger.error('Appointment not found for reminder', { appointmentId })
        return
      }

      const settings = appointment.tenant.reminderSettings
      if (!settings?.remindersEnabled || !settings?.sendOnCreate) {
        logger.info('Reminders disabled or onCreate disabled', { 
          tenantId: appointment.tenantId,
          remindersEnabled: settings?.remindersEnabled,
          sendOnCreate: settings?.sendOnCreate
        })
        return
      }

      // Check client opt-out
      if (appointment.clientReminderOptOut) {
        logger.info('Client opted out of reminders', { 
          appointmentId, 
          clientId: appointment.clientId 
        })
        return
      }

      // Check reminder channel
      const channel = appointment.reminderChannel || 'both'
      if (channel === 'sms' && !settings.allowSMS) return
      if (channel === 'email' && !settings.allowEmail) return

      // Create idempotency key
      const idempotencyKey = `rem:create:${appointmentId}`
      const exists = await RedisService.setNX(idempotencyKey, 'sent', 3600) // 1 hour TTL
      
      if (!exists) {
        logger.info('Reminder already sent (idempotency)', { appointmentId })
        return
      }

      // Send reminder
      await this.sendReminder(appointment, settings.tplOnCreate, channel, 'onCreate')
      
      logger.info('OnCreate reminder sent successfully', { 
        appointmentId, 
        channel,
        tenantId: appointment.tenantId
      })

    } catch (error) {
      logger.error('Failed to send onCreate reminder', { 
        appointmentId, 
        error: error.message 
      })
    }
  }

  /**
   * Send 3 days before reminder
   */
  static async send3DaysBefore(): Promise<void> {
    try {
      const now = new Date()
      const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)
      
      // Get appointments in the reminder window (3 days ± 15 minutes)
      const windowStart = new Date(threeDaysFromNow.getTime() - 15 * 60 * 1000)
      const windowEnd = new Date(threeDaysFromNow.getTime() + 15 * 60 * 1000)

      const appointments = await prisma.appointment.findMany({
        where: {
          startAt: {
            gte: windowStart,
            lte: windowEnd
          },
          status: { in: ['scheduled', 'confirmed'] }
        },
        include: {
          tenant: {
            include: { reminderSettings: true }
          },
          client: true,
          service: true,
          staff: {
            include: { user: true }
          }
        }
      })

      for (const appointment of appointments) {
        await this.processReminder(appointment, '3DaysBefore', 'rem:3d:')
      }

      logger.info('3DaysBefore reminder job completed', { 
        processed: appointments.length,
        timestamp: now.toISOString()
      })

    } catch (error) {
      logger.error('3DaysBefore reminder job failed', { 
        error: error.message,
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Send 1 hour before reminder
   */
  static async send1HourBefore(): Promise<void> {
    try {
      const now = new Date()
      const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000)
      
      // Get appointments in the reminder window (1 hour ± 10 minutes)
      const windowStart = new Date(oneHourFromNow.getTime() - 10 * 60 * 1000)
      const windowEnd = new Date(oneHourFromNow.getTime() + 10 * 60 * 1000)

      const appointments = await prisma.appointment.findMany({
        where: {
          startAt: {
            gte: windowStart,
            lte: windowEnd
          },
          status: { in: ['scheduled', 'confirmed'] }
        },
        include: {
          tenant: {
            include: { reminderSettings: true }
          },
          client: true,
          service: true,
          staff: {
            include: { user: true }
          }
        }
      })

      for (const appointment of appointments) {
        await this.processReminder(appointment, '1HourBefore', 'rem:1h:')
      }

      logger.info('1HourBefore reminder job completed', { 
        processed: appointments.length,
        timestamp: now.toISOString()
      })

    } catch (error) {
      logger.error('1HourBefore reminder job failed', { 
        error: error.message,
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Process individual reminder
   */
  private static async processReminder(
    appointment: any, 
    reminderType: '3DaysBefore' | '1HourBefore',
    keyPrefix: string
  ): Promise<void> {
    try {
      const settings = appointment.tenant.reminderSettings
      if (!settings?.remindersEnabled) return

      // Check if this reminder type is enabled
      const isEnabled = reminderType === '3DaysBefore' ? settings.send3DaysBefore : settings.send1HourBefore
      if (!isEnabled) return

      // Check client opt-out
      if (appointment.clientReminderOptOut) return

      // Check reminder channel
      const channel = appointment.reminderChannel || 'both'
      if (channel === 'sms' && !settings.allowSMS) return
      if (channel === 'email' && !settings.allowEmail) return

      // Create idempotency key
      const idempotencyKey = `${keyPrefix}${appointment.id}`
      const exists = await RedisService.setNX(idempotencyKey, 'sent', 86400) // 24 hours TTL
      
      if (!exists) {
        logger.info('Reminder already sent (idempotency)', { 
          appointmentId: appointment.id,
          reminderType
        })
        return
      }

      // Get template
      const template = reminderType === '3DaysBefore' 
        ? settings.tpl3DaysBefore 
        : settings.tpl1HourBefore

      // Send reminder
      await this.sendReminder(appointment, template, channel, reminderType)
      
      logger.info('Reminder sent successfully', { 
        appointmentId: appointment.id,
        reminderType,
        channel,
        tenantId: appointment.tenantId
      })

    } catch (error) {
      logger.error('Failed to process reminder', { 
        appointmentId: appointment.id,
        reminderType,
        error: error.message
      })
    }
  }

  /**
   * Send reminder via SMS or Email
   */
  private static async sendReminder(
    appointment: any, 
    template: string, 
    channel: 'sms' | 'email' | 'both',
    reminderType: string
  ): Promise<void> {
    const { client, service, staff, tenant } = appointment
    
    // Generate template data
    const templateData = {
      service: service.name,
      staff: `${staff.user.firstName} ${staff.user.lastName}`,
      date: new Date(appointment.startAt).toLocaleDateString(),
      time: new Date(appointment.startAt).toLocaleTimeString(),
      clientName: `${client.firstName} ${client.lastName}`,
      tenantName: tenant.name,
      confirmLink: `https://${tenant.domain}/appointments/${appointment.id}/confirm`,
      rescheduleLink: `https://${tenant.domain}/appointments/${appointment.id}/reschedule`,
      directionsLink: `https://maps.google.com/?q=${encodeURIComponent(tenant.name)}`,
      websiteLink: `https://${tenant.domain}`,
      tenantPhone: tenant.phone || '',
      tenantEmail: tenant.email || ''
    }

    // Replace template placeholders
    const message = template
      .replace(/\{\{service\}\}/g, templateData.service)
      .replace(/\{\{staff\}\}/g, templateData.staff)
      .replace(/\{\{date\}\}/g, templateData.date)
      .replace(/\{\{time\}\}/g, templateData.time)
      .replace(/\{\{clientName\}\}/g, templateData.clientName)
      .replace(/\{\{tenantName\}\}/g, templateData.tenantName)
      .replace(/\{\{confirmLink\}\}/g, templateData.confirmLink)
      .replace(/\{\{rescheduleLink\}\}/g, templateData.rescheduleLink)
      .replace(/\{\{directionsLink\}\}/g, templateData.directionsLink)
      .replace(/\{\{websiteLink\}\}/g, templateData.websiteLink)
      .replace(/\{\{tenantPhone\}\}/g, templateData.tenantPhone)
      .replace(/\{\{tenantEmail\}\}/g, templateData.tenantEmail)

    // Send SMS
    if (channel === 'sms' || channel === 'both') {
      if (client.phone) {
        await sendSMS(client.phone, message)
        await this.logDelivery(appointment, 'sms', 'sent', reminderType)
      }
    }

    // Send Email
    if (channel === 'email' || channel === 'both') {
      if (client.email) {
        await sendEmail(client.email, 'Appointment Reminder', message)
        await this.logDelivery(appointment, 'email', 'sent', reminderType)
      }
    }
  }

  /**
   * Log reminder delivery
   */
  private static async logDelivery(
    appointment: any, 
    channel: string, 
    status: string,
    reminderType: string
  ): Promise<void> {
    try {
      // Log to MongoDB
      const { NotificationLog } = await import('../config/mongodb')
      await NotificationLog.create({
        tenantId: appointment.tenantId,
        type: channel,
        recipient: channel === 'sms' ? appointment.client.phone : appointment.client.email,
        content: {
          appointmentId: appointment.id,
          reminderType: reminderType,
          sentAt: new Date()
        },
        status: status,
        sentAt: new Date()
      })
    } catch (error) {
      logger.error('Failed to log reminder delivery', { 
        appointmentId: appointment.id,
        error: error.message
      })
    }
  }

  /**
   * Clear reminder keys when appointment is updated
   */
  static async clearReminderKeys(appointmentId: string): Promise<void> {
    try {
      const keys = [
        `rem:3d:${appointmentId}`,
        `rem:1h:${appointmentId}`
      ]

      await RedisService.delMultiple(keys)

      logger.info('Reminder keys cleared', { appointmentId, keys })
    } catch (error) {
      logger.error('Failed to clear reminder keys', { 
        appointmentId, 
        error: error.message 
      })
    }
  }

  /**
   * Start all reminder jobs
   */
  static startAll(): void {
    logger.info('🚀 Starting reminder jobs...')
    
    // 3 days before reminder (every 15 minutes)
    cron.schedule('*/15 * * * *', async () => {
      await this.send3DaysBefore()
    })

    // 1 hour before reminder (every 10 minutes)
    cron.schedule('*/10 * * * *', async () => {
      await this.send1HourBefore()
    })
    
    logger.info('✅ All reminder jobs started successfully')
  }

  /**
   * Stop all reminder jobs
   */
  static stopAll(): void {
    cron.getTasks().forEach(task => {
      if (task.getStatus() === 'scheduled') {
        task.stop()
      }
    })
    logger.info('🛑 All reminder jobs stopped')
  }
}
