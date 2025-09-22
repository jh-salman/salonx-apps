import axios, { AxiosInstance, AxiosResponse } from 'axios'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // Increased timeout for MongoDB Atlas
  withCredentials: true, // Important for cookies
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      try {
        const refreshToken = localStorage.getItem('refreshToken')
        if (refreshToken) {
          const response = await axios.post(`${API_BASE_URL}/api/auth/refresh`, {
            refreshToken,
          })

          const { accessToken, refreshToken: newRefreshToken } = response.data.data
          localStorage.setItem('accessToken', accessToken)
          localStorage.setItem('refreshToken', newRefreshToken)

          originalRequest.headers.Authorization = `Bearer ${accessToken}`
          return api(originalRequest)
        }
      } catch (refreshError) {
        console.error('Token refresh failed:', refreshError)
        localStorage.removeItem('accessToken')
        localStorage.removeItem('refreshToken')
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  }
)

// Types
export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  phone?: string
  emailVerified: boolean
  phoneVerified: boolean
  faceEnabled: boolean
  firstLoginOtpSent: boolean
  subscriptionId?: string
  createdAt: string
  subscription?: {
    id: string
    plan: string
    status: string
    expiresAt: string
  }
  memberships?: Array<{
    id: string
    role: string
    isDefault: boolean
    tenant: {
      id: string
      name: string
      domain: string
    }
  }>
}

export interface AuthResponse {
  success: boolean
  message: string
  data?: {
    user: User
    tokens?: {
      accessToken: string
      refreshToken: string
    }
  }
  requiresEmailVerification?: boolean
  requiresOTPVerification?: boolean
  email?: string
}

export interface OTPResponse {
  success: boolean
  message: string
  data?: any
}

// Auth API functions
export const authAPI = {
  // Register
  register: async (data: {
    email: string
    password: string
    firstName: string
    lastName: string
    phone?: string
    tenantName?: string
  }): Promise<AuthResponse> => {
    const response = await api.post('/api/auth/register', data)
    return response.data
  },

  // Complete signup (OTP verification)
  completeSignup: async (data: {
    email: string
    otp: string
  }): Promise<AuthResponse> => {
    const response = await api.post('/api/auth/complete-signup', data)
    return response.data
  },

  // Web login (OTP-required)
  webLogin: async (data: {
    email: string
    password: string
    rememberMe?: boolean
  }): Promise<AuthResponse> => {
    const response = await api.post('/api/auth/web-login', data)
    return response.data
  },

  // Verify login OTP (NEW)
  verifyLoginOTP: async (data: {
    email: string
    otp: string
    rememberMe?: boolean
  }): Promise<AuthResponse> => {
    const response = await api.post('/api/auth/verify-login-otp', data)
    return response.data
  },

  // Mobile login (for mobile apps)
  login: async (data: {
    email: string
    password: string
    faceData?: string
  }): Promise<AuthResponse> => {
    const response = await api.post('/api/auth/login', data)
    return response.data
  },

  // Send OTP
  sendOTP: async (data: {
    email: string
    type: 'email_verification' | 'login' | 'password_reset' | 'phone_verification' | 'booking'
  }): Promise<OTPResponse> => {
    const response = await api.post('/api/auth/otp/send', data)
    return response.data
  },

  // Verify OTP
  verifyOTP: async (data: {
    email: string
    otp: string
    type: 'email_verification' | 'login' | 'password_reset' | 'phone_verification' | 'booking'
  }): Promise<OTPResponse> => {
    const response = await api.post('/api/auth/otp/verify', data)
    return response.data
  },

  // Refresh token
  refreshToken: async (data: { refreshToken: string }): Promise<AuthResponse> => {
    const response = await api.post('/api/auth/refresh', data)
    return response.data
  },

  // Logout
  logout: async (): Promise<OTPResponse> => {
    const response = await api.post('/api/auth/logout')
    return response.data
  },

  // Logout all sessions
  logoutAll: async (): Promise<OTPResponse> => {
    const response = await api.post('/api/auth/logout-all')
    return response.data
  },

  // Get user profile
  getProfile: async (): Promise<AuthResponse> => {
    const response = await api.get('/api/auth/me')
    return response.data
  },

  // Face recognition setup
  setupFaceRecognition: async (data: { faceData: string }): Promise<OTPResponse> => {
    const response = await api.post('/api/auth/setup-face-first-login', data)
    return response.data
  },

  // Face login
  faceLogin: async (data: { email: string; faceData: string }): Promise<AuthResponse> => {
    const response = await api.post('/api/auth/face-login', data)
    return response.data
  },

  // Complete first login
  completeFirstLogin: async (data: { email: string; otp: string }): Promise<AuthResponse> => {
    const response = await api.post('/api/auth/complete-first-login', data)
    return response.data
  },

  // Setup face after first login
  setupFaceAfterFirstLogin: async (data: { faceData: string }): Promise<OTPResponse> => {
    const response = await api.post('/api/auth/setup-face-first-login', data)
    return response.data
  },

  // Setup password after first login
  setupPasswordAfterFirstLogin: async (): Promise<OTPResponse> => {
    const response = await api.post('/api/auth/setup-password-first-login')
    return response.data
  },

  // Handle first login options
  handleFirstLoginOptions: async (data: { email: string; otp: string }): Promise<AuthResponse> => {
    const response = await api.post('/api/auth/first-login-options', data)
    return response.data
  },
}

