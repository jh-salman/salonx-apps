import { Request, Response, NextFunction } from 'express'
import { BrandService } from '../services/brandService'

export interface SubdomainRequest extends Request {
  brand?: any
}

export const subdomainMiddleware = async (req: SubdomainRequest, res: Response, next: NextFunction) => {
  try {
    const host = req.get('host') || ''
    const subdomain = host.split('.')[0]

    // Skip subdomain check for main domain
    if (host === 'salonx.com' || host === 'localhost:3001' || host.includes('localhost')) {
      return next()
    }

    // Get brand by subdomain
    const brand = await BrandService.getBrandBySubdomain(subdomain)
    
    if (!brand) {
      return res.status(404).json({ 
        success: false, 
        error: 'Brand not found',
        message: 'The requested brand website is not available'
      })
    }
    
    req.brand = brand
    next()
  } catch (error) {
    console.error('Subdomain middleware error:', error)
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error',
      message: 'Unable to process request'
    })
  }
}
