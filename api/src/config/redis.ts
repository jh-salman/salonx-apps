import { Redis } from 'ioredis'
import { logger } from '../middleware/requestLogger'

// Types and Interfaces
export interface SessionData {
  sessionId?: string // NEW: session ID for enhanced security
  accessToken: string
  refreshToken: string
  expiresAt: Date
  userId?: string // Legacy support
  email?: string // Legacy support
  tenantId?: string
  role?: string
  loginTime?: Date
  lastActivity?: Date
  deviceInfo?: {
    userAgent: string
    ip: string
    platform: string
  }
}

export interface AppointmentData {
  id: string
  clientId: string
  serviceId: string
  staffId: string
  startAt: Date
  endAt: Date
  status: string
  tenantId: string
  [key: string]: any
}

export interface TimerData {
  status: 'not_started' | 'running' | 'paused' | 'completed' | 'stopped'
  startedAt?: Date
  pausedAt?: Date
  completedAt?: Date
  totalPauseTime?: number
  pauseCount?: number
}

export interface ParkingData {
  parkedBy: string
  parkedAt: Date
  parkReason?: string
  expiresAt?: Date
}

export interface WaitlistData {
  id: string
  clientId: string
  serviceId: string
  preferredTime?: Date
  createdAt: Date
  priority?: number
  metadata?: Record<string, any>
}

export interface HoldData {
  id: string
  tenantId: string
  serviceId: string
  staffId: string
  startAt: Date
  endAt: Date
  clientId?: string
  expiresAt: Date
  metadata?: Record<string, any>
}

export interface RateLimitResult {
  count: number
  remaining: number
  resetIn: number
  isAllowed: boolean
}

export interface RedisKeyStats {
  key: string
  type: string
  ttl: number
  size: number
  exists: boolean
}

// Singleton Redis instance
let redisInstance: Redis | null = null

/**
 * Get singleton Redis instance
 * Ensures only one connection exists across hot reloads
 */
export const getRedisInstance = (): Redis => {
  if (!redisInstance) {
    const redisUrl = (typeof globalThis !== 'undefined' && (globalThis as any).process?.env?.REDIS_URL) || 'redis://localhost:6379'
    redisInstance = new Redis(redisUrl, {
      retryDelayOnFailover: 100,
      enableReadyCheck: false,
      maxRetriesPerRequest: null,
      lazyConnect: true,
      keepAlive: 30000,
      connectTimeout: 10000,
      commandTimeout: 5000,
    })

    redisInstance.on('connect', () => {
      logger.info('✅ Redis connected successfully')
    })

    redisInstance.on('error', (error: Error) => {
      logger.error('❌ Redis connection error:', error)
    })

    redisInstance.on('ready', () => {
      logger.info('✅ Redis ready for operations')
    })
  }
  return redisInstance
}

// Export the singleton instance
export const redis = getRedisInstance()

// Environment-based key prefix
const KEY_PREFIX = `salonx:${(typeof globalThis !== 'undefined' && (globalThis as any).process?.env?.NODE_ENV) || 'dev'}`

// Debug logging flag
const DEBUG_LOGGING = (typeof globalThis !== 'undefined' && (globalThis as any).process?.env?.REDIS_DEBUG) === 'true'

/**
 * Enhanced Redis Service with improved error handling, type safety, and performance
 */
export class RedisService {
  /**
   * Safe JSON parsing with error handling
   * @param data - JSON string to parse
   * @returns Parsed object or null if parsing fails
   */
  private static safeParse<T>(data: string | null): T | null {
    if (!data) return null
    try {
      return JSON.parse(data) as T
    } catch (error) {
      logger.error('Redis JSON parse error:', error)
      return null
    }
  }

  /**
   * Safe JSON stringification with error handling
   * @param data - Object to stringify
   * @returns JSON string or null if stringification fails
   */
  private static safeStringify(data: any): string | null {
    try {
      return JSON.stringify(data)
    } catch (error) {
      logger.error('Redis JSON stringify error:', error)
      return null
    }
  }

  /**
   * Generate namespaced key with environment prefix
   * @param parts - Key parts to join
   * @returns Namespaced key
   */
  private static getKey(...parts: string[]): string {
    return `${KEY_PREFIX}:${parts.join(':')}`
  }

