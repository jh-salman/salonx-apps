import { useState, useEffect, createContext, useContext, ReactNode } from 'react'
import api from '../lib/api'

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  phone?: string
  emailVerified: boolean
  phoneVerified: boolean
}

interface Tenant {
  id: string
  name: string
  plan: string
}

interface AuthContextType {
  user: User | null
  tenant: Tenant | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (userData: RegisterData) => Promise<void>
  logout: () => Promise<void>
  logoutAll: () => Promise<void>
  sendOTP: (email: string, type: string, tenantId?: string) => Promise<void>
  verifyOTP: (email: string, otp: string, type: string) => Promise<void>
}

interface RegisterData {
  email: string
  password: string
  firstName: string
  lastName: string
  phone?: string
  tenantName?: string
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null)
  const [tenant, setTenant] = useState<Tenant | null>(null)
  const [loading, setLoading] = useState(true)

  // Check authentication status on mount
  useEffect(() => {
    checkAuthStatus()
  }, [])

  const checkAuthStatus = async () => {
    try {
      // Try to make an authenticated request to get user info
      const response = await api.get('/users/me')
      if (response.data.success && response.data.data) {
        setUser(response.data.data.user)
        setTenant(response.data.data.tenant)
      }
    } catch (error) {
      // Not authenticated or error
      setUser(null)
      setTenant(null)
    } finally {
      setLoading(false)
    }
  }

  const login = async (email: string, password: string) => {
    try {
      const response = await api.post('/auth/login', { email, password })
      if (response.data.success && response.data.data) {
        setUser(response.data.data.user)
        setTenant(response.data.data.tenant)
      } else {
        throw new Error(response.data.message || 'Login failed')
      }
    } catch (error) {
      console.error('Login error:', error)
      throw error
    }
  }

  const register = async (userData: RegisterData) => {
    try {
      const response = await api.post('/auth/register', userData)
      if (response.data.success && response.data.data) {
        setUser(response.data.data.user)
        setTenant(response.data.data.tenant)
      } else {
        throw new Error(response.data.message || 'Registration failed')
      }
    } catch (error) {
      console.error('Registration error:', error)
      throw error
    }
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
      setUser(null)
      setTenant(null)
    } catch (error) {
      console.error('Logout error:', error)
      // Clear state even if logout request fails
      setUser(null)
      setTenant(null)
    }
  }

  const logoutAll = async () => {
    try {
      await api.post('/auth/logout-all')
      setUser(null)
      setTenant(null)
    } catch (error) {
      console.error('Logout all error:', error)
      // Clear state even if logout request fails
      setUser(null)
      setTenant(null)
    }
  }

  const sendOTP = async (email: string, type: string, tenantId?: string) => {
    try {
      const response = await api.post('/auth/send-otp', { email, type, tenantId })
      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to send OTP')
      }
    } catch (error) {
      console.error('Send OTP error:', error)
      throw error
    }
  }

  const verifyOTP = async (email: string, otp: string, type: string) => {
    try {
      const response = await api.post('/auth/verify-otp', { email, otp, type })
      if (!response.data.success) {
        throw new Error(response.data.message || 'OTP verification failed')
      }
    } catch (error) {
      console.error('Verify OTP error:', error)
      throw error
    }
  }

  const value: AuthContextType = {
    user,
    tenant,
    loading,
    login,
    register,
    logout,
    logoutAll,
    sendOTP,
    verifyOTP
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
