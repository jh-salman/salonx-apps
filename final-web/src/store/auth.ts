import { create } from 'zustand'
import { User, authAPI } from '@/lib/api'

interface Tenant {
  id: string
  name: string
  domain: string
  role: string
  isDefault: boolean
  subscription?: {
    plan: string
    status: string
  }
}

interface AuthState {
  user: User | null
  currentTenant: Tenant | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  authStateChangeListeners: Array<(isAuthenticated: boolean, user: User | null) => void>
}

interface AuthActions {
  setAuth: (user: User, accessToken: string, refreshToken: string) => void
  setCurrentTenant: (tenant: Tenant) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  logout: () => void
  logoutAll: () => Promise<void>
  clearError: () => void
  initializeAuth: () => Promise<void>
  refreshAuthToken: () => Promise<boolean>
  onAuthStateChange: (callback: (isAuthenticated: boolean, user: User | null) => void) => () => void
  notifyAuthStateChange: (isAuthenticated: boolean, user: User | null) => void
  // NEW: OTP-required login methods
  webLogin: (email: string, password: string, rememberMe?: boolean) => Promise<any>
  verifyLoginOTP: (email: string, otp: string, rememberMe?: boolean) => Promise<any>
  sendOTP: (email: string, type: 'email_verification' | 'login' | 'password_reset' | 'phone_verification' | 'booking') => Promise<void>
  verifyOTP: (email: string, otp: string, type: 'email_verification' | 'login' | 'password_reset' | 'phone_verification' | 'booking') => Promise<any>
  completeSignup: (email: string, otp: string) => Promise<any>
}