  /**
   * Debug logging helper
   * @param operation - Operation being performed
   * @param key - Redis key
   * @param data - Additional data to log
   */
  private static debugLog(operation: string, key: string, data?: any): void {
    if (DEBUG_LOGGING) {
      logger.info(`[Redis ${operation}] Key: ${key}`, data ? `Data: ${JSON.stringify(data)}` : '')
    }
  }

  /**
   * Get Redis key statistics
   * @param key - Redis key to inspect
   * @returns Key statistics
   */
  static async getKeyStats(key: string): Promise<RedisKeyStats> {
    const fullKey = this.getKey(key)
    const pipeline = redis.pipeline()
    
    pipeline.type(fullKey)
    pipeline.ttl(fullKey)
    pipeline.strlen(fullKey)
    pipeline.exists(fullKey)
    
    const results = await pipeline.exec()
    
    return {
      key: fullKey,
      type: results?.[0]?.[1] as string || 'none',
      ttl: results?.[1]?.[1] as number || -1,
      size: results?.[2]?.[1] as number || 0,
      exists: (results?.[3]?.[1] as number) === 1
    }
  }

  // ==================== SESSION MANAGEMENT ====================

  /**
   * Set user session data
   * @param userId - User ID
   * @param sessionData - Session data to store
   * @param ttl - Time to live in seconds (default: 3600 = 1 hour)
   */
  static async setSession(userId: string, sessionData: SessionData, ttl: number = 3600): Promise<void> {
    const key = this.getKey('session', userId)
    const data = this.safeStringify(sessionData)
    
    if (!data) {
      throw new Error('Failed to stringify session data')
    }
    
    await redis.setex(key, ttl, data)
    this.debugLog('SET_SESSION', key, { ttl })
  }

  /**
   * Get user session data
   * @param userId - User ID
   * @returns Session data or null if not found
   */
  static async getSession<T = SessionData>(userId: string): Promise<T | null> {
    const key = this.getKey('session', userId)
    const data = await redis.get(key)
    const result = this.safeParse<T>(data)
    this.debugLog('GET_SESSION', key, { found: !!result })
    return result
  }

  /**
   * Delete user session
   * @param userId - User ID
   * @param sessionId - Optional session ID for specific session deletion
   */
  static async deleteSession(userId: string, sessionId?: string): Promise<void> {
    const key = this.getKey('session', userId)
    await redis.del(key)
    this.debugLog('DELETE_SESSION', key)
  }

  /**
   * Delete all sessions for a user
   * @param userId - User ID
   */
  static async deleteAllSessions(userId: string): Promise<void> {
    const key = this.getKey('session', userId)
    await redis.del(key)
    this.debugLog('DELETE_ALL_SESSIONS', key)
  }

  /**
   * Batch get multiple sessions
   * @param userIds - Array of user IDs
   * @returns Map of userId to session data
   */
  static async getSessionsBatch<T = SessionData>(userIds: string[]): Promise<Map<string, T>> {
    const pipeline = redis.pipeline()
    const keys = userIds.map(id => this.getKey('session', id))
    
    keys.forEach(key => pipeline.get(key))
    
    const results = await pipeline.exec()
    const sessions = new Map<string, T>()
    
    userIds.forEach((userId, index) => {
      const data = results?.[index]?.[1] as string | null
      const parsed = this.safeParse<T>(data)
      if (parsed) {
        sessions.set(userId, parsed)
      }
    })
    
    this.debugLog('GET_SESSIONS_BATCH', 'multiple', { count: sessions.size })
    return sessions
  }

  // ==================== APPOINTMENT CACHE ====================

  /**
   * Set appointment cache
   * @param tenantId - Tenant ID
   * @param appointmentId - Appointment ID
   * @param data - Appointment data
   * @param ttl - Time to live in seconds (default: 300 = 5 minutes)
   */
  static async setAppointmentCache(
    tenantId: string, 
    appointmentId: string, 
    data: AppointmentData, 
    ttl: number = 300
  ): Promise<void> {
    const key = this.getKey('appointment', tenantId, appointmentId)
    const jsonData = this.safeStringify(data)
    
    if (!jsonData) {
      throw new Error('Failed to stringify appointment data')
    }
    
    await redis.setex(key, ttl, jsonData)
    this.debugLog('SET_APPOINTMENT_CACHE', key, { ttl })
  }

