'use client'

import { useAuthStateChange } from '@/hooks/useAuthStateChange'
import { useAuthStore } from '@/store/auth'
import { User } from '@/lib/api'

// Example 1: Basic usage in a component
export function BasicAuthStateExample() {
  useAuthStateChange({
    onLogin: (user: User) => {
      console.log('User logged in:', user.email)
      // Example: Show welcome message
      // toast.success(`Welcome back, ${user.firstName}!`)
    },
    onLogout: () => {
      console.log('User logged out')
      // Example: Clear user data, redirect, etc.
    }
  })

  return <div>Basic Auth State Example</div>
}

// Example 2: Advanced usage with analytics tracking
export function AnalyticsAuthStateExample() {
  useAuthStateChange({
    onLogin: (user: User) => {
      // Track user login event
      console.log('Analytics: User login tracked', {
        userId: user.id,
        email: user.email,
        timestamp: new Date().toISOString()
      })
      
      // Example analytics tracking
      // analytics.track('user_login', {
      //   user_id: user.id,
      //   email: user.email,
      //   login_method: 'email'
      // })
    },
    onLogout: () => {
      // Track user logout event
      console.log('Analytics: User logout tracked', {
        timestamp: new Date().toISOString()
      })
      
      // Example analytics tracking
      // analytics.track('user_logout')
    },
    onAuthChange: (isAuthenticated: boolean, user: User | null) => {
      // Track general auth state changes
      console.log('Analytics: Auth state changed', {
        isAuthenticated,
        userId: user?.id,
        timestamp: new Date().toISOString()
      })
    }
  })

  return <div>Analytics Auth State Example</div>
}

// Example 3: Usage with data fetching
export function DataFetchingAuthStateExample() {
  const { user } = useAuthStore()

  useAuthStateChange({
    onLogin: (user: User) => {
      // Fetch user-specific data after login
      console.log('Fetching user data for:', user.email)
      
      // Example: Fetch user preferences, settings, etc.
      // fetchUserPreferences(user.id)
      // fetchUserSettings(user.id)
      // fetchUserNotifications(user.id)
    },
    onLogout: () => {
      // Clear user-specific data
      console.log('Clearing user data')
      
      // Example: Clear caches, reset state, etc.
      // queryClient.clear()
      // resetUserState()
    }
  })

  return <div>Data Fetching Auth State Example</div>
}

// Example 4: Usage with real-time subscriptions
export function RealTimeAuthStateExample() {
  useAuthStateChange({
    onLogin: (user: User) => {
      // Subscribe to user-specific real-time updates
      console.log('Subscribing to real-time updates for:', user.email)
      
      // Example: Socket.IO subscriptions
      // socket.emit('join_user_room', user.id)
      // socket.emit('subscribe_notifications', user.id)
      // socket.emit('subscribe_appointments', user.id)
    },
    onLogout: () => {
      // Unsubscribe from real-time updates
      console.log('Unsubscribing from real-time updates')
      
      // Example: Socket.IO unsubscriptions
      // socket.emit('leave_user_room')
      // socket.emit('unsubscribe_notifications')
      // socket.emit('unsubscribe_appointments')
    }
  })

  return <div>Real-time Auth State Example</div>
}

// Example 5: Usage with navigation and routing
export function NavigationAuthStateExample() {
  useAuthStateChange({
    onLogin: (user: User) => {
      // Handle post-login navigation
      console.log('Handling post-login navigation for:', user.email)
      
      // Example: Redirect based on user role or preferences
      // if (user.role === 'admin') {
      //   router.push('/admin/dashboard')
      // } else if (user.role === 'staff') {
      //   router.push('/staff/dashboard')
      // } else {
      //   router.push('/dashboard')
      // }
    },
    onLogout: () => {
      // Handle post-logout navigation
      console.log('Handling post-logout navigation')
      
      // Example: Redirect to login or landing page
      // router.push('/login')
      // or
      // router.push('/')
    }
  })

  return <div>Navigation Auth State Example</div>
}

// Example 6: Usage with error handling and retry logic
export function ErrorHandlingAuthStateExample() {
  useAuthStateChange({
    onLogin: (user: User) => {
      // Handle successful login
      console.log('Login successful for:', user.email)
      
      // Example: Retry failed requests
      // retryFailedRequests()
      // clearErrorStates()
    },
    onLogout: () => {
      // Handle logout (including forced logout due to errors)
      console.log('User logged out')
      
      // Example: Clear error states, reset retry counters
      // clearAllErrors()
      // resetRetryCounters()
    },
    onAuthChange: (isAuthenticated: boolean, user: User | null) => {
      // Handle auth state changes
      if (isAuthenticated && user) {
        console.log('User authenticated:', user.email)
        // Example: Enable features that require authentication
        // enableAuthenticatedFeatures()
      } else {
        console.log('User not authenticated')
        // Example: Disable features that require authentication
        // disableAuthenticatedFeatures()
      }
    }
  })

  return <div>Error Handling Auth State Example</div>
}



