import { PrismaClient } from '@prisma/client'

// Prisma client instance
export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
  errorFormat: 'pretty',
})

// Database connection
export const connectDatabase = async () => {
  try {
    await prisma.$connect()
    console.log('✅ MongoDB connected successfully via Prisma')
  } catch (error) {
    console.error('❌ MongoDB connection error:', error)
    process.exit(1)
  }
}

// Graceful shutdown
export const disconnectDatabase = async () => {
  try {
    await prisma.$disconnect()
    console.log('✅ MongoDB disconnected successfully')
  } catch (error) {
    console.error('❌ MongoDB disconnection error:', error)
  }
}

// Database health check
export const checkDatabaseHealth = async () => {
  try {
    // MongoDB health check - try to count users
    await prisma.user.count()
    return { status: 'healthy', timestamp: new Date().toISOString() }
  } catch (error: any) {
    return { status: 'unhealthy', error: error.message, timestamp: new Date().toISOString() }
  }
}
