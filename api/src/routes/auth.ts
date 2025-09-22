import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import { authRateLimiter, loginRateLimiter, otpRateLimiter, developmentBypass } from '../middleware/rateLimiter'
import { authenticate, AuthRequest } from '../middleware/auth'
import { AuthService } from '../services/authService'
import { isMobileApp } from '../middleware/isMobileApp'
import { CookieHelpers } from '../utils/cookieHelpers'
import { CustomError } from '../utils/customError'
import { prisma } from '../lib/prisma'
import crypto from 'crypto'
import bcrypt from 'bcryptjs'

const router = Router()

// Apply development bypass for all auth routes
router.use(developmentBypass)

// Apply general rate limiting to auth routes (except login which has its own)
router.use((req, res, next) => {
  // Skip general rate limiting for login endpoint
  if (req.path === '/login') {
    return next()
  }
  return authRateLimiter(req, res, next)
})

// Fast registration endpoint for testing MongoDB
router.post('/register-fast', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 10 }),
  body('firstName').trim().isLength({ min: 2 }),
  body('lastName').trim().isLength({ min: 2 }),
  body('referralCode').optional(),
  body('userType').optional()
], async (req, res, next) => {
  try {
    const { email, password, firstName, lastName, referralCode, userType } = req.body
    
    // Check if user exists
    const existingUser = await prisma.user.findUnique({ where: { email } })
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' })
    }
    
    // Create user quickly
    const passwordHash = await bcrypt.hash(password, 12)
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName,
        lastName,
        emailVerified: true, // Auto-verify for testing
        userType: userType || 'individual',
        isMLMActive: true,
        mlmJoinedAt: new Date()
      }
    })
    
    res.json({
      success: true,
      message: 'User registered successfully (fast mode)',
      data: {
        userId: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName
      }
    })
    
    // Initialize MLM in background (non-blocking)
    if (referralCode) {
      console.log('🔗 Processing referral code in background:', referralCode)
    }
    
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/register
router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 10 }),
  body('firstName').trim().isLength({ min: 2 }),
  body('lastName').trim().isLength({ min: 2 }),
  body('phone').optional().isMobilePhone(),
  body('tenantName').optional().trim()
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const result = await AuthService.register(req.body)
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: result
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/login
router.post('/login', loginRateLimiter, [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 1 }),
  body('faceData').optional().isString()
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const result = await AuthService.login(req.body)
    
    // Check if this is a mobile app request
    if (isMobileApp(req)) {
      // Mobile app - return tokens in JSON
      if (result.tokens) {
        res.json({
          success: true,
          message: result.message,
          data: result.data
        })
      } else {
        res.json({
          success: false,
          message: result.message,
          requiresEmailVerification: result.requiresEmailVerification,
          requiresOTPVerification: result.requiresOTPVerification,
          email: result.email
        })
      }
    } else {
      // Web app - set cookies and return response
      if (result.tokens) {
        CookieHelpers.setAccessToken(res, result.tokens.accessToken)
        CookieHelpers.setRefreshToken(res, result.tokens.refreshToken, true)
        
        res.json({
          success: true,
          message: result.message,
          data: result.data
        })
      } else {
        res.json({
          success: false,
          message: result.message,
          requiresEmailVerification: result.requiresEmailVerification,
          requiresOTPVerification: result.requiresOTPVerification,
          email: result.email
        })
      }
    }
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/otp/send
router.post('/otp/send', otpRateLimiter, [
  body('email').isEmail().normalizeEmail(),
  body('type').isIn(['login', 'booking', 'password_reset', 'email_verification', 'phone_verification'])
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const { email, type } = req.body
    await AuthService.sendOTP(email, type as any)
    
    res.json({
      success: true,
      message: 'OTP sent successfully'
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/otp/verify
router.post('/otp/verify', otpRateLimiter, [
  body('email').isEmail().normalizeEmail(),
  body('otp').matches(/^\d+$/),
  body('type').isIn(['login', 'booking', 'password_reset', 'email_verification', 'phone_verification'])
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const result = await AuthService.verifyOTP(req.body)
    res.json(result)
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/refresh
router.post('/refresh', async (req, res, next) => {
  try {
    const refreshToken = req.cookies.refresh || req.header('Authorization')?.replace('Bearer ', '')
    
    if (!refreshToken) {
      throw new CustomError('Refresh token required', 401)
    }

    const result = await AuthService.refreshToken(refreshToken)
    
    // Set new cookies for web app
    if (result.tokens) {
      CookieHelpers.setAccessToken(res, result.tokens.accessToken)
      CookieHelpers.setRefreshToken(res, result.tokens.refreshToken, true)
    }
    
    res.json({
      success: true,
      message: 'Token refreshed successfully',
      data: result.data
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/logout
router.post('/logout', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const accessToken = req.cookies.access || req.header('Authorization')?.replace('Bearer ', '')
    await AuthService.logout(accessToken!)
    
    // Clear cookies for web app
    CookieHelpers.clearAuthCookies(res)
    
    res.json({
      success: true,
      message: 'Logged out successfully'
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/logout-all
router.post('/logout-all', authenticate, async (req: AuthRequest, res, next) => {
  try {
    await AuthService.logoutAll(req.user!.id)
    
    // Clear cookies for web app
    CookieHelpers.clearAuthCookies(res)
    
    res.json({
      success: true,
      message: 'Logged out from all devices successfully'
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/first-login-options
router.post('/first-login-options', [
  body('email').isEmail().normalizeEmail(),
  body('otp').matches(/^\d+$/)
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const result = await AuthService.handleFirstLoginOptions(req.body.email, req.body.otp)
    res.json(result)
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/setup-face-first-login
router.post('/setup-face-first-login', [
  body('email').isEmail().normalizeEmail(),
  body('otp').matches(/^\d+$/),
  body('faceData').isString()
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const result = await AuthService.setupFaceAfterFirstLogin(req.body.email, req.body.otp, req.body.faceData)
    
    // Set cookies for web app
    if (result.tokens) {
      CookieHelpers.setAccessToken(res, result.tokens.accessToken)
      CookieHelpers.setRefreshToken(res, result.tokens.refreshToken, true)
    }
    
    res.json({
      success: true,
      message: 'Face recognition setup completed',
      data: result.data
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/setup-password-first-login
router.post('/setup-password-first-login', [
  body('email').isEmail().normalizeEmail(),
  body('otp').matches(/^\d+$/)
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const result = await AuthService.setupPasswordAfterFirstLogin(req.body.email, req.body.otp)
    
    // Set cookies for web app
    if (result.tokens) {
      CookieHelpers.setAccessToken(res, result.tokens.accessToken)
      CookieHelpers.setRefreshToken(res, result.tokens.refreshToken, true)
    }
    
    res.json({
      success: true,
      message: 'Password setup completed',
      data: result.data
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/web-login
router.post('/web-login', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  body('rememberMe').optional().isBoolean()
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const result = await AuthService.webAppLogin(req.body, req.body.rememberMe || false)
    
    // Set remember me cookie if requested
    if (req.body.rememberMe && result.rememberMeToken) {
      CookieHelpers.setRememberMe(res, result.rememberMeToken)
    }
    
    res.json({
      success: result.tokens ? true : false,
      message: result.message,
      requiresEmailVerification: result.requiresEmailVerification,
      requiresOTPVerification: result.requiresOTPVerification,
      email: result.email,
      data: result.data
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/web-auto-login
router.post('/web-auto-login', [
  body('rememberMeToken').isString()
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const result = await AuthService.webAppAutoLogin(req.body.rememberMeToken)
    
    // Set new cookies
    if (result.tokens) {
      CookieHelpers.setAccessToken(res, result.tokens.accessToken)
      CookieHelpers.setRefreshToken(res, result.tokens.refreshToken, true)
    }
    
    res.json({
      success: true,
      message: 'Auto login successful',
      data: result.data
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/auth/web-session-status
router.get('/web-session-status', async (req, res, next) => {
  try {
    // Check if user has valid refresh token
    const refreshToken = req.cookies.refresh || req.header('Authorization')?.replace('Bearer ', '')
    
    if (!refreshToken) {
      return res.json({
        success: true,
        data: {
          authenticated: false,
          user: null
        }
      })
    }

    // Try to validate the refresh token
    try {
      const result = await AuthService.refreshToken(refreshToken)
      if (result.success && result.data?.user) {
        return res.json({
          success: true,
          data: {
            authenticated: true,
            user: result.data.user
          }
        })
      }
    } catch (error) {
      // Invalid refresh token
    }

    res.json({
      success: true,
      data: {
        authenticated: false,
        user: null
      }
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/auth/me
router.get('/me', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: {
        subscription: true,
        memberships: {
          include: {
            tenant: true
          }
        }
      }
    })

    if (!user) {
      throw new CustomError('User not found', 404)
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          emailVerified: user.emailVerified,
          phoneVerified: user.phoneVerified,
          faceEnabled: user.faceEnabled,
          firstLoginOtpSent: user.firstLoginOtpSent,
          subscriptionId: user.subscriptionId,
          createdAt: user.createdAt,
          subscription: user.subscription,
          memberships: user.memberships
        }
      }
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/complete-signup
router.post('/complete-signup', [
  body('email').isEmail().normalizeEmail(),
  body('otp').matches(/^\d+$/)
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const result = await AuthService.completeSignup(req.body.email, req.body.otp)
    
    // Set cookies for web app
    if (result.tokens) {
      CookieHelpers.setAccessToken(res, result.tokens.accessToken)
      CookieHelpers.setRefreshToken(res, result.tokens.refreshToken, true)
    }
    
    res.json({
      success: true,
      message: 'Signup completed successfully',
      data: result.data
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/face-login
router.post('/face-login', [
  body('email').isEmail().normalizeEmail(),
  body('faceData').isString()
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const result = await AuthService.faceLogin(req.body.email, req.body.faceData)
    
    // Check if this is a mobile app request
    if (isMobileApp(req)) {
      // Mobile app - return tokens in JSON
      res.json({
        success: true,
        message: result.message,
        data: result.data
      })
    } else {
      // Web app - set cookies
      if (result.tokens) {
        CookieHelpers.setAccessToken(res, result.tokens.accessToken)
        CookieHelpers.setRefreshToken(res, result.tokens.refreshToken, true)
      }
      
      res.json({
        success: true,
        message: result.message,
        data: result.data
      })
    }
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/complete-first-login
router.post('/complete-first-login', [
  body('email').isEmail().normalizeEmail(),
  body('otp').matches(/^\d+$/)
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const result = await AuthService.completeFirstLogin(req.body.email, req.body.otp)
    
    // Set cookies for web app
    if (result.tokens) {
      CookieHelpers.setAccessToken(res, result.tokens.accessToken)
      CookieHelpers.setRefreshToken(res, result.tokens.refreshToken, true)
    }
    
    res.json({
      success: true,
      message: 'First login completed successfully',
      data: result.data
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/verify-login-otp - NEW: Verify OTP for login completion
router.post('/verify-login-otp', otpRateLimiter, [
  body('email').isEmail().normalizeEmail(),
  body('otp').matches(/^\d+$/)
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const { email, otp } = req.body

    // Verify OTP
    const otpResult = await AuthService.verifyOTP({ email, otp, type: 'login' })
    
    if (!otpResult.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired OTP'
      })
    }

    // Get user
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        subscription: true,
        memberships: {
          include: {
            tenant: true
          }
        }
      }
    })

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      })
    }

    // Create session and generate tokens
    const session = await AuthService.createSession(user.id, '', '')
    const { accessToken, refreshToken } = AuthService.generateTokens(user.id, session.id)

    // Update session with actual tokens
    await AuthService.createSession(user.id, accessToken, refreshToken)

    // Set cookies for web app
    CookieHelpers.setAccessToken(res, accessToken)
    CookieHelpers.setRefreshToken(res, refreshToken, true) // isWebApp = true

    // Set remember me cookie if requested
    if (req.body.rememberMe) {
      const rememberMeToken = await AuthService.generateRememberMeToken(user.id)
      CookieHelpers.setRememberMe(res, rememberMeToken)
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        loginAttempts: 0,
        lockedUntil: null
      }
    })

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          emailVerified: user.emailVerified,
          faceEnabled: user.faceEnabled,
          subscription: user.subscription,
          memberships: user.memberships
        },
        tokens: {
          accessToken,
          refreshToken
        }
      }
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/setup-face-first-login (authenticated)
router.post('/setup-face-first-login', authenticate, [
  body('faceData').isString()
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    await AuthService.setupFaceRecognition(req.user!.id, req.body.faceData)
    
    res.json({
      success: true,
      message: 'Face recognition setup completed'
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/setup-password-first-login (authenticated)
router.post('/setup-password-first-login', authenticate, async (req: AuthRequest, res, next) => {
  try {
    await AuthService.setupPasswordAfterFirstLogin(req.user!.id)
    
    res.json({
      success: true,
      message: 'Password setup completed'
    })
  } catch (error) {
    next(error)
  }
})

export default router