  /**
   * Get appointment cache
   * @param tenantId - Tenant ID
   * @param appointmentId - Appointment ID
   * @returns Appointment data or null if not found
   */
  static async getAppointmentCache<T = AppointmentData>(
    tenantId: string, 
    appointmentId: string
  ): Promise<T | null> {
    const key = this.getKey('appointment', tenantId, appointmentId)
    const data = await redis.get(key)
    const result = this.safeParse<T>(data)
    this.debugLog('GET_APPOINTMENT_CACHE', key, { found: !!result })
    return result
  }

  /**
   * Delete appointment cache
   * @param tenantId - Tenant ID
   * @param appointmentId - Appointment ID
   */
  static async deleteAppointmentCache(tenantId: string, appointmentId: string): Promise<void> {
    const key = this.getKey('appointment', tenantId, appointmentId)
    await redis.del(key)
    this.debugLog('DELETE_APPOINTMENT_CACHE', key)
  }

  /**
   * Batch get multiple appointments
   * @param appointments - Array of {tenantId, appointmentId} objects
   * @returns Map of appointment keys to data
   */
  static async getAppointmentsBatch<T = AppointmentData>(
    appointments: Array<{tenantId: string, appointmentId: string}>
  ): Promise<Map<string, T>> {
    const pipeline = redis.pipeline()
    const keys = appointments.map(({tenantId, appointmentId}) => 
      this.getKey('appointment', tenantId, appointmentId)
    )
    
    keys.forEach(key => pipeline.get(key))
    
    const results = await pipeline.exec()
    const appointmentData = new Map<string, T>()
    
    appointments.forEach(({tenantId, appointmentId}, index) => {
      const data = results?.[index]?.[1] as string | null
      const parsed = this.safeParse<T>(data)
      if (parsed) {
        appointmentData.set(`${tenantId}:${appointmentId}`, parsed)
      }
    })
    
    this.debugLog('GET_APPOINTMENTS_BATCH', 'multiple', { count: appointmentData.size })
    return appointmentData
  }

  // ==================== AVAILABILITY CACHE ====================

  /**
   * Set availability cache
   * @param tenantId - Tenant ID
   * @param staffId - Staff ID
   * @param date - Date string (YYYY-MM-DD)
   * @param data - Availability data
   * @param ttl - Time to live in seconds (default: 300 = 5 minutes)
   */
  static async setAvailabilityCache(
    tenantId: string, 
    staffId: string, 
    date: string, 
    data: any, 
    ttl: number = 300
  ): Promise<void> {
    const key = this.getKey('availability', tenantId, staffId, date)
    const jsonData = this.safeStringify(data)
    
    if (!jsonData) {
      throw new Error('Failed to stringify availability data')
    }
    
    await redis.setex(key, ttl, jsonData)
    this.debugLog('SET_AVAILABILITY_CACHE', key, { ttl })
  }

  /**
   * Get availability cache
   * @param tenantId - Tenant ID
   * @param staffId - Staff ID
   * @param date - Date string (YYYY-MM-DD)
   * @returns Availability data or null if not found
   */
  static async getAvailabilityCache<T = any>(
    tenantId: string, 
    staffId: string, 
    date: string
  ): Promise<T | null> {
    const key = this.getKey('availability', tenantId, staffId, date)
    const data = await redis.get(key)
    const result = this.safeParse<T>(data)
    this.debugLog('GET_AVAILABILITY_CACHE', key, { found: !!result })
    return result
  }

  // ==================== TIMER MANAGEMENT ====================

  /**
   * Set active timer
   * @param tenantId - Tenant ID
   * @param appointmentId - Appointment ID
   * @param timerData - Timer data
   * @param ttl - Time to live in seconds (default: 86400 = 24 hours)
   */
  static async setActiveTimer(
    tenantId: string, 
    appointmentId: string, 
    timerData: TimerData, 
    ttl: number = 86400
  ): Promise<void> {
    const key = this.getKey('timer', tenantId, appointmentId)
    const jsonData = this.safeStringify(timerData)
    
    if (!jsonData) {
      throw new Error('Failed to stringify timer data')
    }
    
    await redis.setex(key, ttl, jsonData)
    this.debugLog('SET_ACTIVE_TIMER', key, { ttl })
  }

