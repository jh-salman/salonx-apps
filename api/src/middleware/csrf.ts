import { Request, Response, NextFunction } from 'express'
import { CustomError } from './errorHandler'
import { CookieHelpers } from '../utils/cookieHelpers'

export interface CSRFAuthRequest extends Request {
  csrfToken?: string
}

/**
 * CSRF Protection Middleware
 * Implements double-submit cookie pattern
 */
export const csrfProtection = (req: CSRFAuthRequest, res: Response, next: NextFunction) => {
  // Skip CSRF for safe methods (GET, HEAD, OPTIONS)
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next()
  }

  // Skip CSRF for auth endpoints (login, register, refresh)
  if (req.path.startsWith('/api/auth/')) {
    return next()
  }

  const cookieToken = req.cookies.csrf
  const headerToken = req.headers['x-csrf-token'] as string

  if (!cookieToken || !headerToken) {
    return next(new CustomError('CSRF token missing', 403))
  }

  if (!CookieHelpers.validateCSRFToken(cookieToken, headerToken)) {
    return next(new CustomError('Invalid CSRF token', 403))
  }

  // Store CSRF token in request for potential use
  req.csrfToken = cookieToken
  next()
}

/**
 * Generate and set CSRF token
 */
export const generateCSRF = (req: Request, res: Response, next: NextFunction) => {
  const csrfToken = CookieHelpers.generateCSRFToken()
  CookieHelpers.setCSRFToken(res, csrfToken)
  next()
}
