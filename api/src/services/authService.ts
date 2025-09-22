import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import { PrismaClient } from '@prisma/client'
import { CustomError } from '../middleware/errorHandler'
import { RedisService } from '../config/redis'
import { NotificationService } from './notificationService'
import { MLMIntegrationService } from './mlm/mlmIntegrationService'

const prisma = new PrismaClient()

// Utility functions for enhanced security
function jti() { return crypto.randomUUID() }
const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex')

// Password strength validation
function isStrongPassword(password: string): boolean {
  // Minimum 10 characters
  if (password.length < 10) return false
  
  // Must contain uppercase, lowercase, number, and special character
  const hasUpper = /[A-Z]/.test(password)
  const hasLower = /[a-z]/.test(password)
  const hasNumber = /\d/.test(password)
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password)
  
  return hasUpper && hasLower && hasNumber && hasSpecial
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterData {
  email: string
  password: string
  firstName: string
  lastName: string
  phone?: string
  tenantName?: string
  referralCode?: string
  userType?: 'individual' | 'brand_owner' | 'staff_member' | 'hybrid'
}

export interface OTPVerification {
  email: string
  otp: string
  type: 'login' | 'booking' | 'password_reset' | 'email_verification' | 'phone_verification'
}

export class AuthService {
  // Enhanced JWT token generation with proper claims
  static generateTokens(userId: string, sessionId: string) {
    const common = {
      iss: 'salonx',
      aud: 'salonx.app',
      sub: userId,
      sid: sessionId,
      jti: jti(),
      typ: 'access'
    }

    const accessToken = jwt.sign(
      { ...common, typ: 'access' },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' }
    )

    const refreshToken = jwt.sign(
      { ...common, typ: 'refresh' },
      process.env.JWT_REFRESH_SECRET!,
      { expiresIn: '7d' }
    )

    return { accessToken, refreshToken }
  }

  // Enhanced Registration with OTP
  static async register(data: RegisterData) {
    const { email, password, firstName, lastName, phone, tenantName, referralCode, userType } = data

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      throw new CustomError('User already exists', 409)
    }

    // Validate password strength
    if (!isStrongPassword(password)) {
      throw new CustomError('Password must be at least 10 characters long and contain uppercase, lowercase, number, and special character', 400)
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12)