export const useAuthStore = create<AuthState & AuthActions>()((set, get) => ({
  // State
  user: null,
  currentTenant: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true, // Start with loading true for initialization
  error: null,
  authStateChangeListeners: [],

  // Actions
  setAuth: (user, accessToken, refreshToken) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('accessToken', accessToken)
      localStorage.setItem('refreshToken', refreshToken)
    }
    set({
      user,
      accessToken,
      refreshToken,
      isAuthenticated: true,
      error: null,
      isLoading: false,
    })
    
    // Notify listeners
    get().notifyAuthStateChange(true, user)
  },

  setCurrentTenant: (tenant) => {
    set({ currentTenant: tenant })
    if (typeof window !== 'undefined') {
      localStorage.setItem('currentTenant', JSON.stringify(tenant))
    }
  },

  setLoading: (loading) => set({ isLoading: loading }),

  setError: (error) => set({ error }),

  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('currentTenant')
    }
    
    const currentUser = get().user
    set({
      user: null,
      currentTenant: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      error: null,
      isLoading: false,
    })
    
    // Notify listeners
    get().notifyAuthStateChange(false, null)
  },

  logoutAll: async () => {
    try {
      await authAPI.logoutAll()
    } catch (error) {
      console.error('Logout all failed:', error)
    } finally {
      get().logout()
    }
  },

  clearError: () => set({ error: null }),

  // Initialize auth state from localStorage
  initializeAuth: async () => {
    if (typeof window === 'undefined') {
      set({ isLoading: false })
      return
    }

    try {
      const accessToken = localStorage.getItem('accessToken')
      const refreshToken = localStorage.getItem('refreshToken')
      const currentTenant = localStorage.getItem('currentTenant')

      if (accessToken && refreshToken) {
        // Set the tokens first to avoid redirect loops
        set({
          accessToken,
          refreshToken,
          isAuthenticated: true,
          isLoading: false,
          currentTenant: currentTenant ? JSON.parse(currentTenant) : null,
        })
        
        // Try to validate token by making a simple API call
        try {
          const response = await fetch('http://localhost:3001/api/auth/me', {
            headers: {
              'Authorization': `Bearer ${accessToken}`
            }
          })
          
          if (response.ok) {
            const userData = await response.json()
            console.log('🔍 API Response:', userData)
            console.log('🔍 userData.data:', userData.data)
            console.log('🔍 userData.data.user:', userData.data?.user)
            const user = userData.data?.user || userData.data || userData
            set({ 
              user,
              isAuthenticated: true,
              isLoading: false
            })
            console.log('✅ Auth initialized successfully:', user?.email)
          } else {
            console.log('❌ Token validation failed, clearing auth state')
            get().logout()
          }
        } catch (error) {
          console.log('❌ Token validation error, clearing auth state:', error)
          get().logout()
        }
      } else {
        set({ isLoading: false })
      }
    } catch (error) {
      console.error('Auth initialization error:', error)
      set({ isLoading: false })
    }
  },

  // Refresh authentication token
  refreshAuthToken: async () => {
    const refreshToken = get().refreshToken || localStorage.getItem('refreshToken')
    
    if (!refreshToken) {
      return false
    }

    try {
      const response = await authAPI.refreshToken({ refreshToken })
      const tokens = response.data?.tokens
      
      if (tokens?.accessToken && tokens?.refreshToken) {
        if (typeof window !== 'undefined') {
          localStorage.setItem('accessToken', tokens.accessToken)
          localStorage.setItem('refreshToken', tokens.refreshToken)
        }
      }

      set({
        accessToken: tokens?.accessToken || '',
        refreshToken: tokens?.refreshToken || '',
        isAuthenticated: true,
        error: null,
        isLoading: false,
      })

      return true
    } catch (error) {
      console.error('Token refresh failed:', error)
      get().logout()
      return false
    }
  },

  // Add auth state change listener
  onAuthStateChange: (callback) => {
    const listeners = get().authStateChangeListeners
    listeners.push(callback)

    // Return unsubscribe function
    return () => {
      const index = listeners.indexOf(callback)
      if (index > -1) {
        listeners.splice(index, 1)
      }
    }
  },

  // Notify all listeners of auth state change
  notifyAuthStateChange: (isAuthenticated, user) => {
    const listeners = get().authStateChangeListeners
    listeners.forEach(callback => {
      try {
        callback(isAuthenticated, user)
      } catch (error) {
        console.error('Auth state change listener error:', error)
      }
    })
  },

  // NEW: OTP-required login methods
  webLogin: async (email: string, password: string, rememberMe = false) => {
    try {
      const response = await authAPI.webLogin({ email, password, rememberMe })
      
      // Check if email verification is required
      if (response.requiresEmailVerification) {
        return response // Return the response to handle in component
      }
      
      // Check if OTP verification is required
      if (response.requiresOTPVerification) {
        return response // Return the response to handle in component
      }
      
      // Successful login with tokens
      if (response.success && response.data?.tokens) {
        get().setAuth(response.data.user, response.data.tokens.accessToken, response.data.tokens.refreshToken)
      }
      
      return response
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Login failed')
    }
  },

  verifyLoginOTP: async (email: string, otp: string, rememberMe = false) => {
    try {
      const response = await authAPI.verifyLoginOTP({ email, otp, rememberMe })
      
      if (response.success && response.data?.user) {
        // Check if tokens are provided in response
        if (response.data.tokens) {
          // Use setAuth to properly save tokens to localStorage
          get().setAuth(response.data.user, response.data.tokens.accessToken, response.data.tokens.refreshToken)
        } else {
          // For web login, tokens might be set via cookies, so we just set user data
          set({
            user: response.data.user,
            isAuthenticated: true,
            error: null,
            isLoading: false,
          })
          
          // Notify listeners
          get().notifyAuthStateChange(true, response.data.user)
        }
      }
      
      return response
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'OTP verification failed')
    }
  },

  sendOTP: async (email: string, type: 'email_verification' | 'login' | 'password_reset' | 'phone_verification' | 'booking') => {
    try {
      const response = await authAPI.sendOTP({ email, type })
      if (!response.success) {
        throw new Error('Failed to send OTP')
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to send OTP')
    }
  },

  verifyOTP: async (email: string, otp: string, type: 'email_verification' | 'login' | 'password_reset' | 'phone_verification' | 'booking') => {
    try {
      const response = await authAPI.verifyOTP({ email, otp, type })
      if (!response.success) {
        throw new Error('OTP verification failed')
      }
      return response
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'OTP verification failed')
    }
  },

  completeSignup: async (email: string, otp: string) => {
    try {
      const response = await authAPI.completeSignup({ email, otp })
      if (response.success) {
        if (response.data?.tokens) {
          // Auto-login after successful verification
          get().setAuth(response.data.user, response.data.tokens.accessToken, response.data.tokens.refreshToken)
        }
        return response
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'OTP verification failed')
    }
  },
}))