// Tenant API functions (legacy - use brandAPI instead)
export const tenantAPILegacy = {
  // Get user tenants
  getTenants: async (): Promise<any> => {
    const response = await api.get('/api/tenants')
    return response.data
  },

  // Create tenant
  createTenant: async (data: { name: string; domain: string }): Promise<any> => {
    const response = await api.post('/api/tenants', data)
    return response.data
  },

  // Update tenant
  updateTenant: async (id: string, data: any): Promise<any> => {
    const response = await api.put(`/api/tenants/${id}`, data)
    return response.data
  },

  // Delete tenant
  deleteTenant: async (id: string): Promise<any> => {
    const response = await api.delete(`/api/tenants/${id}`)
    return response.data
  },
}

// Staff API functions
export const staffAPI = {
  // Get staff members
  getStaff: async (tenantId: string): Promise<any> => {
    const response = await api.get(`/api/staff?tenantId=${tenantId}`)
    return response.data
  },

  // Get all staff (alias)
  getAll: async (): Promise<any> => {
    const response = await api.get('/api/staff')
    return response.data
  },

  // Invite staff
  inviteStaff: async (data: { email: string; role: string; tenantId: string }): Promise<any> => {
    const response = await api.post('/api/staff/invitations', data)
    return response.data
  },

  // Accept invitation
  acceptInvitation: async (token: string, data: { password: string }): Promise<any> => {
    const response = await api.post(`/api/staff/invitations/${token}/accept`, data)
    return response.data
  },
}

// Services API functions
export const servicesAPI = {
  // Get services
  getServices: async (tenantId: string): Promise<any> => {
    const response = await api.get(`/api/services?tenantId=${tenantId}`)
    return response.data
  },

  // Get all services (alias)
  getAll: async (): Promise<any> => {
    const response = await api.get('/api/services')
    return response.data
  },

  // Create service
  createService: async (data: any): Promise<any> => {
    const response = await api.post('/api/services', data)
    return response.data
  },

  // Update service
  updateService: async (id: string, data: any): Promise<any> => {
    const response = await api.put(`/api/services/${id}`, data)
    return response.data
  },

  // Delete service
  deleteService: async (id: string): Promise<any> => {
    const response = await api.delete(`/api/services/${id}`)
    return response.data
  },

  // Delete service (alias)
  delete: async (id: string): Promise<any> => {
    const response = await api.delete(`/api/services/${id}`)
    return response.data
  },
}

