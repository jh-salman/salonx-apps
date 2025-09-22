import { Server, Socket } from 'socket.io'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'
import { CustomError } from '../middleware/errorHandler'

const prisma = new PrismaClient()

interface AuthenticatedSocket extends Socket {
  userId?: string
  tenantId?: string
  userRole?: string
}

export const setupSocketHandlers = (io: Server) => {
  // Authentication middleware for Socket.IO
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '')
      
      if (!token) {
        return next(new Error('Authentication error: No token provided'))
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any

      // Get user with tenant info
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        include: {
          memberships: {
            where: { isDefault: true },
            include: { tenant: true }
          }
        }
      })

      if (!user) {
        return next(new Error('Authentication error: User not found'))
      }

      socket.userId = user.id
      socket.tenantId = user.memberships[0]?.tenantId
      socket.userRole = user.memberships[0]?.role

      next()
    } catch (error) {
      next(new Error('Authentication error: Invalid token'))
    }
  })

  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`User ${socket.userId} connected to Socket.IO`)

    // Join tenant room
    if (socket.tenantId) {
      socket.join(`tenant:${socket.tenantId}`)
      console.log(`User ${socket.userId} joined tenant room: ${socket.tenantId}`)
    }

    // Join user-specific room
    socket.join(`user:${socket.userId}`)

    // Appointment Parking Events
    socket.on('appointment:park', async (data) => {
      try {
        const { appointmentId, reason } = data

        // Verify user has permission to park this appointment
        const appointment = await prisma.appointment.findFirst({
          where: {
            id: appointmentId,
            tenantId: socket.tenantId
          }
        })

        if (!appointment) {
          socket.emit('error', { message: 'Appointment not found' })
          return
        }

        // Park the appointment
        const updatedAppointment = await prisma.appointment.update({
          where: { id: appointmentId },
          data: {
            isParked: true,
            parkedBy: socket.userId,
            parkedAt: new Date(),
            parkReason: reason,
            status: 'parked'
          }
        })

        // Emit to all users in the tenant
        io.to(`tenant:${socket.tenantId}`).emit('appointment:parked', {
          appointmentId,
          parkedBy: socket.userId,
          parkedAt: updatedAppointment.parkedAt,
          parkReason: reason
        })

        console.log(`Appointment ${appointmentId} parked by user ${socket.userId}`)
      } catch (error) {
        socket.emit('error', { message: 'Failed to park appointment' })
        console.error('Error parking appointment:', error)
      }
    })

    socket.on('appointment:unpark', async (data) => {
      try {
        const { appointmentId } = data

        // Verify user has permission to unpark this appointment
        const appointment = await prisma.appointment.findFirst({
          where: {
            id: appointmentId,
            tenantId: socket.tenantId,
            parkedBy: socket.userId // Only the user who parked can unpark
          }
        })

        if (!appointment) {
          socket.emit('error', { message: 'Appointment not found or you cannot unpark this appointment' })
          return
        }

        // Unpark the appointment
        const updatedAppointment = await prisma.appointment.update({
          where: { id: appointmentId },
          data: {
            isParked: false,
            parkedBy: null,
            parkedAt: null,
            parkReason: null,
            status: 'scheduled'
          }
        })

        // Emit to all users in the tenant
        io.to(`tenant:${socket.tenantId}`).emit('appointment:unparked', {
          appointmentId,
          unparkedBy: socket.userId,
          unparkedAt: new Date()
        })

        console.log(`Appointment ${appointmentId} unparked by user ${socket.userId}`)
      } catch (error) {
        socket.emit('error', { message: 'Failed to unpark appointment' })
        console.error('Error unparking appointment:', error)
      }
    })

    // Timer Events
    socket.on('timer:start', async (data) => {
      try {
        const { appointmentId } = data

        const appointment = await prisma.appointment.findFirst({
          where: {
            id: appointmentId,
            tenantId: socket.tenantId
          }
        })

        if (!appointment) {
          socket.emit('error', { message: 'Appointment not found' })
          return
        }

        // Start timer
        const updatedAppointment = await prisma.appointment.update({
          where: { id: appointmentId },
          data: {
            timerStatus: 'running',
            timerStartedAt: new Date()
          }
        })

        // Emit to all users in the tenant
        io.to(`tenant:${socket.tenantId}`).emit('timer:started', {
          appointmentId,
          startedBy: socket.userId,
          startedAt: updatedAppointment.timerStartedAt
        })

        console.log(`Timer started for appointment ${appointmentId} by user ${socket.userId}`)
      } catch (error) {
        socket.emit('error', { message: 'Failed to start timer' })
        console.error('Error starting timer:', error)
      }
    })

    socket.on('timer:stop', async (data) => {
      try {
        const { appointmentId } = data

        const appointment = await prisma.appointment.findFirst({
          where: {
            id: appointmentId,
            tenantId: socket.tenantId
          }
        })

        if (!appointment) {
          socket.emit('error', { message: 'Appointment not found' })
          return
        }

        // Stop timer
        const now = new Date()
        const actualDuration = appointment.timerStartedAt 
          ? Math.round((now.getTime() - appointment.timerStartedAt.getTime()) / (1000 * 60))
          : 0

        const updatedAppointment = await prisma.appointment.update({
          where: { id: appointmentId },
          data: {
            timerStatus: 'completed',
            timerCompletedAt: now,
            actualDurationMin: actualDuration
          }
        })

        // Emit to all users in the tenant
        io.to(`tenant:${socket.tenantId}`).emit('timer:stopped', {
          appointmentId,
          stoppedBy: socket.userId,
          stoppedAt: now,
          actualDuration
        })

        console.log(`Timer stopped for appointment ${appointmentId} by user ${socket.userId}`)
      } catch (error) {
        socket.emit('error', { message: 'Failed to stop timer' })
        console.error('Error stopping timer:', error)
      }
    })

    socket.on('timer:pause', async (data) => {
      try {
        const { appointmentId } = data

        const appointment = await prisma.appointment.findFirst({
          where: {
            id: appointmentId,
            tenantId: socket.tenantId
          }
        })

        if (!appointment) {
          socket.emit('error', { message: 'Appointment not found' })
          return
        }

        // Pause timer
        const updatedAppointment = await prisma.appointment.update({
          where: { id: appointmentId },
          data: {
            timerStatus: 'paused',
            timerPausedAt: new Date()
          }
        })

        // Emit to all users in the tenant
        io.to(`tenant:${socket.tenantId}`).emit('timer:paused', {
          appointmentId,
          pausedBy: socket.userId,
          pausedAt: updatedAppointment.timerPausedAt
        })

        console.log(`Timer paused for appointment ${appointmentId} by user ${socket.userId}`)
      } catch (error) {
        socket.emit('error', { message: 'Failed to pause timer' })
        console.error('Error pausing timer:', error)
      }
    })

    // Real-time appointment updates
    socket.on('appointment:update', async (data) => {
      try {
        const { appointmentId, updates } = data

        const appointment = await prisma.appointment.findFirst({
          where: {
            id: appointmentId,
            tenantId: socket.tenantId
          }
        })

        if (!appointment) {
          socket.emit('error', { message: 'Appointment not found' })
          return
        }

        // Update appointment
        const updatedAppointment = await prisma.appointment.update({
          where: { id: appointmentId },
          data: updates
        })

        // Emit to all users in the tenant
        io.to(`tenant:${socket.tenantId}`).emit('appointment:updated', {
          appointmentId,
          updates,
          updatedBy: socket.userId,
          updatedAt: new Date()
        })

        console.log(`Appointment ${appointmentId} updated by user ${socket.userId}`)
      } catch (error) {
        socket.emit('error', { message: 'Failed to update appointment' })
        console.error('Error updating appointment:', error)
      }
    })

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`User ${socket.userId} disconnected from Socket.IO`)
    })
  })
}
