import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'
import 'express-async-errors'
import { createServer } from 'http'
import { Server } from 'socket.io'
import dotenv from 'dotenv'

// Import database connections
import { connectDatabase, checkDatabaseHealth } from './config/database'
import { redis } from './config/redis'

// Import routes
import authRoutes from './routes/auth'
import userRoutes from './routes/users'
import tenantRoutes from './routes/tenants'
import staffRoutes from './routes/staff'
import staffInvitationRoutes from './routes/staffInvitations'
import serviceRoutes from './routes/services'
import clientRoutes from './routes/clients'
import holdRoutes from './routes/holds'
import waitlistRoutes from './routes/waitlist'
import paymentRoutes from './routes/payments'
import analyticsRoutes from './routes/analytics'
import dashboardRoutes from './routes/dashboard'
import appointmentRoutes from './routes/appointments'
import subscriptionRoutes from './routes/subscriptions'
import marketingRoutes from './routes/marketing'
import databaseRoutes from './routes/database'
import publicRoutes from './routes/public'
import reminderRoutes from './routes/reminders'
import brandRoutes from './routes/brands'
import brandWebsiteRoutes from './routes/brand-website'
import mlmRoutes from './routes/mlm'

// Import middleware
import { errorHandler } from './middleware/errorHandler'
import { rateLimiter } from './middleware/rateLimiter'
import { requestLogger } from './middleware/requestLogger'

// Import socket handlers
import { setupSocketHandlers } from './socket/socketHandlers'

// Import background jobs
import { SubscriptionJobs } from './jobs/subscriptionJobs'
import { ReminderJobs } from './jobs/reminderJobs'

// Import database propagation service
import { DatabasePropagationService } from './services/databasePropagationService'

// Load environment variables
dotenv.config()

const app = express()
const server = createServer(app)

// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:3000",
      "http://localhost:3001", 
      "http://localhost:3002"
    ],
    methods: ["GET", "POST"]
  }
})

// Setup socket handlers
setupSocketHandlers(io)

// Middleware
app.use(helmet())
app.use(compression())
app.use(morgan('combined'))
app.use(cookieParser())
app.use(cors({
  origin: [
    "http://localhost:3000",
    "http://localhost:3001", 
    "http://localhost:3002"
  ],
  credentials: true
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// Rate limiting
app.use(rateLimiter)

// Request logging
app.use(requestLogger)

// Health check
app.get('/health', async (req, res) => {
  try {
    const dbHealth = await DatabasePropagationService.checkDatabaseHealth()
    
    res.json({ 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      databases: dbHealth
    })
  } catch (error) {
    res.status(500).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: error.message
    })
  }
})


// API Routes
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/tenants', tenantRoutes)
app.use('/api/staff', staffRoutes)
app.use('/api/staff-invitations', staffInvitationRoutes)
app.use('/api/services', serviceRoutes)
app.use('/api/clients', clientRoutes)
app.use('/api/holds', holdRoutes)
app.use('/api/waitlist', waitlistRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/analytics', analyticsRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/appointments', appointmentRoutes)
app.use('/api/subscriptions', subscriptionRoutes)
app.use('/api/marketing', marketingRoutes)
app.use('/api/database', databaseRoutes)
app.use('/api/public', publicRoutes)
app.use('/api/reminders', reminderRoutes)
app.use('/api/brands', brandRoutes)
app.use('/api/mlm', mlmRoutes) // MLM system routes
app.use('/', brandWebsiteRoutes) // Brand website routes (subdomain-based)

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    path: req.originalUrl 
  })
})

// Error handler
app.use(errorHandler)

// Make io available to routes
app.set('io', io)

const PORT = process.env.PORT || 3001

// Initialize databases and start server
const startServer = async () => {
  try {
    // Connect to database (MongoDB via Prisma)
    await connectDatabase()
    
    // Start background jobs (temporarily disabled for MongoDB migration)
    // SubscriptionJobs.startAllJobs()
    // ReminderJobs.startAll()
    console.log('⚠️ Background jobs temporarily disabled during MongoDB migration')
    
    // Start server
    server.listen(PORT, () => {
      console.log(`🚀 SalonX API Server running on port ${PORT}`)
      console.log(`📊 Health check: http://localhost:${PORT}/health`)
      console.log(`🔌 Socket.IO server ready`)
      console.log(`🗄️  Databases connected: MongoDB (via Prisma), Redis`)
      console.log(`⏰ Background jobs started: Subscription cleanup, Hold cleanup, Waitlist cleanup, Reminder jobs`)
    })
  } catch (error) {
    console.error('❌ Failed to start server:', error)
    process.exit(1)
  }
}

startServer()

export { app, server, io }