// Clients API functions
export const clientsAPI = {
  // Get clients
  getClients: async (tenantId: string): Promise<any> => {
    const response = await api.get(`/api/clients?tenantId=${tenantId}`)
    return response.data
  },

  // Get all clients (alias)
  getAll: async (): Promise<any> => {
    const response = await api.get('/api/clients')
    return response.data
  },

  // Create client
  createClient: async (data: any): Promise<any> => {
    const response = await api.post('/api/clients', data)
    return response.data
  },

  // Create client (alias)
  create: async (data: any): Promise<any> => {
    const response = await api.post('/api/clients', data)
    return response.data
  },

  // Update client
  updateClient: async (id: string, data: any): Promise<any> => {
    const response = await api.put(`/api/clients/${id}`, data)
    return response.data
  },

  // Delete client
  deleteClient: async (id: string): Promise<any> => {
    const response = await api.delete(`/api/clients/${id}`)
    return response.data
  },

  // Delete client (alias)
  delete: async (id: string): Promise<any> => {
    const response = await api.delete(`/api/clients/${id}`)
    return response.data
  },
}

// Analytics API functions
export const analyticsAPI = {
  // Get dashboard analytics
  getDashboardAnalytics: async (tenantId: string, period: string = '30d'): Promise<any> => {
    const response = await api.get(`/api/analytics/dashboard?tenantId=${tenantId}&period=${period}`)
    return response.data
  },

  // Get revenue analytics
  getRevenueAnalytics: async (tenantId: string, period: string = '30d'): Promise<any> => {
    const response = await api.get(`/api/analytics/revenue?tenantId=${tenantId}&period=${period}`)
    return response.data
  },

  // Get staff performance
  getStaffPerformance: async (tenantId: string, period: string = '30d'): Promise<any> => {
    const response = await api.get(`/api/analytics/staff-performance?tenantId=${tenantId}&period=${period}`)
    return response.data
  },
}

// Payments API functions
export const paymentsAPI = {
  // Get payments
  getPayments: async (tenantId: string): Promise<any> => {
    const response = await api.get(`/api/payments?tenantId=${tenantId}`)
    return response.data
  },

  // Create payment
  createPayment: async (data: any): Promise<any> => {
    const response = await api.post('/api/payments', data)
    return response.data
  },

  // Update payment
  updatePayment: async (id: string, data: any): Promise<any> => {
    const response = await api.put(`/api/payments/${id}`, data)
    return response.data
  },

  // Delete payment
  deletePayment: async (id: string): Promise<any> => {
    const response = await api.delete(`/api/payments/${id}`)
    return response.data
  },
}

// Marketing API functions
export const marketingAPI = {
  // Get campaigns
  getCampaigns: async (tenantId: string): Promise<any> => {
    const response = await api.get(`/api/marketing/campaigns?tenantId=${tenantId}`)
    return response.data
  },

  // Create campaign
  createCampaign: async (data: any): Promise<any> => {
    const response = await api.post('/api/marketing/campaigns', data)
    return response.data
  },

  // Update campaign
  updateCampaign: async (id: string, data: any): Promise<any> => {
    const response = await api.put(`/api/marketing/campaigns/${id}`, data)
    return response.data
  },

  // Delete campaign
  deleteCampaign: async (id: string): Promise<any> => {
    const response = await api.delete(`/api/marketing/campaigns/${id}`)
    return response.data
  },
}

// Reminders API functions
export const remindersAPI = {
  // Get reminders
  getReminders: async (tenantId: string): Promise<any> => {
    const response = await api.get(`/api/reminders?tenantId=${tenantId}`)
    return response.data
  },

  // Create reminder
  createReminder: async (data: any): Promise<any> => {
    const response = await api.post('/api/reminders', data)
    return response.data
  },

  // Update reminder
  updateReminder: async (id: string, data: any): Promise<any> => {
    const response = await api.put(`/api/reminders/${id}`, data)
    return response.data
  },

  // Delete reminder
  deleteReminder: async (id: string): Promise<any> => {
    const response = await api.delete(`/api/reminders/${id}`)
    return response.data
  },
}

