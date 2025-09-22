import { Router } from 'express'
import { authenticate, requireTenant, requireStaffOrAbove } from '../middleware/auth'
import { requireActiveSubscription, requireFeature } from '../middleware/subscription'

const router = Router()

// Apply base middleware to all dashboard routes
router.use(authenticate)
router.use(requireTenant)
router.use(requireActiveSubscription)

// GET /api/dashboard - Dashboard data with tenant filtering
router.get('/', 
  requireFeature('dashboard:read'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      const tenantId = req.user!.tenantId
      
      // Get tenant-specific dashboard data
      const dashboardData = {
        totalAppointments: 0, // Will be fetched from database with tenantId filter
        totalRevenue: 0,      // Will be calculated from tenant's appointments
        totalClients: 0,      // Will be fetched from database with tenantId filter
        totalStaff: 0,        // Will be fetched from database with tenantId filter
        todayAppointments: 0, // Will be fetched from database with tenantId filter
        upcomingAppointments: 0, // Will be fetched from database with tenantId filter
        recentActivity: [],   // Will be fetched from database with tenantId filter
        tenantId: tenantId    // Include tenant ID for debugging
      }
      
      res.json({ 
        success: true,
        data: dashboardData 
      })
    } catch (error) {
      next(error)
    }
  }
)

export default router
