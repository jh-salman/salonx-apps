'use client'

import { useAuthStateChange } from '@/hooks/useAuthStateChange'
import { useAuthStore } from '@/store/auth'
import { User } from '@/lib/api'

// Example: How Auto-Login Works After Registration/Login
export function AutoLoginExample() {
  const { user, isAuthenticated } = useAuthStore()

  useAuthStateChange({
    onLogin: (user: User) => {
      console.log('🎉 Auto-login successful!', {
        userId: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        timestamp: new Date().toISOString()
      })
      
      // This will be called automatically when:
      // 1. User registers successfully (RegisterForm)
      // 2. User logs in successfully (LoginForm)
      // 3. Token is refreshed automatically
      // 4. User is restored from localStorage on app start
      
      // You can add custom logic here:
      // - Track analytics
      // - Subscribe to real-time updates
      // - Fetch user-specific data
      // - Show welcome notifications
    },
    onLogout: () => {
      console.log('👋 User logged out')
      
      // This will be called when:
      // 1. User manually logs out
      // 2. Token refresh fails
      // 3. Session expires
      
      // You can add custom logic here:
      // - Clear user data
      // - Unsubscribe from updates
      // - Redirect to login
    }
  })

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <h3 className="text-lg font-semibold mb-4">Auto-Login Status</h3>
      
      {isAuthenticated ? (
        <div className="space-y-2">
          <p className="text-green-600 font-medium">✅ User is logged in</p>
          <p><strong>Name:</strong> {user?.firstName} {user?.lastName}</p>
          <p><strong>Email:</strong> {user?.email}</p>
          <p><strong>Role:</strong> User</p>
          <p className="text-sm text-gray-600">
            This user was automatically logged in after registration/login
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-red-600 font-medium">❌ User is not logged in</p>
          <p className="text-sm text-gray-600">
            Register or login to see auto-login in action
          </p>
        </div>
      )}
    </div>
  )
}

// Example: Registration Flow with Auto-Login
export function RegistrationFlowExample() {
  return (
    <div className="p-6 bg-blue-50 rounded-lg">
      <h3 className="text-lg font-semibold mb-4 text-blue-900">
        Registration → Auto-Login Flow
      </h3>
      
      <div className="space-y-3 text-sm">
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs">1</span>
          <span>User fills out registration form</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs">2</span>
          <span>Form submits to /api/auth/register</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs">3</span>
          <span>Backend creates user and returns tokens</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs">4</span>
          <span><strong>Auto-login:</strong> setAuth() called with user data</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs">5</span>
          <span><strong>Auth state change:</strong> onAuthStateChange listeners triggered</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs">6</span>
          <span><strong>Redirect:</strong> User automatically redirected to /dashboard</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs">7</span>
          <span><strong>Welcome message:</strong> "Welcome to SalonX, [Name]! 🎉"</span>
        </div>
      </div>
    </div>
  )
}

// Example: Login Flow with Auto-Login
export function LoginFlowExample() {
  return (
    <div className="p-6 bg-green-50 rounded-lg">
      <h3 className="text-lg font-semibold mb-4 text-green-900">
        Login → Auto-Login Flow
      </h3>
      
      <div className="space-y-3 text-sm">
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs">1</span>
          <span>User enters email and password</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs">2</span>
          <span>Form submits to /api/auth/login</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs">3</span>
          <span>Backend validates credentials and returns tokens</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs">4</span>
          <span><strong>Auto-login:</strong> setAuth() called with user data</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs">5</span>
          <span><strong>Auth state change:</strong> onAuthStateChange listeners triggered</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs">6</span>
          <span><strong>Redirect:</strong> User automatically redirected to /dashboard</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs">7</span>
          <span><strong>Welcome message:</strong> "Welcome back, [Name]! 👋"</span>
        </div>
      </div>
    </div>
  )
}

// Example: App Initialization with Auto-Login
export function AppInitializationExample() {
  return (
    <div className="p-6 bg-purple-50 rounded-lg">
      <h3 className="text-lg font-semibold mb-4 text-purple-900">
        App Start → Auto-Login from localStorage
      </h3>
      
      <div className="space-y-3 text-sm">
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-purple-500 text-white rounded-full flex items-center justify-center text-xs">1</span>
          <span>App starts and AuthProvider initializes</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-purple-500 text-white rounded-full flex items-center justify-center text-xs">2</span>
          <span>Check localStorage for existing tokens</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-purple-500 text-white rounded-full flex items-center justify-center text-xs">3</span>
          <span>If tokens exist, attempt to refresh them</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs">4</span>
          <span><strong>Auto-login:</strong> If refresh successful, user is logged in</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs">5</span>
          <span><strong>Auth state change:</strong> onAuthStateChange listeners triggered</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs">6</span>
          <span><strong>Redirect:</strong> User automatically redirected to /dashboard</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs">7</span>
          <span><strong>Fallback:</strong> If refresh fails, user redirected to /login</span>
        </div>
      </div>
    </div>
  )
}



