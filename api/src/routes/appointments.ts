import { Router } from 'express'
import { authenticate, requireTenant, requireStaffOrAbove } from '../middleware/auth'
import { requireActiveSubscription, requireFeature } from '../middleware/subscription'

const router = Router()

// Apply base middleware to all appointment routes
router.use(authenticate)
router.use(requireTenant)
router.use(requireActiveSubscription)

// GET /api/appointments - Get appointments with tenant filtering
router.get('/', 
  requireFeature('appointments:read'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      const { startDate, endDate } = req.query
      const tenantId = req.user!.tenantId
      
      // TODO: Fetch appointments from database with tenantId filter
      // const appointments = await prisma.appointment.findMany({
      //   where: { 
      //     tenantId: tenantId,
      //     startTime: {
      //       gte: startDate ? new Date(startDate as string) : undefined,
      //       lte: endDate ? new Date(endDate as string) : undefined
      //     }
      //   }
      // })
      
      // Mock appointments data for now (will be replaced with database query)
      const appointments = []
      
      res.json({ 
        success: true,
        data: appointments,
        tenantId: tenantId // Include tenant ID for debugging
      })
    } catch (error) {
      next(error)
    }
  }
)

// POST /api/appointments - Create appointment with tenant filtering
router.post('/', 
  requireFeature('appointments:create'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      const appointmentData = req.body
      const tenantId = req.user!.tenantId
      
      // TODO: Create appointment in database with tenantId
      // const newAppointment = await prisma.appointment.create({
      //   data: {
      //     ...appointmentData,
      //     tenantId: tenantId
      //   }
      // })
      
      // Mock appointment creation for now (will be replaced with database query)
      const newAppointment = {
        id: Date.now(),
        ...appointmentData,
        tenantId: tenantId, // Include tenant ID
        createdAt: new Date().toISOString()
      }
      
      res.json({ 
        success: true,
        data: newAppointment 
      })
    } catch (error) {
      next(error)
    }
  }
)

// PUT /api/appointments/:id - Update appointment with tenant filtering
router.put('/:id', 
  requireFeature('appointments:update'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      const { id } = req.params
      const updateData = req.body
      const tenantId = req.user!.tenantId
      
      // TODO: Update appointment in database with tenantId filter
      // const updatedAppointment = await prisma.appointment.update({
      //   where: { 
      //     id: parseInt(id),
      //     tenantId: tenantId // Ensure user can only update their tenant's appointments
      //   },
      //   data: updateData
      // })
      
      // Mock appointment update for now (will be replaced with database query)
      const updatedAppointment = {
        id: parseInt(id),
        ...updateData,
        tenantId: tenantId, // Include tenant ID
        updatedAt: new Date().toISOString()
      }
      
      res.json({ 
        success: true,
        data: updatedAppointment 
      })
    } catch (error) {
      next(error)
    }
  }
)

// DELETE /api/appointments/:id - Delete appointment with tenant filtering
router.delete('/:id', 
  requireFeature('appointments:delete'),
  requireStaffOrAbove, 
  async (req, res, next) => {
    try {
      const { id } = req.params
      const tenantId = req.user!.tenantId
      
      // TODO: Delete appointment from database with tenantId filter
      // await prisma.appointment.delete({
      //   where: { 
      //     id: parseInt(id),
      //     tenantId: tenantId // Ensure user can only delete their tenant's appointments
      //   }
      // })
      
      // Mock appointment deletion for now (will be replaced with database query)
      res.json({ 
        success: true,
        message: 'Appointment deleted successfully',
        tenantId: tenantId // Include tenant ID for debugging
      })
    } catch (error) {
      next(error)
    }
  }
)

export default router
