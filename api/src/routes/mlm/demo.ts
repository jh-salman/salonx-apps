import express, { Request, Response, NextFunction } from 'express'
import { body, query, param } from 'express-validator'
import { validateRequest } from '../../middleware/validateRequest'
import { PrismaClient } from '@prisma/client'
import { CustomError } from '../../middleware/errorHandler'
import { ReferralService } from '../../services/mlm/referralService'
import crypto from 'crypto'

const router = express.Router()
const prisma = new PrismaClient()

/**
 * POST /api/mlm/demo/create
 * Create a new demo session
 */
router.post('/create',
  [
    body('referralCode').optional().notEmpty().withMessage('Referral code must not be empty if provided'),
    body('leadName').optional().isLength({ min: 2 }).withMessage('Lead name must be at least 2 characters'),
    body('leadPhone').optional().isMobilePhone().withMessage('Valid phone number is required'),
    body('leadEmail').optional().isEmail().withMessage('Valid email is required'),
    body('selectedColors').optional().isObject().withMessage('Selected colors must be an object'),
    body('businessType').optional().notEmpty().withMessage('Business type is required'),
    body('features').optional().isArray().withMessage('Features must be an array'),
    body('source').optional().isIn(['referral', 'kiosk', 'direct', 'tradeshow']).withMessage('Invalid source')
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {
        referralCode,
        leadName,
        leadPhone,
        leadEmail,
        selectedColors,
        businessType,
        features,
        source
      } = req.body

      // Validate referral code if provided
      let createdBy = null
      if (referralCode) {
        const validation = await ReferralService.validateReferralCode(referralCode)
        if (!validation.valid) {
          throw new CustomError('Invalid referral code', 400)
        }
        createdBy = validation.referrer?.id || null

        // Track referral click
        await ReferralService.trackReferralClick(referralCode, {
          source: 'demo_session',
          leadInfo: { leadName, leadPhone, leadEmail }
        })
      }

      // Generate unique session token
      const sessionToken = crypto.randomBytes(32).toString('hex')

      // Create demo session
      const demoSession = await prisma.demoSession.create({
        data: {
          sessionToken,
          referralCode,
          leadName,
          leadPhone,
          leadEmail,
          isVerified: false,
          selectedColors,
          businessType,
          features,
          viewCount: 1,
          timeSpent: 0,
          converted: false,
          createdBy,
          userAgent: req.get('User-Agent'),
          ipAddress: req.ip,
          source: source || (referralCode ? 'referral' : 'direct')
        }
      })

      res.status(201).json({
        success: true,
        message: 'Demo session created successfully',
        data: {
          sessionToken: demoSession.sessionToken,
          demoUrl: `${process.env.FRONTEND_URL}/demo/${demoSession.sessionToken}`,
          referrer: createdBy ? {
            firstName: (await prisma.user.findUnique({ 
              where: { id: createdBy }, 
              select: { firstName: true, lastName: true } 
            }))?.firstName,
            lastName: (await prisma.user.findUnique({ 
              where: { id: createdBy }, 
              select: { firstName: true, lastName: true } 
            }))?.lastName
          } : null
        }
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/mlm/demo/:sessionToken
 * Get demo session data
 */
router.get('/:sessionToken',
  [
    param('sessionToken').notEmpty().withMessage('Session token is required')
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { sessionToken } = req.params

      const demoSession = await prisma.demoSession.findUnique({
        where: { sessionToken },
        include: {
          creator: {
            select: {
              firstName: true,
              lastName: true,
              email: true
            }
          }
        }
      })

      if (!demoSession) {
        throw new CustomError('Demo session not found', 404)
      }

      // Increment view count
      await prisma.demoSession.update({
        where: { id: demoSession.id },
        data: {
          viewCount: { increment: 1 }
        }
      })

      // Prepare demo data with personalization
      const demoData = {
        sessionToken: demoSession.sessionToken,
        leadName: demoSession.leadName,
        selectedColors: demoSession.selectedColors || {
          primary: '#3B82F6',
          secondary: '#6B7280',
          accent: '#F59E0B'
        },
        businessType: demoSession.businessType || 'salon',
        features: demoSession.features || [],
        referrer: demoSession.creator,
        isPersonalized: !!(demoSession.leadName || demoSession.selectedColors),
        viewCount: demoSession.viewCount,
        mockupData: {
          businessName: demoSession.leadName ? `${demoSession.leadName}'s ${demoSession.businessType || 'Salon'}` : 'Your Dream Salon',
          dashboard: {
            todaysAppointments: 12,
            monthlyRevenue: 8500,
            activeClients: 145,
            staffMembers: 4
          },
          appointments: [
            {
              time: '9:00 AM',
              client: 'Sarah Johnson',
              service: 'Hair Cut & Style',
              duration: '1.5 hours',
              price: '$85'
            },
            {
              time: '11:00 AM',
              client: 'Mike Davis',
              service: 'Beard Trim',
              duration: '30 minutes',
              price: '$35'
            },
            {
              time: '2:00 PM',
              client: 'Emma Wilson',
              service: 'Hair Color',
              duration: '2 hours',
              price: '$150'
            }
          ],
          services: [
            { name: 'Hair Cut', price: '$45-65', duration: '45 min' },
            { name: 'Hair Color', price: '$120-200', duration: '2-3 hours' },
            { name: 'Highlights', price: '$100-180', duration: '2 hours' },
            { name: 'Beard Trim', price: '$25-35', duration: '30 min' }
          ]
        }
      }

      res.json({
        success: true,
        data: demoData
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * POST /api/mlm/demo/:sessionToken/track-interaction
 * Track user interaction in demo
 */
router.post('/:sessionToken/track-interaction',
  [
    param('sessionToken').notEmpty().withMessage('Session token is required'),
    body('interactionType').notEmpty().withMessage('Interaction type is required'),
    body('data').optional().isObject().withMessage('Data must be an object'),
    body('timeSpent').optional().isInt({ min: 0 }).withMessage('Time spent must be a positive integer')
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { sessionToken } = req.params
      const { interactionType, data, timeSpent } = req.body

      const demoSession = await prisma.demoSession.findUnique({
        where: { sessionToken }
      })

      if (!demoSession) {
        throw new CustomError('Demo session not found', 404)
      }

      // Update interaction data
      const currentInteractions = (demoSession.interactions as any) || []
      const newInteraction = {
        type: interactionType,
        data,
        timestamp: new Date().toISOString()
      }

      await prisma.demoSession.update({
        where: { id: demoSession.id },
        data: {
          interactions: [...currentInteractions, newInteraction],
          timeSpent: timeSpent ? { increment: timeSpent } : undefined
        }
      })

      res.json({
        success: true,
        message: 'Interaction tracked successfully'
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * POST /api/mlm/demo/:sessionToken/verify-lead
 * Verify lead information (phone/email)
 */
router.post('/:sessionToken/verify-lead',
  [
    param('sessionToken').notEmpty().withMessage('Session token is required'),
    body('phone').optional().isMobilePhone().withMessage('Valid phone number is required'),
    body('email').optional().isEmail().withMessage('Valid email is required'),
    body('name').optional().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('verificationCode').optional().notEmpty().withMessage('Verification code is required')
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { sessionToken } = req.params
      const { phone, email, name, verificationCode } = req.body

      const demoSession = await prisma.demoSession.findUnique({
        where: { sessionToken }
      })

      if (!demoSession) {
        throw new CustomError('Demo session not found', 404)
      }

      // For now, accept any verification code (in production, implement actual OTP)
      if (verificationCode && verificationCode.length >= 4) {
        await prisma.demoSession.update({
          where: { id: demoSession.id },
          data: {
            leadName: name || demoSession.leadName,
            leadPhone: phone || demoSession.leadPhone,
            leadEmail: email || demoSession.leadEmail,
            isVerified: true
          }
        })

        res.json({
          success: true,
          message: 'Lead information verified successfully',
          data: {
            verified: true,
            name: name || demoSession.leadName,
            phone: phone || demoSession.leadPhone,
            email: email || demoSession.leadEmail
          }
        })
      } else {
        // Send verification code (mock implementation)
        res.json({
          success: true,
          message: 'Verification code sent',
          data: {
            verified: false,
            codeSent: true,
            method: phone ? 'sms' : 'email'
          }
        })
      }
    } catch (error) {
      next(error)
    }
  }
)

/**
 * POST /api/mlm/demo/:sessionToken/convert
 * Convert demo session to signup
 */
router.post('/:sessionToken/convert',
  [
    param('sessionToken').notEmpty().withMessage('Session token is required'),
    body('conversionType').isIn(['signup', 'contact', 'callback']).withMessage('Invalid conversion type')
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { sessionToken } = req.params
      const { conversionType } = req.body

      const demoSession = await prisma.demoSession.findUnique({
        where: { sessionToken }
      })

      if (!demoSession) {
        throw new CustomError('Demo session not found', 404)
      }

      // Mark as converted
      await prisma.demoSession.update({
        where: { id: demoSession.id },
        data: {
          converted: true,
          convertedAt: new Date()
        }
      })

      // If there's a referral code, award bonus tokens to referrer
      if (demoSession.referralCode && demoSession.createdBy) {
        // TODO: Award conversion bonus tokens
        console.log(`Demo conversion bonus for referrer: ${demoSession.createdBy}`)
      }

      let redirectUrl = `${process.env.FRONTEND_URL}/register`
      if (demoSession.referralCode) {
        redirectUrl += `?ref=${demoSession.referralCode}`
      }

      res.json({
        success: true,
        message: 'Demo conversion tracked successfully',
        data: {
          conversionType,
          redirectUrl,
          sessionData: {
            leadName: demoSession.leadName,
            leadEmail: demoSession.leadEmail,
            leadPhone: demoSession.leadPhone,
            selectedColors: demoSession.selectedColors,
            businessType: demoSession.businessType,
            features: demoSession.features
          }
        }
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/mlm/demo/analytics/overview
 * Get demo analytics overview (for referrers)
 */
router.get('/analytics/overview',
  [
    query('referralCode').optional().notEmpty().withMessage('Referral code is required'),
    query('period').optional().isIn(['week', 'month', 'year']).withMessage('Invalid period')
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { referralCode, period } = req.query
      
      // Calculate date range
      let startDate: Date | undefined
      if (period) {
        const now = new Date()
        switch (period) {
          case 'week':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
            break
          case 'month':
            startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
            break
          case 'year':
            startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)
            break
        }
      }

      const where: any = {}
      if (referralCode) {
        where.referralCode = referralCode
      }
      if (startDate) {
        where.createdAt = { gte: startDate }
      }

      const [totalSessions, conversions, avgTimeSpent] = await Promise.all([
        prisma.demoSession.count({ where }),
        prisma.demoSession.count({ where: { ...where, converted: true } }),
        prisma.demoSession.aggregate({
          where,
          _avg: { timeSpent: true }
        })
      ])

      const conversionRate = totalSessions > 0 ? (conversions / totalSessions * 100).toFixed(2) : '0.00'

      res.json({
        success: true,
        data: {
          period: period || 'all-time',
          totalSessions,
          conversions,
          conversionRate: `${conversionRate}%`,
          avgTimeSpent: Math.round(Number(avgTimeSpent._avg.timeSpent || 0)),
          topSources: [
            // TODO: Implement actual source analytics
            { source: 'referral', count: Math.floor(totalSessions * 0.6) },
            { source: 'direct', count: Math.floor(totalSessions * 0.3) },
            { source: 'kiosk', count: Math.floor(totalSessions * 0.1) }
          ]
        }
      })
    } catch (error) {
      next(error)
    }
  }
)

export default router
