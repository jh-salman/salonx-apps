import mongoose from 'mongoose'

// MongoDB connection
export const connectMongoDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://salonx:salonx123@localhost:27017/salonx_analytics?authSource=admin'
    
    if (!mongoUri) {
      console.log('⚠️ MongoDB URI not provided, skipping MongoDB connection')
      return
    }
    
    await mongoose.connect(mongoUri)
    console.log('✅ MongoDB connected successfully')
  } catch (error) {
    console.error('❌ MongoDB connection error:', error)
    console.log('⚠️ Continuing without MongoDB connection')
    // Don't exit the process, just log the error
  }
}

// MongoDB Schemas
const RealtimeDataSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, index: true },
  eventType: { type: String, required: true },
  entityId: { type: String, required: true },
  data: { type: Object, required: true },
  timestamp: { type: Date, default: Date.now, index: true }
}, {
  timestamps: true
})

const AnalyticsSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, index: true },
  date: { type: Date, required: true, index: true },
  metrics: {
    revenue: { type: Number, default: 0 },
    appointments: { type: Number, default: 0 },
    staffPerformance: { type: Object, default: {} },
    clientAnalytics: { type: Object, default: {} }
  }
}, {
  timestamps: true
})

const TimerHistorySchema = new mongoose.Schema({
  tenantId: { type: String, required: true, index: true },
  appointmentId: { type: String, required: true, index: true },
  staffId: { type: String, required: true, index: true },
  clientId: { type: String, required: true, index: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date },
  scheduledDuration: { type: Number, required: true },
  actualDuration: { type: Number },
  status: { 
    type: String, 
    enum: ['not_started', 'running', 'paused', 'completed', 'stopped'],
    default: 'not_started'
  },
  pauseCount: { type: Number, default: 0 },
  totalPauseTime: { type: Number, default: 0 }
}, {
  timestamps: true
})

const DeviceActivitySchema = new mongoose.Schema({
  tenantId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  deviceId: { type: String, required: true, index: true },
  activity: { type: String, required: true },
  metadata: { type: Object, default: {} },
  timestamp: { type: Date, default: Date.now, index: true }
}, {
  timestamps: true
})

const NotificationLogSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, index: true },
  type: { 
    type: String, 
    enum: ['email', 'sms', 'push'],
    required: true 
  },
  recipient: { type: String, required: true },
  content: { type: Object, required: true },
  status: { 
    type: String, 
    enum: ['pending', 'sent', 'delivered', 'failed'],
    default: 'pending'
  },
  sentAt: { type: Date },
  deliveredAt: { type: Date },
  error: { type: String }
}, {
  timestamps: true
})

// Export models
export const RealtimeData = mongoose.model('RealtimeData', RealtimeDataSchema)
export const Analytics = mongoose.model('Analytics', AnalyticsSchema)
export const TimerHistory = mongoose.model('TimerHistory', TimerHistorySchema)
export const DeviceActivity = mongoose.model('DeviceActivity', DeviceActivitySchema)
export const NotificationLog = mongoose.model('NotificationLog', NotificationLogSchema)
