import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'
import { CustomError } from './errorHandler'

const prisma = new PrismaClient()

export interface AuthRequest extends Request {
  user?: {
    id: string
    email: string
    tenantId?: string | undefined
    role?: string | undefined
    sid?: string | undefined // Session ID for logout functionality
    memberships?: Array<{
      id: string
      userId: string
      tenantId: string
      role: string
      isDefault: boolean
      tenant: {
        id: string
        name: string
        domain: string
        subdomain?: string
      }
    }>
  }
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // Get token from httpOnly cookie or Authorization header
    const raw = req.cookies.access || req.header('Authorization')?.replace('Bearer ', '')
    if (!raw) {
      throw new CustomError('Unauthorized', 401)
    }

    // Strict JWT validation with clock tolerance (±60s) and issuer/audience validation
    const decoded = jwt.verify(raw, process.env.JWT_SECRET!, { 
      clockTolerance: 60, // ±60s clock skew tolerance
      issuer: 'salonx',
      audience: 'salonx.app'
    }) as any
    
    console.log('JWT decoded:', { sid: decoded.sid, sub: decoded.sub, typ: decoded.typ })

    // Enforce strict JWT claims validation
    if (decoded.typ !== 'access') {
      throw new CustomError('Unauthorized', 401)
    }

    // Honor nbf/iat/exp claims (handled by jwt.verify with clockTolerance)
    const now = Math.floor(Date.now() / 1000)
    if (decoded.exp && decoded.exp < now) {
      throw new CustomError('Unauthorized', 401)
    }

    // Strict session binding: exact session lookup with {id: sid, userId: sub, isActive: true, expiresAt > now}
    const session = await prisma.userSession.findFirst({
      where: { 
        id: decoded.sid, 
        userId: decoded.sub, 
        isActive: true, 
        expiresAt: { gt: new Date() } 
      }
    })

    if (!session) {
      console.log('Session not found:', { sid: decoded.sid, sub: decoded.sub })
      throw new CustomError('Unauthorized', 401)
    }

    // Get user with tenant info
    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      include: {
        memberships: {
          include: { tenant: true }
        }
      }
    })

    if (!user) {
      throw new CustomError('Unauthorized', 401)
    }

    // Attach user data with session ID and all tenant memberships
    // Attach user data with session ID and all tenant memberships
    req.user = {
      id: user.id,
      email: user.email,
      tenantId: user.memberships[0]?.tenantId || undefined,
      role: user.memberships[0]?.role || undefined,
      sid: decoded.sid, // Session ID for logout functionality
      memberships: user.memberships // Include all tenant memberships
    }

    // Set tenant context for the first membership
    req.tenant = user.memberships[0]?.tenant || undefined

    next()
  } catch (error) {
    // Centralized generic error handling - no information leakage
    next(new CustomError('Unauthorized', 401))
  }
}

export const requireTenant = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.tenant?.id) {
    return next(new CustomError('Tenant access required.', 403))
  }
  next()
}

// Middleware to switch tenant context
export const switchTenant = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const { tenantId } = req.params
  
  if (!tenantId) {
    return next(new CustomError('Tenant ID required.', 400))
  }
  
  // Check if user has access to this tenant
  const membership = req.user?.memberships?.find(m => m.tenantId === tenantId)
  
  if (!membership) {
    return next(new CustomError('Access denied to this tenant.', 403))
  }
  
  // Update user context with selected tenant
  req.user.tenantId = tenantId
  req.user.role = membership.role
  
  next()
}

export const requireRole = (allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user?.role || !allowedRoles.includes(req.user.role)) {
      return next(new CustomError('Insufficient permissions.', 403))
    }
    next()
  }
}

export const requireOwnerOrAdmin = requireRole(['Owner', 'Admin'])
export const requireStaffOrAbove = requireRole(['Owner', 'Admin', 'Manager', 'Staff'])

// Default auth middleware
export const auth = authenticate