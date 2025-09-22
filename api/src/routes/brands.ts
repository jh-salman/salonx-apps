import express from 'express'
import { body, validationResult } from 'express-validator'
import { authenticate } from '../middleware/auth'
import { BrandService } from '../services/brandService'

const router = express.Router()

// Mock brands storage for testing
let mockBrands = []

// GET /api/brands - Get user's brands
router.get('/', authenticate, async (req, res, next) => {
  try {
    // Get user's actual brands from database
    const brands = await BrandService.getUserBrands(req.user!.id)
    res.json({ success: true, data: brands })
  } catch (error) {
    next(error)
  }
})

// POST /api/brands - Create new brand
router.post('/', authenticate, [
  body('name').isLength({ min: 2, max: 50 }),
  body('subdomain').isLength({ min: 2, max: 30 }).matches(/^[a-z0-9-]+$/),
  body('description').optional().isLength({ max: 500 })
], async (req, res, next) => {
  try {
    console.log('Brand creation request body:', req.body)
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      console.log('Validation errors:', errors.array())
      return res.status(400).json({ errors: errors.array() })
    }

    // Create brand using BrandService
    const brand = await BrandService.createBrand(req.user!.id, {
      name: req.body.name,
      subdomain: req.body.subdomain,
      description: req.body.description
    })
    
    res.status(201).json({ success: true, data: brand })
  } catch (error) {
    next(error)
  }
})

// GET /api/brands/:id - Get brand details
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const brand = await BrandService.getBrandById(req.params.id, req.user!.id)
    res.json({ success: true, data: brand })
  } catch (error) {
    next(error)
  }
})

// PUT /api/brands/:id - Update brand
router.put('/:id', authenticate, [
  body('name').optional().isLength({ min: 2, max: 50 }),
  body('description').optional().isLength({ max: 500 }),
  body('theme').optional().isIn(['CLASSIC', 'MODERN', 'ELEGANT', 'MINIMAL', 'VIBRANT', 'PROFESSIONAL']),
  body('fontFamily').optional().isLength({ min: 1, max: 50 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const brand = await BrandService.updateBrand(req.params.id, req.user!.id, req.body)
    res.json({ success: true, data: brand })
  } catch (error) {
    next(error)
  }
})

// PUT /api/brands/:id/colors - Update brand colors
router.put('/:id/colors', authenticate, [
  body('primary').isHexColor(),
  body('secondary').isHexColor(),
  body('accent').isHexColor(),
  body('background').isHexColor(),
  body('surface').isHexColor()
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const colors = await BrandService.updateBrandColors(req.params.id, req.user!.id, req.body)
    res.json({ success: true, data: colors })
  } catch (error) {
    next(error)
  }
})

// POST /api/brands/:id/services - Add service
router.post('/:id/services', authenticate, [
  body('name').isLength({ min: 2, max: 100 }),
  body('durationMin').isInt({ min: 15, max: 480 }), // 15 minutes to 8 hours
  body('priceCents').isInt({ min: 0 }),
  body('categoryId').isLength({ min: 1 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const service = await BrandService.addService(req.params.id, req.user!.id, req.body)
    res.status(201).json({ success: true, data: service })
  } catch (error) {
    next(error)
  }
})

// GET /api/brands/:id/services - Get brand services
router.get('/:id/services', authenticate, async (req, res, next) => {
  try {
    const services = await BrandService.getBrandServices(req.params.id)
    res.json({ success: true, data: services })
  } catch (error) {
    next(error)
  }
})

// POST /api/brands/:id/categories - Add service category
router.post('/:id/categories', authenticate, [
  body('name').isLength({ min: 2, max: 50 }),
  body('color').optional().isHexColor(),
  body('icon').optional().isLength({ max: 50 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const category = await BrandService.createServiceCategory(req.params.id, req.user!.id, req.body)
    res.status(201).json({ success: true, data: category })
  } catch (error) {
    next(error)
  }
})

// GET /api/brands/:id/categories - Get brand categories
router.get('/:id/categories', authenticate, async (req, res, next) => {
  try {
    const categories = await BrandService.getBrandCategories(req.params.id)
    res.json({ success: true, data: categories })
  } catch (error) {
    next(error)
  }
})

export default router