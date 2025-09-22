import cron from 'node-cron'
import { SubscriptionService } from '../services/subscriptionService'
import { HoldService } from '../services/holdService'
import { WaitlistService } from '../services/waitlistService'
import { logger } from '../middleware/requestLogger'

export class SubscriptionJobs {
  // Clean up expired subscriptions (runs daily at midnight)
  static startSubscriptionCleanup() {
    cron.schedule('0 0 * * *', async () => {
      try {
        console.log('🧹 Starting subscription cleanup job...')
        const result = await SubscriptionService.cleanupExpiredSubscriptions()
        console.log(`✅ Subscription cleanup completed: ${result.cleaned} subscriptions updated`)
        
        logger.info('Subscription cleanup job completed', {
          cleaned: result.cleaned,
          timestamp: new Date().toISOString()
        })
      } catch (error) {
        console.error('❌ Subscription cleanup job failed:', error)
        logger.error('Subscription cleanup job failed', {
          error: error.message,
          timestamp: new Date().toISOString()
        })
      }
    })
  }

  // Clean up expired holds (runs every 5 minutes)
  static startHoldCleanup() {
    cron.schedule('*/5 * * * *', async () => {
      try {
        console.log('🧹 Starting hold cleanup job...')
        const result = await HoldService.cleanupExpiredHolds()
        console.log(`✅ Hold cleanup completed: ${result.cleaned} holds expired`)
        
        logger.info('Hold cleanup job completed', {
          cleaned: result.cleaned,
          timestamp: new Date().toISOString()
        })
      } catch (error) {
        console.error('❌ Hold cleanup job failed:', error)
        logger.error('Hold cleanup job failed', {
          error: error.message,
          timestamp: new Date().toISOString()
        })
      }
    })
  }

  // Clean up expired waitlist offers (runs every hour)
  static startWaitlistCleanup() {
    cron.schedule('0 * * * *', async () => {
      try {
        console.log('🧹 Starting waitlist cleanup job...')
        const result = await WaitlistService.cleanupExpiredOffers()
        console.log(`✅ Waitlist cleanup completed: ${result.cleaned} offers expired`)
        
        logger.info('Waitlist cleanup job completed', {
          cleaned: result.cleaned,
          timestamp: new Date().toISOString()
        })
      } catch (error) {
        console.error('❌ Waitlist cleanup job failed:', error)
        logger.error('Waitlist cleanup job failed', {
          error: error.message,
          timestamp: new Date().toISOString()
        })
      }
    })
  }

  // Check subscription status and send notifications (runs daily at 9 AM)
  static startSubscriptionNotifications() {
    cron.schedule('0 9 * * *', async () => {
      try {
        console.log('📧 Starting subscription notification job...')
        
        // Get all active subscriptions
        const { PrismaClient } = await import('@prisma/client')
        const prisma = new PrismaClient()
        
        const subscriptions = await prisma.subscription.findMany({
          where: {
            status: { in: ['active', 'trialing'] }
          },
          include: {
            tenant: true
          }
        })

        const now = new Date()
        const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)
        const oneDayFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000)

        for (const subscription of subscriptions) {
          const expiresAt = subscription.currentPeriodEnd
          const trialExpiresAt = subscription.trialEnd

          // Check if subscription expires in 3 days
          if (expiresAt && expiresAt <= threeDaysFromNow && expiresAt > now) {
            console.log(`⚠️ Subscription for tenant ${subscription.tenant.name} expires in 3 days`)
            // TODO: Send email notification
          }

          // Check if trial expires in 1 day
          if (subscription.status === 'trialing' && trialExpiresAt && trialExpiresAt <= oneDayFromNow && trialExpiresAt > now) {
            console.log(`⚠️ Trial for tenant ${subscription.tenant.name} expires in 1 day`)
            // TODO: Send email notification
          }
        }

        console.log('✅ Subscription notification job completed')
        
        logger.info('Subscription notification job completed', {
          checked: subscriptions.length,
          timestamp: new Date().toISOString()
        })

        await prisma.$disconnect()
      } catch (error) {
        console.error('❌ Subscription notification job failed:', error)
        logger.error('Subscription notification job failed', {
          error: error.message,
          timestamp: new Date().toISOString()
        })
      }
    })
  }

  // Start all subscription-related jobs
  static startAllJobs() {
    console.log('🚀 Starting subscription-related background jobs...')
    
    this.startSubscriptionCleanup()
    this.startHoldCleanup()
    this.startWaitlistCleanup()
    this.startSubscriptionNotifications()
    
    console.log('✅ All subscription jobs started successfully')
  }

  // Stop all jobs (for testing purposes)
  static stopAllJobs() {
    cron.getTasks().forEach(task => {
      task.stop()
    })
    console.log('🛑 All subscription jobs stopped')
  }
}
