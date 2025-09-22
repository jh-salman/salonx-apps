import express from 'express'
import { subdomainMiddleware } from '../middleware/subdomain'
import { BrandService } from '../services/brandService'

const router = express.Router()

// Apply subdomain middleware to all routes
router.use(subdomainMiddleware)

// GET / - Brand homepage
router.get('/', async (req: any, res) => {
  try {
    const brand = req.brand
    
    if (!brand) {
      return res.status(404).json({
        success: false,
        error: 'Brand not found'
      })
    }
    
    res.json({
      success: true,
      data: {
        brand: {
          name: brand.name || 'Unknown Brand',
          description: brand.description || '',
          logo: brand.logo || '',
          theme: brand.theme || 'CLASSIC',
          fontFamily: brand.fontFamily || 'Inter',
          colors: brand.colorSchema || {},
          contact: {
            email: brand.email || '',
            phone: brand.phone || '',
            address: brand.address || '',
            city: brand.city || '',
            state: brand.state || '',
            country: brand.country || '',
            zipCode: brand.zipCode || ''
          },
          social: {
            website: brand.website || '',
            facebook: brand.facebook || '',
            instagram: brand.instagram || '',
            twitter: brand.twitter || ''
          }
        },
        services: brand.services || [],
        categories: brand.serviceCategories || []
      }
    })
  } catch (error) {
    console.error('Error in brand website route:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    })
  }
})

// GET /services - Get brand services
router.get('/services', async (req: any, res) => {
  try {
    if (!req.brand) {
      return res.status(404).json({
        success: false,
        error: 'Brand not found'
      })
    }
    
    const services = await BrandService.getBrandServices(req.brand.id)
    res.json({ success: true, data: services })
  } catch (error) {
    console.error('Error getting brand services:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    })
  }
})

// GET /categories - Get brand categories
router.get('/categories', async (req: any, res) => {
  try {
    if (!req.brand) {
      return res.status(404).json({
        success: false,
        error: 'Brand not found'
      })
    }
    
    const categories = await BrandService.getBrandCategories(req.brand.id)
    res.json({ success: true, data: categories })
  } catch (error) {
    console.error('Error getting brand categories:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    })
  }
})

export default router