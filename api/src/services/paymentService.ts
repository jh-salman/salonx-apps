import Stripe from 'stripe'
import { PrismaClient } from '@prisma/client'
import { CustomError } from '../middleware/errorHandler'

const prisma = new PrismaClient()

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16',
})

export interface CreatePaymentIntentData {
  orderId: string
  amountCents: number
  method: 'stripe' | 'swipe' | 'cash'
  clientId?: string
}

export interface ProcessPaymentData {
  paymentIntentId?: string
  amountCents: number
  method: 'stripe' | 'swipe' | 'cash'
  metadata?: any
}

export class PaymentService {
  // Create payment intent for Stripe
  static async createPaymentIntent(tenantId: string, data: CreatePaymentIntentData) {
    const { orderId, amountCents, method, clientId } = data

    if (method === 'stripe') {
      try {
        // Create Stripe payment intent
        const paymentIntent = await stripe.paymentIntents.create({
          amount: amountCents,
          currency: 'usd',
          metadata: {
            orderId,
            tenantId,
            clientId: clientId || '',
          },
          automatic_payment_methods: {
            enabled: true,
          },
        })

        // Create payment record
        const payment = await prisma.payment.create({
          data: {
            tenantId,
            orderId,
            provider: 'stripe',
            amountCents,
            status: 'pending',
            method: 'card',
            stripePaymentIntentId: paymentIntent.id,
          },
        })

        return {
          paymentId: payment.id,
          clientSecret: paymentIntent.client_secret,
          paymentIntentId: paymentIntent.id,
        }
      } catch (error) {
        console.error('Stripe payment intent creation failed:', error)
        throw new CustomError('Failed to create payment intent', 500)
      }
    } else if (method === 'swipe') {
      // For Swipe payments (mock implementation)
      const payment = await prisma.payment.create({
        data: {
          tenantId,
          orderId,
          provider: 'swipe',
          amountCents,
          status: 'pending',
          method: 'swipe',
        },
      })

      return {
        paymentId: payment.id,
        clientSecret: null,
        paymentIntentId: null,
      }
    } else if (method === 'cash') {
      // For cash payments
      const payment = await prisma.payment.create({
        data: {
          tenantId,
          orderId,
          provider: 'cash',
          amountCents,
          status: 'succeeded',
          method: 'cash',
        },
      })

      // Update order status
      await prisma.order.update({
        where: { id: orderId },
        data: { status: 'paid' },
      })

      return {
        paymentId: payment.id,
        clientSecret: null,
        paymentIntentId: null,
      }
    }

    throw new CustomError('Invalid payment method', 400)
  }

  // Confirm payment
  static async confirmPayment(paymentId: string, tenantId: string) {
    const payment = await prisma.payment.findFirst({
      where: {
        id: paymentId,
        tenantId,
      },
      include: {
        order: true,
      },
    })

    if (!payment) {
      throw new CustomError('Payment not found', 404)
    }

    if (payment.status === 'succeeded') {
      return payment
    }

    if (payment.provider === 'stripe' && payment.stripePaymentIntentId) {
      try {
        // Retrieve payment intent from Stripe
        const paymentIntent = await stripe.paymentIntents.retrieve(
          payment.stripePaymentIntentId
        )

        if (paymentIntent.status === 'succeeded') {
          // Update payment status
          const updatedPayment = await prisma.payment.update({
            where: { id: paymentId },
            data: {
              status: 'succeeded',
              stripeChargeId: paymentIntent.latest_charge as string,
            },
          })

          // Update order status
          await prisma.order.update({
            where: { id: payment.orderId },
            data: { status: 'paid' },
          })

          return updatedPayment
        } else {
          throw new CustomError('Payment not completed', 400)
        }
      } catch (error) {
        console.error('Stripe payment confirmation failed:', error)
        throw new CustomError('Failed to confirm payment', 500)
      }
    } else if (payment.provider === 'swipe') {
      // Mock Swipe payment confirmation
      const updatedPayment = await prisma.payment.update({
        where: { id: paymentId },
        data: { status: 'succeeded' },
      })

      // Update order status
      await prisma.order.update({
        where: { id: payment.orderId },
        data: { status: 'paid' },
      })

      return updatedPayment
    }

    throw new CustomError('Invalid payment provider', 400)
  }

