import { Response } from 'express'

// Cookie configuration constants
const COOKIE_CONFIG = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/'
}

// CSRF token configuration
const CSRF_COOKIE_CONFIG = {
  httpOnly: false, // Accessible to JavaScript for CSRF header
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/'
}

export class CookieHelpers {
  /**
   * Set access token cookie (15 minutes)
   */
  static setAccessToken(res: Response, token: string) {
    res.cookie('access', token, {
      ...COOKIE_CONFIG,
      maxAge: 15 * 60 * 1000, // 15 minutes
      expires: new Date(Date.now() + 15 * 60 * 1000)
    })
  }

  /**
   * Set refresh token cookie (7 days)
   */
  static setRefreshToken(res: Response, token: string) {
    res.cookie('refresh', token, {
      ...COOKIE_CONFIG,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    })
  }

  /**
   * Set remember me cookie (30 days)
   */
  static setRememberMe(res: Response, token: string) {
    res.cookie('rememberMe', token, {
      ...COOKIE_CONFIG,
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    })
  }

  /**
   * Set persistent login cookie (30 days)
   */
  static setPersistentLogin(res: Response, token: string) {
    res.cookie('persistentLogin', token, {
      ...COOKIE_CONFIG,
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    })
  }

  /**
   * Set CSRF token cookie (accessible to JavaScript)
   */
  static setCSRFToken(res: Response, token: string) {
    res.cookie('csrf', token, {
      ...CSRF_COOKIE_CONFIG,
      maxAge: 15 * 60 * 1000, // 15 minutes (same as access token)
      expires: new Date(Date.now() + 15 * 60 * 1000)
    })
  }

  /**
   * Clear all auth cookies
   */
  static clearAuthCookies(res: Response) {
    res.clearCookie('access', COOKIE_CONFIG)
    res.clearCookie('refresh', COOKIE_CONFIG)
    res.clearCookie('csrf', CSRF_COOKIE_CONFIG)
    res.clearCookie('rememberMe', COOKIE_CONFIG)
    res.clearCookie('persistentLogin', COOKIE_CONFIG)
  }

  /**
   * Clear specific auth cookie
   */
  static clearAccessToken(res: Response) {
    res.clearCookie('access', COOKIE_CONFIG)
  }

  /**
   * Clear refresh token cookie
   */
  static clearRefreshToken(res: Response) {
    res.clearCookie('refresh', COOKIE_CONFIG)
  }

  /**
   * Clear remember me cookie
   */
  static clearRememberMe(res: Response) {
    res.clearCookie('rememberMe', COOKIE_CONFIG)
  }

  /**
   * Clear persistent login cookie
   */
  static clearPersistentLogin(res: Response) {
    res.clearCookie('persistentLogin', COOKIE_CONFIG)
  }

  /**
   * Generate CSRF token
   */
  static generateCSRFToken(): string {
    return require('crypto').randomBytes(32).toString('hex')
  }

  /**
   * Validate CSRF token
   */
  static validateCSRFToken(cookieToken: string, headerToken: string): boolean {
    return cookieToken === headerToken && cookieToken.length === 64
  }
}
