import AsyncStorage from '@react-native-async-storage/async-storage'
import { API_BASE_URL } from '../config'

interface AuthTokens {
  accessToken: string
  refreshToken: string
}

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  phone?: string
  emailVerified: boolean
  phoneVerified: boolean
}

interface LoginResponse {
  success: boolean
  message: string
  data: {
    user: User
    tenant?: any
    accessToken: string
    refreshToken: string
  }
}

class AuthService {
  private baseURL = `${API_BASE_URL}/api/auth`
  
  // Store tokens securely
  async storeTokens(tokens: AuthTokens): Promise<void> {
    try {
      await AsyncStorage.setItem('accessToken', tokens.accessToken)
      await AsyncStorage.setItem('refreshToken', tokens.refreshToken)
    } catch (error) {
      console.error('Error storing tokens:', error)
    }
  }
  
  // Get stored tokens
  async getTokens(): Promise<AuthTokens | null> {
    try {
      const accessToken = await AsyncStorage.getItem('accessToken')
      const refreshToken = await AsyncStorage.getItem('refreshToken')
      
      if (accessToken && refreshToken) {
        return { accessToken, refreshToken }
      }
      return null
    } catch (error) {
      console.error('Error getting tokens:', error)
      return null
    }
  }
  
  // Clear stored tokens
  async clearTokens(): Promise<void> {
    try {
      await AsyncStorage.removeItem('accessToken')
      await AsyncStorage.removeItem('refreshToken')
    } catch (error) {
      console.error('Error clearing tokens:', error)
    }
  }
  
  // Login
  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await fetch(`${this.baseURL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Platform': 'mobile',
        'X-Expo-Client': 'true'
      },
      body: JSON.stringify({ email, password })
    })
    
    const data = await response.json()
    
    if (data.success) {
      // Store tokens
      await this.storeTokens({
        accessToken: data.data.accessToken,
        refreshToken: data.data.refreshToken
      })
    }
    
    return data
  }
  
  // Register
  async register(userData: {
    email: string
    password: string
    firstName: string
    lastName: string
    phone?: string
    tenantName?: string
  }): Promise<any> {
    const response = await fetch(`${this.baseURL}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Platform': 'mobile',
        'X-Expo-Client': 'true'
      },
      body: JSON.stringify(userData)
    })
    
    const data = await response.json()
    
    if (data.success) {
      // Store tokens
      await this.storeTokens({
        accessToken: data.data.accessToken,
        refreshToken: data.data.refreshToken
      })
    }
    
    return data
  }
  
  // Refresh token
  async refreshToken(): Promise<AuthTokens | null> {
    const tokens = await this.getTokens()
    if (!tokens) return null
    
    try {
      const response = await fetch(`${this.baseURL}/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokens.refreshToken}`,
          'X-Platform': 'mobile',
          'X-Expo-Client': 'true'
        }
      })
      
      const data = await response.json()
      
      if (data.success) {
        const newTokens = {
          accessToken: data.data.accessToken,
          refreshToken: data.data.refreshToken
        }
        await this.storeTokens(newTokens)
        return newTokens
      }
      
      return null
    } catch (error) {
      console.error('Error refreshing token:', error)
      return null
    }
  }
  
  // Logout
  async logout(): Promise<boolean> {
    const tokens = await this.getTokens()
    if (!tokens) return true
    
    try {
      await fetch(`${this.baseURL}/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokens.accessToken}`,
          'X-Platform': 'mobile',
          'X-Expo-Client': 'true'
        }
      })
      
      await this.clearTokens()
      return true
    } catch (error) {
      console.error('Error logging out:', error)
      await this.clearTokens() // Clear tokens even if logout fails
      return true
    }
  }
  
  // Logout all sessions
  async logoutAll(): Promise<boolean> {
    const tokens = await this.getTokens()
    if (!tokens) return true
    
    try {
      await fetch(`${this.baseURL}/logout-all`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokens.accessToken}`,
          'X-Platform': 'mobile',
          'X-Expo-Client': 'true'
        }
      })
      
      await this.clearTokens()
      return true
    } catch (error) {
      console.error('Error logging out all sessions:', error)
      await this.clearTokens() // Clear tokens even if logout fails
      return true
    }
  }
  
  // Get current user
  async getCurrentUser(): Promise<User | null> {
    const tokens = await this.getTokens()
    if (!tokens) return null
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/users/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${tokens.accessToken}`,
          'X-Platform': 'mobile',
          'X-Expo-Client': 'true'
        }
      })
      
      if (response.status === 401) {
        // Token expired, try to refresh
        const newTokens = await this.refreshToken()
        if (newTokens) {
          // Retry with new token
          const retryResponse = await fetch(`${API_BASE_URL}/api/users/me`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${newTokens.accessToken}`,
              'X-Platform': 'mobile',
              'X-Expo-Client': 'true'
            }
          })
          
          if (retryResponse.ok) {
            return await retryResponse.json()
          }
        }
        
        // Refresh failed, clear tokens
        await this.clearTokens()
        return null
      }
      
      if (response.ok) {
        return await response.json()
      }
      
      return null
    } catch (error) {
      console.error('Error getting current user:', error)
      return null
    }
  }
}

export default new AuthService()