  // Process refund
  static async processRefund(paymentId: string, tenantId: string, amountCents?: number) {
    const payment = await prisma.payment.findFirst({
      where: {
        id: paymentId,
        tenantId,
      },
    })

    if (!payment) {
      throw new CustomError('Payment not found', 404)
    }

    if (payment.status !== 'succeeded') {
      throw new CustomError('Payment not completed', 400)
    }

    if (payment.provider === 'stripe' && payment.stripeChargeId) {
      try {
        // Create refund in Stripe
        const refund = await stripe.refunds.create({
          charge: payment.stripeChargeId,
          amount: amountCents || payment.amountCents,
        })

        // Create refund payment record
        const refundPayment = await prisma.payment.create({
          data: {
            tenantId,
            orderId: payment.orderId,
            provider: 'stripe',
            amountCents: -(amountCents || payment.amountCents),
            status: 'succeeded',
            method: 'refund',
            stripeChargeId: refund.id,
            refundParentId: payment.id,
          },
        })

        return refundPayment
      } catch (error) {
        console.error('Stripe refund failed:', error)
        throw new CustomError('Failed to process refund', 500)
      }
    } else if (payment.provider === 'cash') {
      // For cash refunds, just create a record
      const refundPayment = await prisma.payment.create({
        data: {
          tenantId,
          orderId: payment.orderId,
          provider: 'cash',
          amountCents: -(amountCents || payment.amountCents),
          status: 'succeeded',
          method: 'refund',
          refundParentId: payment.id,
        },
      })

      return refundPayment
    }

    throw new CustomError('Refund not supported for this payment method', 400)
  }

  // Get payment by ID
  static async getPaymentById(paymentId: string, tenantId: string) {
    const payment = await prisma.payment.findFirst({
      where: {
        id: paymentId,
        tenantId,
      },
      include: {
        order: {
          include: {
            client: true,
            orderItems: {
              include: {
                service: true,
                staff: true,
              },
            },
          },
        },
      },
    })

    if (!payment) {
      throw new CustomError('Payment not found', 404)
    }

    return payment
  }

  // Get payments for tenant
  static async getPayments(tenantId: string, filters: any = {}) {
    const {
      startDate,
      endDate,
      status,
      provider,
      method,
      page = 1,
      limit = 50,
    } = filters

    const where: any = {
      tenantId,
    }

    if (startDate && endDate) {
      where.createdAt = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      }
    }

    if (status) where.status = status
    if (provider) where.provider = provider
    if (method) where.method = method

    const payments = await prisma.payment.findMany({
      where,
      include: {
        order: {
          include: {
            client: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    })

    const total = await prisma.payment.count({ where })

    return {
      payments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    }
  }

  // Get payment analytics
  static async getPaymentAnalytics(tenantId: string, startDate: Date, endDate: Date) {
    const payments = await prisma.payment.findMany({
      where: {
        tenantId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        status: 'succeeded',
      },
      include: {
        order: {
          include: {
            orderItems: {
              include: {
                service: true,
              },
            },
          },
        },
      },
    })

    const totalRevenue = payments.reduce((sum, payment) => sum + payment.amountCents, 0)

    const revenueByMethod = payments.reduce((acc, payment) => {
      const method = payment.method || 'unknown'
      acc[method] = (acc[method] || 0) + payment.amountCents
      return acc
    }, {} as Record<string, number>)

    const revenueByProvider = payments.reduce((acc, payment) => {
      acc[payment.provider] = (acc[payment.provider] || 0) + payment.amountCents
      return acc
    }, {} as Record<string, number>)

    const dailyRevenue = payments.reduce((acc, payment) => {
      const date = payment.createdAt.toISOString().split('T')[0]
      acc[date] = (acc[date] || 0) + payment.amountCents
      return acc
    }, {} as Record<string, number>)

    return {
      totalRevenue,
      totalTransactions: payments.length,
      revenueByMethod,
      revenueByProvider,
      dailyRevenue,
    }
  }

  // Handle Stripe webhook
  static async handleStripeWebhook(event: Stripe.Event) {
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object as Stripe.PaymentIntent
        await this.handlePaymentIntentSucceeded(paymentIntent)
        break
      case 'payment_intent.payment_failed':
        const failedPaymentIntent = event.data.object as Stripe.PaymentIntent
        await this.handlePaymentIntentFailed(failedPaymentIntent)
        break
      default:
        console.log(`Unhandled event type: ${event.type}`)
    }
  }

  private static async handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
    const payment = await prisma.payment.findFirst({
      where: {
        stripePaymentIntentId: paymentIntent.id,
      },
    })

    if (payment) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'succeeded',
          stripeChargeId: paymentIntent.latest_charge as string,
        },
      })

      // Update order status
      await prisma.order.update({
        where: { id: payment.orderId },
        data: { status: 'paid' },
      })
    }
  }

  private static async handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
    const payment = await prisma.payment.findFirst({
      where: {
        stripePaymentIntentId: paymentIntent.id,
      },
    })

    if (payment) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'failed',
        },
      })
    }
  }
}