  /**
   * Get active timer
   * @param tenantId - Tenant ID
   * @param appointmentId - Appointment ID
   * @returns Timer data or null if not found
   */
  static async getActiveTimer<T = TimerData>(
    tenantId: string, 
    appointmentId: string
  ): Promise<T | null> {
    const key = this.getKey('timer', tenantId, appointmentId)
    const data = await redis.get(key)
    const result = this.safeParse<T>(data)
    this.debugLog('GET_ACTIVE_TIMER', key, { found: !!result })
    return result
  }

  /**
   * Delete active timer
   * @param tenantId - Tenant ID
   * @param appointmentId - Appointment ID
   */
  static async deleteActiveTimer(tenantId: string, appointmentId: string): Promise<void> {
    const key = this.getKey('timer', tenantId, appointmentId)
    await redis.del(key)
    this.debugLog('DELETE_ACTIVE_TIMER', key)
  }

  // ==================== PARKING SYSTEM ====================

  /**
   * Set parked appointment
   * @param tenantId - Tenant ID
   * @param appointmentId - Appointment ID
   * @param parkingData - Parking data
   * @param ttl - Time to live in seconds (default: 3600 = 1 hour)
   */
  static async setParkedAppointment(
    tenantId: string, 
    appointmentId: string, 
    parkingData: ParkingData, 
    ttl: number = 3600
  ): Promise<void> {
    const key = this.getKey('parked', tenantId, appointmentId)
    const jsonData = this.safeStringify(parkingData)
    
    if (!jsonData) {
      throw new Error('Failed to stringify parking data')
    }
    
    await redis.setex(key, ttl, jsonData)
    this.debugLog('SET_PARKED_APPOINTMENT', key, { ttl })
  }

  /**
   * Get parked appointment
   * @param tenantId - Tenant ID
   * @param appointmentId - Appointment ID
   * @returns Parking data or null if not found
   */
  static async getParkedAppointment<T = ParkingData>(
    tenantId: string, 
    appointmentId: string
  ): Promise<T | null> {
    const key = this.getKey('parked', tenantId, appointmentId)
    const data = await redis.get(key)
    const result = this.safeParse<T>(data)
    this.debugLog('GET_PARKED_APPOINTMENT', key, { found: !!result })
    return result
  }

  /**
   * Delete parked appointment
   * @param tenantId - Tenant ID
   * @param appointmentId - Appointment ID
   */
  static async deleteParkedAppointment(tenantId: string, appointmentId: string): Promise<void> {
    const key = this.getKey('parked', tenantId, appointmentId)
    await redis.del(key)
    this.debugLog('DELETE_PARKED_APPOINTMENT', key)
  }

  // ==================== RATE LIMITING ====================

  /**
   * Enhanced rate limiting with atomic operations
   * @param key - Rate limit key
   * @param maxRequests - Maximum requests allowed
   * @param window - Time window in seconds
   * @returns Rate limit result with count, remaining, and reset time
   */
  static async incrementRateLimit(
    key: string, 
    maxRequests: number, 
    window: number = 60
  ): Promise<RateLimitResult> {
    const fullKey = this.getKey('rate_limit', key)
    
    // Lua script for atomic rate limiting
    const luaScript = `
      local key = KEYS[1]
      local max_requests = tonumber(ARGV[1])
      local window = tonumber(ARGV[2])
      
      local current = redis.call('GET', key)
      if current == false then
        current = 0
      else
        current = tonumber(current)
      end
      
      if current < max_requests then
        local new_count = redis.call('INCR', key)
        if new_count == 1 then
          redis.call('EXPIRE', key, window)
        end
        local ttl = redis.call('TTL', key)
        return {new_count, max_requests - new_count, ttl, 1}
      else
        local ttl = redis.call('TTL', key)
        return {current, 0, ttl, 0}
      end
    `
    
    const result = await redis.eval(luaScript, 1, fullKey, maxRequests, window) as [number, number, number, number]
    const [count, remaining, resetIn, isAllowed] = result
    
    this.debugLog('RATE_LIMIT', fullKey, { count, remaining, resetIn, isAllowed: !!isAllowed })
    
    return {
      count,
      remaining,
      resetIn,
      isAllowed: isAllowed === 1
    }
  }

  // ==================== ANALYTICS CACHE ====================

