// Frontend API Client for Cookie-Based Authentication

interface ApiResponse<T = any> {
  success: boolean
  message?: string
  data?: T
  errors?: any[]
}

interface ApiConfig {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  headers?: Record<string, string>
  body?: any
  retryOn401?: boolean
}

class ApiClient {
  private baseURL: string
  private csrfToken: string | null = null

  constructor(baseURL: string = '/api') {
    this.baseURL = baseURL
    this.loadCSRFToken()
  }

  /**
   * Load CSRF token from cookie
   */
  private loadCSRFToken() {
    const cookies = document.cookie.split(';')
    const csrfCookie = cookies.find(cookie => cookie.trim().startsWith('csrf='))
    if (csrfCookie) {
      this.csrfToken = csrfCookie.split('=')[1]
    }
  }

  /**
   * Get CSRF token for headers
   */
  private getCSRFHeader(): Record<string, string> {
    if (this.csrfToken) {
      return { 'X-CSRF-Token': this.csrfToken }
    }
    return {}
  }

  /**
   * Refresh access token using refresh cookie
   */
  private async refreshToken(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseURL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include', // Include cookies
        headers: {
          'Content-Type': 'application/json'
        }
      })

      if (response.status === 204) {
        // Success - new cookies set
        this.loadCSRFToken() // Reload CSRF token
        return true
      }

      return false
    } catch (error) {
      console.error('Token refresh failed:', error)
      return false
    }
  }

  /**
   * Make API request with automatic token refresh
   */
  async request<T = any>(endpoint: string, config: ApiConfig = {}): Promise<ApiResponse<T>> {
    const {
      method = 'GET',
      headers = {},
      body,
      retryOn401 = true
    } = config

    const url = `${this.baseURL}${endpoint}`
    
    // Prepare headers
    const requestHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...this.getCSRFHeader(),
      ...headers
    }

    // Prepare request config
    const requestConfig: RequestInit = {
      method,
      credentials: 'include', // Include cookies
      headers: requestHeaders
    }

    // Add body for non-GET requests
    if (body && method !== 'GET') {
      requestConfig.body = JSON.stringify(body)
    }

    try {
      const response = await fetch(url, requestConfig)

      // Handle 401 Unauthorized
      if (response.status === 401 && retryOn401) {
        const refreshed = await this.refreshToken()
        if (refreshed) {
          // Retry the original request once
          return this.request<T>(endpoint, { ...config, retryOn401: false })
        } else {
          // Refresh failed - redirect to login
          window.location.href = '/login'
          throw new Error('Authentication failed')
        }
      }

      // Parse response
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Request failed')
      }

      return data
    } catch (error) {
      console.error('API request failed:', error)
      throw error
    }
  }

  /**
   * GET request
   */
  async get<T = any>(endpoint: string, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'GET', headers })
  }

  /**
   * POST request
   */
  async post<T = any>(endpoint: string, body?: any, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'POST', body, headers })
  }

  /**
   * PUT request
   */
  async put<T = any>(endpoint: string, body?: any, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'PUT', body, headers })
  }

  /**
   * DELETE request
   */
  async delete<T = any>(endpoint: string, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'DELETE', headers })
  }

  /**
   * PATCH request
   */
  async patch<T = any>(endpoint: string, body?: any, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'PATCH', body, headers })
  }

  /**
   * Auth-specific methods
   */
  async login(email: string, password: string): Promise<ApiResponse> {
    return this.post('/auth/login', { email, password })
  }

  async register(userData: {
    email: string
    password: string
    firstName: string
    lastName: string
    phone?: string
    tenantName?: string
  }): Promise<ApiResponse> {
    return this.post('/auth/register', userData)
  }

  async logout(): Promise<ApiResponse> {
    return this.post('/auth/logout')
  }

  async logoutAll(): Promise<ApiResponse> {
    return this.post('/auth/logout-all')
  }

  async sendOTP(email: string, type: string, tenantId?: string): Promise<ApiResponse> {
    return this.post('/auth/otp/send', { email, type, tenantId })
  }

  async verifyOTP(email: string, otp: string, type: string): Promise<ApiResponse> {
    return this.post('/auth/otp/verify', { email, otp, type })
  }
}

// Export singleton instance
export const apiClient = new ApiClient()

// Export class for custom instances
export default ApiClient
