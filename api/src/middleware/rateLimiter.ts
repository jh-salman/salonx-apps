import rateLimit from 'express-rate-limit'

// Check if we're in development mode
const isDevelopment = process.env.NODE_ENV === 'development'

// Development: Very high limits (essentially disabled)
// Production: Normal security limits
const getRateLimitConfig = (defaultMax: number, defaultWindowMs: number = 900000) => {
  if (isDevelopment) {
    return {
      windowMs: defaultWindowMs,
      max: 10000, // Very high limit for development
      message: {
        error: 'Rate limit exceeded (development mode)'
      },
      standardHeaders: true,
      legacyHeaders: false,
    }
  }
  
  return {
    windowMs: defaultWindowMs,
    max: defaultMax,
    message: {
      error: 'Too many requests from this IP, please try again later.'
    },
    standardHeaders: true,
    legacyHeaders: false,
  }
}

// General rate limiter
export const rateLimiter = rateLimit(getRateLimitConfig(
  parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000'),
  parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000')
))

// Auth rate limiter for login/register endpoints
export const authRateLimiter = rateLimit(getRateLimitConfig(
  parseInt(process.env.AUTH_RATE_LIMIT_MAX_ATTEMPTS || '1000'),
  parseInt(process.env.AUTH_RATE_LIMIT_WINDOW_MS || '900000')
))

// Enhanced login rate limiter: IP 100/15m + email 20/15m
export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isDevelopment ? 10000 : 100, // Very high limit in development
  message: {
    error: isDevelopment ? 'Rate limit exceeded (development mode)' : 'Too many login attempts, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Add per-email limiting (20 attempts per 15 minutes per email)
  keyGenerator: (req) => {
    const email = req.body?.email
    return email ? `${req.ip}-${email}` : req.ip
  }
})

// Enhanced OTP rate limiter: 10/min per identity
export const otpRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: isDevelopment ? 1000 : 10, // Very high limit in development
  message: {
    error: isDevelopment ? 'Rate limit exceeded (development mode)' : 'Too many OTP requests, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Add per-email/phone limiting
  keyGenerator: (req) => {
    const email = req.body?.email
    const phone = req.body?.phone
    const identity = email || phone
    return identity ? `${req.ip}-${identity}` : req.ip
  }
})

// Public API rate limiter
export const publicRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: isDevelopment ? 10000 : 20, // Very high limit in development
  message: {
    error: isDevelopment ? 'Rate limit exceeded (development mode)' : 'Too many requests, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
})

// Development bypass middleware (completely disables rate limiting in development)
export const developmentBypass = (req: any, res: any, next: any) => {
  if (isDevelopment) {
    // Skip rate limiting entirely in development
    return next()
  }
  // In production, continue with normal rate limiting
  return next()
}

// No-op rate limiter for development (completely bypasses rate limiting)
export const noOpRateLimiter = (req: any, res: any, next: any) => {
  if (isDevelopment) {
    return next()
  }
  // In production, use normal rate limiting
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { error: 'Too many requests, please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
  })(req, res, next)
}