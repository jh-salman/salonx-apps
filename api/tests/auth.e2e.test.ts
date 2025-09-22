import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import request from 'supertest'
import { app } from '../src/app'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

describe('Authentication E2E Tests', () => {
  let testUser: any
  let testTenant: any

  beforeEach(async () => {
    // Clean up test data
    await prisma.userSession.deleteMany()
    await prisma.user.deleteMany()
    await prisma.tenant.deleteMany()

    // Create test tenant
    testTenant = await prisma.tenant.create({
      data: {
        name: 'Test Salon',
        domain: 'test-salon',
        plan: 'standard'
      }
    })

    // Create test user
    testUser = await prisma.user.create({
      data: {
        email: 'test@example.com',
        passwordHash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8K.5K.2', // 'password123!'
        firstName: 'Test',
        lastName: 'User',
        emailVerified: true
      }
    })

    // Create user-tenant membership
    await prisma.userTenant.create({
      data: {
        userId: testUser.id,
        tenantId: testTenant.id,
        role: 'Owner',
        isDefault: true
      }
    })
  })

  afterEach(async () => {
    // Clean up test data
    await prisma.userSession.deleteMany()
    await prisma.userTenant.deleteMany()
    await prisma.user.deleteMany()
    await prisma.tenant.deleteMany()
  })

  describe('Registration and Login Flow', () => {
    it('should register user and issue cookies', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'newuser@example.com',
          password: 'StrongPass123!',
          firstName: 'New',
          lastName: 'User',
          phone: '+1234567890'
        })
        .expect(201)

      expect(response.body.success).toBe(true)
      expect(response.body.data.user.email).toBe('newuser@example.com')
      expect(response.body.data.user).not.toHaveProperty('accessToken')
      expect(response.body.data.user).not.toHaveProperty('refreshToken')

      // Check cookies are set
      const cookies = response.headers['set-cookie']
      expect(cookies).toBeDefined()
      expect(cookies.some((cookie: string) => cookie.includes('access='))).toBe(true)
      expect(cookies.some((cookie: string) => cookie.includes('refresh='))).toBe(true)
      expect(cookies.some((cookie: string) => cookie.includes('csrf='))).toBe(true)
    })

    it('should login user and issue cookies', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123!'
        })
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.user.email).toBe('test@example.com')
      expect(response.body.data.user).not.toHaveProperty('accessToken')
      expect(response.body.data.user).not.toHaveProperty('refreshToken')

      // Check cookies are set
      const cookies = response.headers['set-cookie']
      expect(cookies).toBeDefined()
      expect(cookies.some((cookie: string) => cookie.includes('access='))).toBe(true)
      expect(cookies.some((cookie: string) => cookie.includes('refresh='))).toBe(true)
    })
  })

  describe('Token Refresh Flow', () => {
    it('should refresh tokens and return 204 with new cookies', async () => {
      // First login to get cookies
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123!'
        })

      const cookies = loginResponse.headers['set-cookie']

      // Use refresh token
      const refreshResponse = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', cookies)
        .expect(204)

      // Check new cookies are set
      const newCookies = refreshResponse.headers['set-cookie']
      expect(newCookies).toBeDefined()
      expect(newCookies.some((cookie: string) => cookie.includes('access='))).toBe(true)
      expect(newCookies.some((cookie: string) => cookie.includes('refresh='))).toBe(true)
    })

    it('should handle refresh token reuse and trigger global revoke', async () => {
      // First login to get cookies
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123!'
        })

      const cookies = loginResponse.headers['set-cookie']

      // Use refresh token first time
      await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', cookies)
        .expect(204)

      // Try to reuse the same refresh token
      const reuseResponse = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', cookies)
        .expect(401)

      expect(reuseResponse.body.message).toBe('Token reuse detected')

      // Verify all sessions are deactivated
      const sessions = await prisma.userSession.findMany({
        where: { userId: testUser.id }
      })
      expect(sessions.every(session => !session.isActive)).toBe(true)
    })
  })

  describe('Logout Flow', () => {
    it('should logout single session and clear cookies', async () => {
      // First login to get cookies
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123!'
        })

      const cookies = loginResponse.headers['set-cookie']

      // Logout
      const logoutResponse = await request(app)
        .post('/api/auth/logout')
        .set('Cookie', cookies)
        .expect(200)

      expect(logoutResponse.body.success).toBe(true)

      // Check cookies are cleared
      const clearedCookies = logoutResponse.headers['set-cookie']
      expect(clearedCookies).toBeDefined()
      expect(clearedCookies.some((cookie: string) => cookie.includes('access=;'))).toBe(true)
      expect(clearedCookies.some((cookie: string) => cookie.includes('refresh=;'))).toBe(true)
    })

    it('should logout all sessions and clear cookies', async () => {
      // First login to get cookies
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123!'
        })

      const cookies = loginResponse.headers['set-cookie']

      // Logout all
      const logoutResponse = await request(app)
        .post('/api/auth/logout-all')
        .set('Cookie', cookies)
        .expect(200)

      expect(logoutResponse.body.success).toBe(true)

      // Check cookies are cleared
      const clearedCookies = logoutResponse.headers['set-cookie']
      expect(clearedCookies).toBeDefined()
      expect(clearedCookies.some((cookie: string) => cookie.includes('access=;'))).toBe(true)
      expect(clearedCookies.some((cookie: string) => cookie.includes('refresh=;'))).toBe(true)
    })
  })

  describe('Authentication Middleware', () => {
    it('should reject access token if session is deactivated', async () => {
      // First login to get cookies
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123!'
        })

      const cookies = loginResponse.headers['set-cookie']

      // Deactivate session manually
      await prisma.userSession.updateMany({
        where: { userId: testUser.id },
        data: { isActive: false }
      })

      // Try to access protected route
      const protectedResponse = await request(app)
        .get('/api/users/me')
        .set('Cookie', cookies)
        .expect(401)

      expect(protectedResponse.body.message).toBe('Unauthorized')
    })

    it('should reject access token if session is expired', async () => {
      // First login to get cookies
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123!'
        })

      const cookies = loginResponse.headers['set-cookie']

      // Set session as expired
      await prisma.userSession.updateMany({
        where: { userId: testUser.id },
        data: { expiresAt: new Date(Date.now() - 1000) }
      })

      // Try to access protected route
      const protectedResponse = await request(app)
        .get('/api/users/me')
        .set('Cookie', cookies)
        .expect(401)

      expect(protectedResponse.body.message).toBe('Unauthorized')
    })
  })

  describe('OTP Verification', () => {
    it('should verify OTP and set emailVerified=true', async () => {
      // Create OTP record
      const otpHash = await require('bcryptjs').hash('123456', 12)
      await prisma.otpRecord.create({
        data: {
          email: 'test@example.com',
          otpHash,
          type: 'email_verification',
          expiresAt: new Date(Date.now() + 5 * 60 * 1000)
        }
      })

      // Verify OTP
      const response = await request(app)
        .post('/api/auth/otp/verify')
        .send({
          email: 'test@example.com',
          otp: '123456',
          type: 'email_verification'
        })
        .expect(200)

      expect(response.body.success).toBe(true)

      // Check user is verified
      const updatedUser = await prisma.user.findUnique({
        where: { id: testUser.id }
      })
      expect(updatedUser?.emailVerified).toBe(true)
    })
  })

  describe('Rate Limiting', () => {
    it('should enforce per-email login rate limits', async () => {
      // Mock clock for rate limiting
      const mockDate = new Date('2023-01-01T00:00:00Z')
      vi.useFakeTimers()
      vi.setSystemTime(mockDate)

      // Make multiple login attempts
      for (let i = 0; i < 21; i++) {
        const response = await request(app)
          .post('/api/auth/login')
          .send({
            email: 'test@example.com',
            password: 'wrongpassword'
          })

        if (i < 20) {
          expect(response.status).toBe(401)
        } else {
          expect(response.status).toBe(429)
          expect(response.body.error).toContain('Too many login attempts')
        }
      }

      vi.useRealTimers()
    })

    it('should enforce per-IP rate limits', async () => {
      // Mock clock for rate limiting
      const mockDate = new Date('2023-01-01T00:00:00Z')
      vi.useFakeTimers()
      vi.setSystemTime(mockDate)

      // Make multiple requests
      for (let i = 0; i < 101; i++) {
        const response = await request(app)
          .post('/api/auth/register')
          .send({
            email: `user${i}@example.com`,
            password: 'StrongPass123!',
            firstName: 'Test',
            lastName: 'User'
          })

        if (i < 100) {
          expect([201, 401]).toContain(response.status)
        } else {
          expect(response.status).toBe(429)
          expect(response.body.error).toContain('Too many requests')
        }
      }

      vi.useRealTimers()
    })
  })
})