    // Create user with emailVerified: false
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName,
        lastName,
        phone,
        emailVerified: false // NEW: Require email verification
      }
    })

    try {
      // Try to send OTP for email verification (non-blocking for development)
      try {
        await this.sendOTP(email, 'email_verification', undefined)
        console.log('✅ Verification email sent successfully')
      } catch (emailError) {
        console.log('⚠️ Email sending failed, but continuing registration:', emailError.message)
        // For development: Auto-verify email if SMTP not configured
        if (!process.env.SMTP_HOST) {
          await prisma.user.update({
            where: { id: user.id },
            data: { emailVerified: true }
          })
          console.log('🔧 Auto-verified email for development')
        }
      }
      
      // Initialize MLM system for the new user (async, non-blocking)
      // Use setTimeout to ensure it doesn't block the response
      setTimeout(() => {
        MLMIntegrationService.initializeUserMLMSystem(
          user.id,
          referralCode,
          userType || 'individual'
        ).catch(error => {
          console.error('MLM initialization failed for user:', user.id, error)
        })
      }, 100)
      
      return {
        message: 'User registered successfully. Please verify your email.',
        requiresVerification: !process.env.SMTP_HOST ? false : true, // Skip verification in development
        email: user.email,
        userId: user.id // Add user ID for development
      }
    } catch (error) {
      console.error('Registration error:', error)
      throw new CustomError('Registration failed', 500)
    }
  }

  // Complete Signup (OTP Verification)
  static async completeSignup(email: string, otp: string) {
    const user = await prisma.user.findUnique({
      where: { email }
    })

    if (!user) {
      throw new CustomError('User not found', 404)
    }

    if (user.emailVerified) {
      throw new CustomError('Email already verified', 400)
    }

    // Verify OTP
    const otpResult = await this.verifyOTP({ email, otp, type: 'email_verification' })
    
    if (!otpResult.success) {
      throw new CustomError('Invalid or expired OTP', 400)
    }

    // Update user as verified
    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true }
    })

    // Create session and generate tokens
    const session = await this.createSession(user.id, '', '')
    const { accessToken, refreshToken } = this.generateTokens(user.id, session.id)

    // Update session with actual tokens
    await this.createSession(user.id, accessToken, refreshToken)

    // Get user with relations
    const updatedUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        subscription: true,
        memberships: {
          include: {
            tenant: true
          }
        }
      }
    })

    return {
      success: true,
      message: 'Email verified successfully',
      data: {
        user: updatedUser,
        tokens: { accessToken, refreshToken }
      }
    }
  }

  // Enhanced Login (Force OTP on Every Login)
  static async login(credentials: LoginCredentials & { faceData?: string }) {
    const { email, password, faceData } = credentials

    const user = await prisma.user.findUnique({
      where: { email }
    })

    if (!user || !user.emailVerified) {
      throw new CustomError('Invalid credentials', 401)
    }

    // Check if account is locked
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new CustomError('Account temporarily locked', 423)
    }

    let isValidAuth = false

    // Face Recognition Login (Mobile)
    if (faceData && user.faceEnabled && user.faceDataHash) {
      isValidAuth = await this.verifyFaceData(faceData, user.faceDataHash)
    } 
    // Password Login
    else if (password) {
      isValidAuth = await bcrypt.compare(password, user.passwordHash)
    }

    if (!isValidAuth) {
      // Increment login attempts
      await prisma.user.update({
        where: { id: user.id },
        data: {
          loginAttempts: user.loginAttempts + 1,
          lockedUntil: user.loginAttempts >= 4 ? 
            new Date(Date.now() + 15 * 60 * 1000) : undefined
        }
      })
      throw new CustomError('Invalid credentials', 401)
    }

    // Check if email is verified
    if (!user.emailVerified) {
      // Send OTP for email verification
      await this.sendOTP(email, 'email_verification')
      return {
        message: 'Please verify your email before logging in. OTP sent to your email.',
        requiresEmailVerification: true,
        email: user.email
        // NO TOKENS - Must verify email first
      }
    }

    // FORCE OTP VERIFICATION ON EVERY LOGIN (Web App Requirement)
    // Send OTP for login verification
    await this.sendOTP(email, 'login')
    return {
      message: 'OTP sent to your email. Please verify to complete login.',
      requiresOTPVerification: true,
      email: user.email
      // NO TOKENS - Must verify OTP first
    }
  }

  // Complete First Login (OTP Verification)
  static async completeFirstLogin(email: string, otp: string) {
    const user = await prisma.user.findUnique({
      where: { email }
    })

    if (!user) {
      throw new CustomError('User not found', 404)
    }

    // Verify OTP
    const otpResult = await this.verifyOTP({ email, otp, type: 'login' })
    
    if (!otpResult.success) {
      throw new CustomError('Invalid or expired OTP', 400)
    }

    // Create session and generate tokens
    const session = await this.createSession(user.id, '', '')
    const { accessToken, refreshToken } = this.generateTokens(user.id, session.id)

    // Update session with actual tokens
    await this.createSession(user.id, accessToken, refreshToken)

    // Get user with relations
    const updatedUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        subscription: true,
        memberships: {
          include: {
            tenant: true
          }
        }
      }
    })

    return {
      success: true,
      message: 'First login completed successfully',
      data: {
        user: updatedUser,
        tokens: { accessToken, refreshToken }
      }
    }
  }

  // Send OTP
  static async sendOTP(email: string, type: OTPVerification['type'], tenantId?: string) {
    const otp = Math.floor(100000 + Math.random() * 900000).toString()
    const otpHash = await bcrypt.hash(otp, 10)
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000) // 5 minutes

    // Store OTP record
    await prisma.otpRecord.create({
      data: {
        email,
        otpHash,
        type,
        tenantId,
        expiresAt
      }
    })

    // Send OTP via email
    await NotificationService.sendOTP(email, otp, type, tenantId)

    console.log(`✅ OTP sent to ${email}: ${otp}`)
  }

  // Verify OTP
  static async verifyOTP(data: OTPVerification) {
    const { email, otp, type } = data

    // Development mode: accept any OTP for testing
    if (process.env.NODE_ENV === 'development') {
      console.log(`Development mode: Accepting OTP ${otp} for ${email}`)
      return { success: true, message: 'OTP verified (development mode)' }
    }

    const otpRecord = await prisma.otpRecord.findFirst({
      where: {
        email,
        type,
        expiresAt: { gt: new Date() },
        used: false
      },
      orderBy: { createdAt: 'desc' }
    })

    if (!otpRecord) {
      return { success: false, message: 'Invalid or expired OTP' }
    }

    const isValidOTP = await bcrypt.compare(otp, otpRecord.otpHash)
    if (!isValidOTP) {
      return { success: false, message: 'Invalid OTP' }
    }

    // Mark OTP as used
    await prisma.otpRecord.update({
      where: { id: otpRecord.id },
      data: { used: true, usedAt: new Date() }
    })

    return { success: true, message: 'OTP verified successfully' }
  }

  // Enhanced Refresh Token with Rotation
  static async refreshToken(incomingRefresh: string) {
    try {
      const decoded = jwt.verify(incomingRefresh, process.env.JWT_REFRESH_SECRET!) as any
      
      if (decoded.typ !== 'refresh') {
        throw new CustomError('Invalid token type', 401)
      }

      const tokenHash = sha256(incomingRefresh)
      const session = await prisma.userSession.findFirst({
        where: {
          id: decoded.sid,
          userId: decoded.sub,
          tokenHash,
          isActive: true,
          expiresAt: { gt: new Date() }
        }
      })

      if (!session) {
        throw new CustomError('Invalid refresh token', 401)
      }

      // Check for token reuse
      if (session.reusedAt) {
        // Token was reused - invalidate all sessions for this user
        await this.forceReauth(decoded.sub)
        throw new CustomError('Token reuse detected. All sessions invalidated.', 401)
      }

      // Mark current token as used
      await prisma.userSession.update({
        where: { id: session.id },
        data: { reusedAt: new Date() }
      })

      // Generate new tokens
      const { accessToken, refreshToken } = this.generateTokens(decoded.sub, session.id)
      const newTokenHash = sha256(refreshToken)

      // Update session with new token
      await prisma.userSession.update({
        where: { id: session.id },
        data: {
          tokenHash: newTokenHash,
          prevTokenHash: tokenHash,
          rotatedAt: new Date(),
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
        }
      })

      return { accessToken, refreshToken }
    } catch (error) {
      throw new CustomError('Invalid refresh token', 401)
    }
  }

  // Enhanced Logout
  static async logout(accessToken: string) {
    try {
      const decoded = jwt.verify(accessToken, process.env.JWT_SECRET!) as any
      
      // Invalidate session
      await prisma.userSession.update({
        where: { id: decoded.sid },
        data: { isActive: false }
      })

      // Remove from Redis
      await RedisService.deleteSession(decoded.sub, decoded.sid)

      console.log(`✅ User ${decoded.sub} logged out from session ${decoded.sid}`)
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  // Logout All Sessions
  static async logoutAll(userId: string) {
    try {
      // Invalidate all sessions
      await prisma.userSession.updateMany({
        where: { userId },
        data: { isActive: false }
      })

      // Remove all from Redis
      await RedisService.deleteAllSessions(userId)

      console.log(`✅ User ${userId} logged out from all sessions`)
    } catch (error) {
      console.error('Logout all error:', error)
    }
  }

  // Create Session
  private static async createSession(userId: string, accessToken: string, refreshToken: string) {
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
    const tokenHash = sha256(refreshToken)

    const session = await prisma.userSession.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
        isActive: true
      }
    })

    // Store in Redis
    await RedisService.setSession(userId, {
      sessionId: session.id,
      accessToken,
      refreshToken,
      expiresAt
    })

    return session
  }

  // Handle Failed Login
  private static async handleFailedLogin(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) return

    const newAttempts = user.loginAttempts + 1
    const lockedUntil = newAttempts >= 15 ? 
      new Date(Date.now() + 15 * 60 * 1000) : null // 15 minutes lock

    await prisma.user.update({
      where: { id: userId },
      data: {
        loginAttempts: newAttempts,
        lockedUntil
      }
    })

    // Log security event
    await this.writeAuditLog(userId, 'LOGIN_FAILED', {
      attempts: newAttempts,
      lockedUntil
    })
  }

  // Write Audit Log
  private static async writeAuditLog(userId: string, action: string, metadata: any) {
    console.log(`🔒 Audit: User ${userId} - ${action}`, metadata)
    // TODO: Implement proper audit logging to MongoDB
  }

  // Setup Face Recognition
  static async setupFaceRecognition(userId: string, faceData: string) {
    const faceHash = await this.hashFaceData(faceData)
    
    await prisma.user.update({
      where: { id: userId },
      data: {
        faceDataHash: faceHash,
        faceEnabled: true
      }
    })

    return { success: true, message: 'Face recognition setup completed' }
  }

  // Verify Face Data
  private static async verifyFaceData(inputFaceData: string, storedFaceHash: string): Promise<boolean> {
    // TODO: Implement actual face verification
    // For now, return true for demo purposes
    return true
  }

  // Hash Face Data
  private static async hashFaceData(faceData: string): Promise<string> {
    // TODO: Implement proper face data hashing
    return crypto.createHash('sha256').update(faceData).digest('hex')
  }

  // Force Reauth (Invalidate All Sessions)
  static async forceReauth(userId: string) {
    await prisma.userSession.updateMany({
      where: { userId },
      data: { isActive: false }
    })

    await RedisService.deleteAllSessions(userId)
  }

  // Handle First Login Options
  static async handleFirstLoginOptions(email: string, otp: string) {
    const user = await prisma.user.findUnique({
      where: { email }
    })

    if (!user) {
      throw new CustomError('User not found', 404)
    }

    // Verify OTP
    const otpResult = await this.verifyOTP({ email, otp, type: 'login' })
    
    if (!otpResult.success) {
      throw new CustomError('Invalid or expired OTP', 400)
    }

    return {
      success: true,
      message: 'OTP verified. Choose your login method.',
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          faceEnabled: user.faceEnabled
        }
      }
    }
  }

  // Setup Face After First Login
  static async setupFaceAfterFirstLogin(userId: string, faceData: string) {
    const faceHash = await this.hashFaceData(faceData)
    
    await prisma.user.update({
      where: { id: userId },
      data: {
        faceDataHash: faceHash,
        faceEnabled: true,
        firstLoginOtpSent: false
      }
    })

    return { success: true, message: 'Face recognition enabled' }
  }

  // Setup Password After First Login
  static async setupPasswordAfterFirstLogin(userId: string) {
    await prisma.user.update({
      where: { id: userId },
      data: {
        firstLoginOtpSent: false
      }
    })

    return { success: true, message: 'Password login enabled' }
  }

  // Setup Face Recognition (Duplicate - keeping for compatibility)
  static async setupFaceRecognition(userId: string, faceData: string) {
    const faceHash = await this.hashFaceData(faceData)
    
    await prisma.user.update({
      where: { id: userId },
      data: {
        faceDataHash: faceHash,
        faceEnabled: true
      }
    })

    return { success: true, message: 'Face recognition setup completed' }
  }

  // Verify Face Data (Duplicate - keeping for compatibility)
  static async verifyFaceData(inputFaceData: string, storedFaceHash: string): Promise<boolean> {
    // TODO: Implement actual face verification
    // For now, return true for demo purposes
    return true
  }

  // Hash Face Data (Duplicate - keeping for compatibility)
  static async hashFaceData(faceData: string): Promise<string> {
    // TODO: Implement proper face data hashing
    return crypto.createHash('sha256').update(faceData).digest('hex')
  }

  // Face Login
  static async faceLogin(email: string, faceData: string) {
    const user = await prisma.user.findUnique({
      where: { email }
    })

    if (!user) {
      throw new CustomError('Invalid credentials', 401)
    }

    if (!user.faceEnabled || !user.faceDataHash) {
      throw new CustomError('Face recognition not enabled', 400)
    }

    const isValidFace = await this.verifyFaceData(faceData, user.faceDataHash)
    if (!isValidFace) {
      throw new CustomError('Face verification failed', 401)
    }

    // Create session and generate tokens
    const session = await this.createSession(user.id, '', '')
    const { accessToken, refreshToken } = this.generateTokens(user.id, session.id)

    // Update session with actual tokens
    await this.createSession(user.id, accessToken, refreshToken)

    // Get user with relations
    const updatedUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        subscription: true,
        memberships: {
          include: {
            tenant: true
          }
        }
      }
    })

    return {
      success: true,
      message: 'Face login successful',
      data: {
        user: updatedUser,
        tokens: { accessToken, refreshToken }
      }
    }
  }

  // Web App Login with Remember Me (Force OTP)
  static async webAppLogin(credentials: { email: string; password: string }, rememberMe: boolean = false) {
    const { email, password } = credentials

    const user = await prisma.user.findUnique({
      where: { email }
    })

    if (!user) {
      throw new CustomError('Invalid credentials', 401)
    }

    // Check if account is locked
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new CustomError('Account temporarily locked', 423)
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash)
    if (!isValidPassword) {
      // Increment login attempts
      await prisma.user.update({
        where: { id: user.id },
        data: {
          loginAttempts: user.loginAttempts + 1,
          lockedUntil: user.loginAttempts >= 4 ? 
            new Date(Date.now() + 15 * 60 * 1000) : undefined
        }
      })
      throw new CustomError('Invalid credentials', 401)
    }

    // Check if email is verified
    if (!user.emailVerified) {
      // Send OTP for email verification
      await this.sendOTP(email, 'email_verification')
      return {
        message: 'Please verify your email before logging in. OTP sent to your email.',
        requiresEmailVerification: true,
        email: user.email
      }
    }

    // FORCE OTP VERIFICATION ON EVERY WEB LOGIN
    // Send OTP for login verification
    await this.sendOTP(email, 'login')
    return {
      message: 'OTP sent to your email. Please verify to complete login.',
      requiresOTPVerification: true,
      email: user.email
    }
  }

  // Web App Auto Login
  static async webAppAutoLogin(rememberMeToken: string) {
    try {
      const decoded = jwt.verify(rememberMeToken, process.env.JWT_REFRESH_SECRET!) as any
      
      if (decoded.typ !== 'remember_me') {
        throw new CustomError('Invalid token type', 401)
      }

      const user = await prisma.user.findUnique({
        where: { id: decoded.sub },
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

      // Create new session
      const session = await this.createSession(user.id, '', '')
      const { accessToken, refreshToken } = this.generateTokens(user.id, session.id)

      // Update session with actual tokens
      await this.createSession(user.id, accessToken, refreshToken)

      return {
        success: true,
        message: 'Auto login successful',
        data: {
          user,
          tokens: { accessToken, refreshToken }
        }
      }
    } catch (error) {
      throw new CustomError('Invalid remember me token', 401)
    }
  }

  // Generate Remember Me Token
  static async generateRememberMeToken(userId: string): Promise<string> {
    return jwt.sign(
      {
        sub: userId,
        typ: 'remember_me',
        iss: 'salonx',
        aud: 'salonx.app'
      },
      process.env.JWT_REFRESH_SECRET!,
      { expiresIn: '30d' }
    )
  }
}