  /**
   * Set analytics cache
   * @param tenantId - Tenant ID
   * @param type - Analytics type
   * @param data - Analytics data
   * @param ttl - Time to live in seconds (default: 3600 = 1 hour)
   */
  static async setAnalyticsCache(
    tenantId: string, 
    type: string, 
    data: any, 
    ttl: number = 3600
  ): Promise<void> {
    const key = this.getKey('analytics', tenantId, type)
    const jsonData = this.safeStringify(data)
    
    if (!jsonData) {
      throw new Error('Failed to stringify analytics data')
    }
    
    await redis.setex(key, ttl, jsonData)
    this.debugLog('SET_ANALYTICS_CACHE', key, { ttl })
  }

  /**
   * Get analytics cache
   * @param tenantId - Tenant ID
   * @param type - Analytics type
   * @returns Analytics data or null if not found
   */
  static async getAnalyticsCache<T = any>(tenantId: string, type: string): Promise<T | null> {
    const key = this.getKey('analytics', tenantId, type)
    const data = await redis.get(key)
    const result = this.safeParse<T>(data)
    this.debugLog('GET_ANALYTICS_CACHE', key, { found: !!result })
    return result
  }

  // ==================== HOLD SYSTEM ====================

  /**
   * Set hold data
   * @param tenantId - Tenant ID
   * @param holdId - Hold ID
   * @param holdData - Hold data
   * @param ttl - Time to live in seconds (default: 180 = 3 minutes)
   */
  static async setHold(
    tenantId: string, 
    holdId: string, 
    holdData: HoldData, 
    ttl: number = 180
  ): Promise<void> {
    const key = this.getKey('hold', tenantId, holdId)
    const jsonData = this.safeStringify(holdData)
    
    if (!jsonData) {
      throw new Error('Failed to stringify hold data')
    }
    
    await redis.setex(key, ttl, jsonData)
    this.debugLog('SET_HOLD', key, { ttl })
  }

  /**
   * Get hold data
   * @param tenantId - Tenant ID
   * @param holdId - Hold ID
   * @returns Hold data or null if not found
   */
  static async getHold<T = HoldData>(tenantId: string, holdId: string): Promise<T | null> {
    const key = this.getKey('hold', tenantId, holdId)
    const data = await redis.get(key)
    const result = this.safeParse<T>(data)
    this.debugLog('GET_HOLD', key, { found: !!result })
    return result
  }

  /**
   * Delete hold data
   * @param tenantId - Tenant ID
   * @param holdId - Hold ID
   */
  static async deleteHold(tenantId: string, holdId: string): Promise<void> {
    const key = this.getKey('hold', tenantId, holdId)
    await redis.del(key)
    this.debugLog('DELETE_HOLD', key)
  }

  // ==================== WAITLIST MANAGEMENT ====================

  /**
   * Add to waitlist
   * @param tenantId - Tenant ID
   * @param serviceId - Service ID
   * @param waitlistData - Waitlist data
   * @param ttl - Time to live in seconds (default: 86400 = 24 hours)
   */
  static async addToWaitlist(
    tenantId: string, 
    serviceId: string, 
    waitlistData: WaitlistData, 
    ttl: number = 86400
  ): Promise<void> {
    const key = this.getKey('waitlist', tenantId, serviceId)
    const jsonData = this.safeStringify(waitlistData)
    
    if (!jsonData) {
      throw new Error('Failed to stringify waitlist data')
    }
    
    await redis.lpush(key, jsonData)
    await redis.expire(key, ttl)
    this.debugLog('ADD_TO_WAITLIST', key, { ttl })
  }

  /**
   * Get waitlist
   * @param tenantId - Tenant ID
   * @param serviceId - Service ID
   * @returns Array of waitlist data
   */
  static async getWaitlist<T = WaitlistData>(tenantId: string, serviceId: string): Promise<T[]> {
    const key = this.getKey('waitlist', tenantId, serviceId)
    const data = await redis.lrange(key, 0, -1)
    const results = data.map((item: string) => this.safeParse<T>(item)).filter(Boolean) as T[]
    this.debugLog('GET_WAITLIST', key, { count: results.length })
    return results
  }

