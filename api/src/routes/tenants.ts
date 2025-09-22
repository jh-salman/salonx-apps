import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import { authenticate, requireTenant, requireOwnerOrAdmin } from '../middleware/auth'
import { requireActiveSubscription } from '../middleware/subscription'
import { TenantService } from '../services/tenantService'
import { AuthRequest } from '../types'

const router = Router()

// POST /api/tenants - Create new tenant (for new users)
router.post('/', authenticate, [
  body('name').trim().isLength({ min: 2, max: 100 }),
  body('domain').trim().isLength({ min: 2, max: 50 }).matches(/^[a-z0-9-]+$/),
  body('address').trim().isLength({ min: 5, max: 200 }),
  body('phone').trim().isLength({ min: 10, max: 20 }),
  body('email').isEmail().normalizeEmail(),
  body('website').optional().isURL(),
  body('timezone').trim().isLength({ min: 1 }),
  body('currency').trim().isLength({ min: 3, max: 3 })
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const tenant = await TenantService.createTenant(req.user!.id, req.body)
    
    res.status(201).json({
      success: true,
      message: 'Tenant created successfully',
      data: tenant
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/tenants - Get user's tenants
router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const tenants = await TenantService.getUserTenants(req.user!.id)
    
    res.json({
      success: true,
      data: tenants
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/tenants/:id - Get specific tenant info
router.get('/:id', authenticate, requireTenant, async (req: AuthRequest, res, next) => {
  try {
    const tenant = await TenantService.getTenantById(req.params.id)
    
    res.json({
      success: true,
      data: tenant
    })
  } catch (error) {
    next(error)
  }
})

// PUT /api/tenants/:id - Update tenant
router.put('/:id', authenticate, requireTenant, requireOwnerOrAdmin, [
  body('name').optional().trim().isLength({ min: 2, max: 100 }),
  body('address').optional().trim().isLength({ min: 5, max: 200 }),
  body('phone').optional().trim().isLength({ min: 10, max: 20 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('website').optional().isURL(),
  body('timezone').optional().trim().isLength({ min: 1 }),
  body('currency').optional().trim().isLength({ min: 3, max: 3 })
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const tenant = await TenantService.updateTenant(req.params.id, req.body)
    
    res.json({
      success: true,
      message: 'Tenant updated successfully',
      data: tenant
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/tenants/:id/switch - Switch default tenant
router.post('/:id/switch', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const tenantId = req.params.id
    
    // Check if user has access to this tenant
    const membership = req.user?.memberships?.find(m => m.tenantId === tenantId)
    
    if (!membership) {
      return res.status(403).json({
        success: false,
        error: 'Access denied to this tenant'
      })
    }
    
    await TenantService.switchDefaultTenant(req.user!.id, tenantId)
    
    res.json({
      success: true,
      message: 'Default tenant switched successfully',
      data: {
        tenantId: tenantId,
        tenantName: membership.tenant.name,
        role: membership.role
      }
    })
  } catch (error) {
    next(error)
  }
})

export default router