// Waitlist API functions
export const waitlistAPI = {
  // Get waitlist
  getWaitlist: async (tenantId: string): Promise<any> => {
    const response = await api.get(`/api/waitlist?tenantId=${tenantId}`)
    return response.data
  },

  // Add to waitlist
  addToWaitlist: async (data: any): Promise<any> => {
    const response = await api.post('/api/waitlist', data)
    return response.data
  },

  // Remove from waitlist
  removeFromWaitlist: async (id: string): Promise<any> => {
    const response = await api.delete(`/api/waitlist/${id}`)
    return response.data
  },
}

// Holds API functions
export const holdsAPI = {
  // Get holds
  getHolds: async (tenantId: string): Promise<any> => {
    const response = await api.get(`/api/holds?tenantId=${tenantId}`)
    return response.data
  },

  // Create hold
  createHold: async (data: any): Promise<any> => {
    const response = await api.post('/api/holds', data)
    return response.data
  },

  // Update hold
  updateHold: async (id: string, data: any): Promise<any> => {
    const response = await api.put(`/api/holds/${id}`, data)
    return response.data
  },

  // Delete hold
  deleteHold: async (id: string): Promise<any> => {
    const response = await api.delete(`/api/holds/${id}`)
    return response.data
  },
}

// Dashboard API functions
export const dashboardAPI = {
  // Get dashboard data
  getDashboardData: async (): Promise<any> => {
    const response = await api.get('/api/dashboard')
    return response.data
  },

  // Get appointments
  getAppointments: async (params: any): Promise<any> => {
    const response = await api.get('/api/appointments', { params })
    return response.data
  },

  // Get basic analytics
  getBasicAnalytics: async (): Promise<any> => {
    const response = await api.get('/api/analytics/basic')
    return response.data
  },

  // Get advanced analytics
  getAdvancedAnalytics: async (): Promise<any> => {
    const response = await api.get('/api/analytics/advanced')
    return response.data
  },

  // Get staff
  getStaff: async (tenantId?: string): Promise<any> => {
    const url = tenantId ? `/api/staff?tenantId=${tenantId}` : '/api/staff'
    const response = await api.get(url)
    return response.data
  },

  // Get services
  getServices: async (): Promise<any> => {
    const response = await api.get('/api/services')
    return response.data
  },

  // Create service
  createService: async (data: any): Promise<any> => {
    const response = await api.post('/api/services', data)
    return response.data
  },

  // Update service
  updateService: async (id: string, data: any): Promise<any> => {
    const response = await api.put(`/api/services/${id}`, data)
    return response.data
  },

  // Delete service
  deleteService: async (id: string): Promise<any> => {
    const response = await api.delete(`/api/services/${id}`)
    return response.data
  },

  // Get clients
  getClients: async (): Promise<any> => {
    const response = await api.get('/api/clients')
    return response.data
  },

  // Create appointment
  createAppointment: async (data: any): Promise<any> => {
    const response = await api.post('/api/appointments', data)
    return response.data
  },

  // ===== STAFF INVITATION API METHODS =====
  
  // Get staff invitation by token
  getStaffInvitationByToken: async (token: string): Promise<any> => {
    const response = await api.get(`/api/staff-invitations/${token}`)
    return response.data
  },

  // Accept staff invitation
  acceptStaffInvitation: async (token: string, data: { 
    password?: string; 
    phone?: string 
  }): Promise<any> => {
    const response = await api.post(`/api/staff-invitations/${token}/accept`, data)
    return response.data
  },

  // Complete signup for invited user
  completeSignupForInvitedUser: async (token: string, data: { 
    password: string; 
    phone?: string 
  }): Promise<any> => {
    const response = await api.post(`/api/staff-invitations/${token}/signup`, data)
    return response.data
  },

  // Create staff invitation
  createStaffInvitation: async (data: { 
    email: string; 
    firstName: string; 
    lastName: string; 
    role: string; 
    message?: string 
  }): Promise<any> => {
    const response = await api.post('/api/staff/invitations', data)
    return response.data
  },

  // Create staff
  createStaff: async (data: { 
    name: string; 
    email: string; 
    phone: string; 
    role: string; 
    permissions?: string[];
    commissionEnabled?: boolean;
    commissionRate?: number;
    workHours?: any;
  }): Promise<any> => {
    const response = await api.post('/api/staff', data)
    return response.data
  },

  // Delete staff
  deleteStaff: async (staffId: string): Promise<any> => {
    const response = await api.delete(`/api/staff/${staffId}`)
    return response.data
  },
}