  /**
   * Remove from waitlist using Redis-native LREM operation
   * @param tenantId - Tenant ID
   * @param serviceId - Service ID
   * @param waitlistId - Waitlist ID to remove
   * @returns Number of items removed
   */
  static async removeFromWaitlist(
    tenantId: string, 
    serviceId: string, 
    waitlistId: string
  ): Promise<number> {
    const key = this.getKey('waitlist', tenantId, serviceId)
    
    // Lua script for efficient waitlist removal
    const luaScript = `
      local key = KEYS[1]
      local waitlist_id = ARGV[1]
      local removed = 0
      
      local items = redis.call('LRANGE', key, 0, -1)
      for i, item in ipairs(items) do
        local data = cjson.decode(item)
        if data.id == waitlist_id then
          redis.call('LREM', key, 1, item)
          removed = removed + 1
        end
      end
      
      return removed
    `
    
    const result = await redis.eval(luaScript, 1, key, waitlistId) as number
    this.debugLog('REMOVE_FROM_WAITLIST', key, { removed: result })
    return result
  }

  /**
   * Get waitlist position
   * @param tenantId - Tenant ID
   * @param serviceId - Service ID
   * @param waitlistId - Waitlist ID
   * @returns Position in waitlist (0-based) or -1 if not found
   */
  static async getWaitlistPosition(
    tenantId: string, 
    serviceId: string, 
    waitlistId: string
  ): Promise<number> {
    const key = this.getKey('waitlist', tenantId, serviceId)
    const data = await redis.lrange(key, 0, -1)
    
    for (let i = 0; i < data.length; i++) {
      const parsed = this.safeParse<WaitlistData>(data[i])
      if (parsed && parsed.id === waitlistId) {
        return i
      }
    }
    
    return -1
  }

  // ==================== UTILITY METHODS ====================

  /**
   * Flush all keys with current prefix (use with caution!)
   * @returns Number of keys deleted
   */
  static async flushAll(): Promise<number> {
    const pattern = `${KEY_PREFIX}:*`
    const keys = await redis.keys(pattern)
    
    if (keys.length > 0) {
      await redis.del(...keys)
    }
    
    this.debugLog('FLUSH_ALL', pattern, { deleted: keys.length })
    return keys.length
  }

  /**
   * Get all keys matching pattern
   * @param pattern - Key pattern to match
   * @returns Array of matching keys
   */
  static async getKeys(pattern: string): Promise<string[]> {
    const fullPattern = this.getKey(pattern)
    const keys = await redis.keys(fullPattern)
    this.debugLog('GET_KEYS', fullPattern, { count: keys.length })
    return keys
  }

  /**
   * Get Redis memory usage
   * @returns Memory usage information
   */
  static async getMemoryUsage(): Promise<any> {
    const info = await redis.memory('usage')
    return info
  }

  /**
   * Ping Redis connection
   * @returns Pong response
   */
  static async ping(): Promise<string> {
    return await redis.ping()
  }

  /**
   * Get Redis info
   * @returns Redis server information
   */
  static async getInfo(): Promise<string> {
    return await redis.info()
  }

  /**
   * Set if not exists with TTL (idempotency)
   * @param key - Redis key
   * @param value - Value to set
   * @param ttl - Time to live in seconds
   * @returns true if set, false if already exists
   */
  static async setNX(key: string, value: string, ttl: number): Promise<boolean> {
    const fullKey = this.getKey(key)
    const result = await redis.set(fullKey, value, 'EX', ttl, 'NX')
    const success = result === 'OK'
    this.debugLog('SET_NX', fullKey, { success, ttl })
    return success
  }

  /**
   * Delete specific key
   * @param key - Redis key to delete
   * @returns Number of keys deleted
   */
  static async del(key: string): Promise<number> {
    const fullKey = this.getKey(key)
    const result = await redis.del(fullKey)
    this.debugLog('DEL', fullKey, { deleted: result })
    return result
  }

  /**
   * Delete multiple keys
   * @param keys - Array of Redis keys to delete
   * @returns Number of keys deleted
   */
  static async delMultiple(keys: string[]): Promise<number> {
    if (keys.length === 0) return 0
    const fullKeys = keys.map(key => this.getKey(key))
    const result = await redis.del(...fullKeys)
    this.debugLog('DEL_MULTIPLE', 'multiple', { deleted: result, keys: fullKeys })
    return result
  }
}

// Graceful shutdown
if (typeof globalThis !== 'undefined' && (globalThis as any).process) {
  const process = (globalThis as any).process
  process.on('SIGINT', async () => {
    logger.info('🔄 Gracefully closing Redis connection...')
    await redis.quit()
    logger.info('✅ Redis connection closed')
  })

  process.on('SIGTERM', async () => {
    logger.info('🔄 Gracefully closing Redis connection...')
    await redis.quit()
    logger.info('✅ Redis connection closed')
  })
}