// Appointment API functions
export const appointmentAPI = {
  // Get appointments
  getAppointments: async (tenantId: string, params?: any): Promise<any> => {
    const response = await api.get(`/api/appointments?tenantId=${tenantId}`, { params })
    return response.data
  },

  // Get all appointments (alias for getAppointments)
  getAll: async (params?: any): Promise<any> => {
    const response = await api.get('/api/appointments', { params })
    return response.data
  },

  // Create appointment
  createAppointment: async (data: any): Promise<any> => {
    const response = await api.post('/api/appointments', data)
    return response.data
  },

  // Update appointment
  updateAppointment: async (id: string, data: any): Promise<any> => {
    const response = await api.put(`/api/appointments/${id}`, data)
    return response.data
  },

  // Delete appointment
  deleteAppointment: async (id: string): Promise<any> => {
    const response = await api.delete(`/api/appointments/${id}`)
    return response.data
  },

  // Delete appointment (alias)
  delete: async (id: string): Promise<any> => {
    const response = await api.delete(`/api/appointments/${id}`)
    return response.data
  },

  // Update appointment (alias)
  update: async (id: string, data: any): Promise<any> => {
    const response = await api.put(`/api/appointments/${id}`, data)
    return response.data
  },

  // Create appointment (alias)
  create: async (data: any): Promise<any> => {
    const response = await api.post('/api/appointments', data)
    return response.data
  },
}

// Client API functions (alias for clientsAPI)
export const clientAPI = clientsAPI

// Service API functions (alias for servicesAPI)
export const serviceAPI = servicesAPI

// Brand API functions
export const brandAPI = {
  // Get user's brands
  getUserBrands: async (): Promise<any> => {
    const response = await api.get('/api/brands')
    return response.data
  },
  
  // Create new brand
  createBrand: async (data: {
    name: string
    subdomain: string
    description?: string
  }): Promise<any> => {
    const response = await api.post('/api/brands', data)
    return response.data
  },
  
  // Get brand details
  getBrandById: async (id: string): Promise<any> => {
    const response = await api.get(`/api/brands/${id}`)
    return response.data
  },
  
  // Update brand
  updateBrand: async (id: string, data: any): Promise<any> => {
    const response = await api.put(`/api/brands/${id}`, data)
    return response.data
  },
  
  // Update brand colors
  updateBrandColors: async (id: string, colors: {
    primary: string
    secondary: string
    accent: string
    background: string
    surface: string
  }): Promise<any> => {
    const response = await api.put(`/api/brands/${id}/colors`, colors)
    return response.data
  },
  
  // Add service to brand
  addService: async (brandId: string, serviceData: {
    name: string
    durationMin: number
    priceCents: number
    categoryId: string
  }): Promise<any> => {
    const response = await api.post(`/api/brands/${brandId}/services`, serviceData)
    return response.data
  },
  
  // Get brand services
  getBrandServices: async (brandId: string): Promise<any> => {
    const response = await api.get(`/api/brands/${brandId}/services`)
    return response.data
  },
  
  // Add service category
  createServiceCategory: async (brandId: string, categoryData: {
    name: string
    color?: string
    icon?: string
  }): Promise<any> => {
    const response = await api.post(`/api/brands/${brandId}/categories`, categoryData)
    return response.data
  },
  
  // Get brand categories
  getBrandCategories: async (brandId: string): Promise<any> => {
    const response = await api.get(`/api/brands/${brandId}/categories`)
    return response.data
  },
}

// Tenant API functions (for business setup)
export const tenantAPI = {
  // Get user's tenants
  getUserTenants: async (): Promise<any> => {
    const response = await api.get('/api/tenants')
    return response.data
  },
  
  // Create new tenant
  createTenant: async (data: {
    name: string
    domain: string
    address: string
    phone: string
    email: string
    website?: string
    timezone: string
    currency: string
  }): Promise<any> => {
    const response = await api.post('/api/tenants', data)
    return response.data
  },

  // Create tenant (alias)
  create: async (data: {
    name: string
    domain: string
    address: string
    phone: string
    email: string
    website?: string
    timezone: string
    currency: string
  }): Promise<any> => {
    const response = await api.post('/api/tenants', data)
    return response.data
  },
  
  // Switch tenant
  switchTenant: async (tenantId: string): Promise<any> => {
    const response = await api.post(`/api/tenants/${tenantId}/switch`)
    return response.data
  },
}

// ============================================
// MLM API FUNCTIONS
// ============================================

// MLM Dashboard API
export const mlmAPI = {
  // Get complete MLM dashboard data
  getDashboard: async (): Promise<any> => {
    const response = await api.get('/api/mlm/dashboard')
    return response.data
  },

  // Health check
  getHealth: async (): Promise<any> => {
    const response = await api.get('/api/mlm/health')
    return response.data
  },

  // System metrics (admin only)
  getSystemMetrics: async (): Promise<any> => {
    const response = await api.get('/api/mlm/system-metrics')
    return response.data
  },

  // Initialize system defaults (admin only)
  initializeDefaults: async (): Promise<any> => {
    const response = await api.post('/api/mlm/initialize-defaults')
    return response.data
  }
}

// Referral API functions
export const referralAPI = {
  // Get user's referral code
  getMyCode: async (): Promise<any> => {
    const response = await api.get('/api/mlm/referrals/my-code')
    return response.data
  },

  // Get referral statistics
  getStats: async (): Promise<any> => {
    const response = await api.get('/api/mlm/referrals/stats')
    return response.data
  },

  // Get referral tree
  getTree: async (depth?: number): Promise<any> => {
    const params = depth ? { depth } : {}
    const response = await api.get('/api/mlm/referrals/tree', { params })
    return response.data
  },

  // Get referral analytics
  getAnalytics: async (period: 'week' | 'month' | 'year' = 'month'): Promise<any> => {
    const response = await api.get('/api/mlm/referrals/analytics', {
      params: { period }
    })
    return response.data
  },

  // Track referral click (public endpoint)
  trackClick: async (referralCode: string, metadata?: any): Promise<any> => {
    const response = await api.post('/api/mlm/referrals/track-click', {
      referralCode,
      metadata
    })
    return response.data
  },

  // Validate referral code (public endpoint)
  validateCode: async (code: string): Promise<any> => {
    const response = await api.get(`/api/mlm/referrals/validate/${code}`)
    return response.data
  },

  // Get leaderboard
  getLeaderboard: async (limit?: number, period?: string): Promise<any> => {
    const params: any = {}
    if (limit) params.limit = limit
    if (period) params.period = period
    const response = await api.get('/api/mlm/referrals/leaderboard', { params })
    return response.data
  }
}

// Token API functions
export const tokenAPI = {
  // Get token wallet
  getWallet: async (): Promise<any> => {
    const response = await api.get('/api/mlm/tokens/wallet')
    return response.data
  },

  // Get transaction history
  getTransactions: async (page?: number, limit?: number, type?: string): Promise<any> => {
    const params: any = {}
    if (page) params.page = page
    if (limit) params.limit = limit
    if (type) params.type = type
    const response = await api.get('/api/mlm/tokens/transactions', { params })
    return response.data
  },

  // Get available rewards
  getRewards: async (): Promise<any> => {
    const response = await api.get('/api/mlm/tokens/rewards')
    return response.data
  },

  // Redeem reward
  redeemReward: async (rewardId: string): Promise<any> => {
    const response = await api.post('/api/mlm/tokens/redeem', { rewardId })
    return response.data
  },

  // Get earning opportunities
  getOpportunities: async (): Promise<any> => {
    const response = await api.get('/api/mlm/tokens/opportunities')
    return response.data
  },

  // Get token analytics
  getAnalytics: async (period: 'week' | 'month' | 'year' = 'month'): Promise<any> => {
    const response = await api.get('/api/mlm/tokens/analytics', {
      params: { period }
    })
    return response.data
  },

  // Get leaderboard
  getLeaderboard: async (limit?: number, period?: string, type?: string): Promise<any> => {
    const params: any = {}
    if (limit) params.limit = limit
    if (period) params.period = period
    if (type) params.type = type
    const response = await api.get('/api/mlm/tokens/leaderboard', { params })
    return response.data
  },

  // Get exchange rate
  getExchangeRate: async (): Promise<any> => {
    const response = await api.get('/api/mlm/tokens/exchange-rate')
    return response.data
  }
}

// Commission API functions
export const commissionAPI = {
  // Get commission earnings
  getEarnings: async (period?: string, status?: string): Promise<any> => {
    const params: any = {}
    if (period) params.period = period
    if (status) params.status = status
    const response = await api.get('/api/mlm/commissions/earnings', { params })
    return response.data
  },

  // Get commission settings
  getSettings: async (): Promise<any> => {
    const response = await api.get('/api/mlm/commissions/settings')
    return response.data
  },

  // Get available templates
  getTemplates: async (): Promise<any> => {
    const response = await api.get('/api/mlm/commissions/templates')
    return response.data
  },

  // Get commission analytics
  getAnalytics: async (period: 'week' | 'month' | 'year' = 'month'): Promise<any> => {
    const response = await api.get('/api/mlm/commissions/analytics', {
      params: { period }
    })
    return response.data
  },

  // Calculate commission (preview)
  calculateCommission: async (subscriptionAmount: number, referredUserId?: string): Promise<any> => {
    const response = await api.post('/api/mlm/commissions/calculate', {
      subscriptionAmount,
      referredUserId
    })
    return response.data
  },

  // Get leaderboard
  getLeaderboard: async (limit?: number, period?: string, status?: string): Promise<any> => {
    const params: any = {}
    if (limit) params.limit = limit
    if (period) params.period = period
    if (status) params.status = status
    const response = await api.get('/api/mlm/commissions/leaderboard', { params })
    return response.data
  }
}

// Demo API functions
export const demoAPI = {
  // Create demo session
  createSession: async (data: {
    referralCode?: string
    leadName?: string
    leadPhone?: string
    leadEmail?: string
    selectedColors?: any
    businessType?: string
    features?: string[]
    source?: string
  }): Promise<any> => {
    const response = await api.post('/api/mlm/demo/create', data)
    return response.data
  },

  // Get demo session
  getSession: async (sessionToken: string): Promise<any> => {
    const response = await api.get(`/api/mlm/demo/${sessionToken}`)
    return response.data
  },

  // Track interaction
  trackInteraction: async (sessionToken: string, data: {
    interactionType: string
    data?: any
    timeSpent?: number
  }): Promise<any> => {
    const response = await api.post(`/api/mlm/demo/${sessionToken}/track-interaction`, data)
    return response.data
  },

  // Verify lead
  verifyLead: async (sessionToken: string, data: {
    phone?: string
    email?: string
    name?: string
    verificationCode?: string
  }): Promise<any> => {
    const response = await api.post(`/api/mlm/demo/${sessionToken}/verify-lead`, data)
    return response.data
  },

  // Convert demo
  convertDemo: async (sessionToken: string, conversionType: 'signup' | 'contact' | 'callback'): Promise<any> => {
    const response = await api.post(`/api/mlm/demo/${sessionToken}/convert`, {
      conversionType
    })
    return response.data
  },

  // Get analytics overview
  getAnalyticsOverview: async (referralCode?: string, period?: string): Promise<any> => {
    const params: any = {}
    if (referralCode) params.referralCode = referralCode
    if (period) params.period = period
    const response = await api.get('/api/mlm/demo/analytics/overview', { params })
    return response.data
  }
}

export default api