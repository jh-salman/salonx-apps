'use client'

import { useEffect } from 'react'
import { useAuthStore } from '@/store/auth'

interface AuthProviderProps {
  children: React.ReactNode
}

export default function AuthProvider({ children }: AuthProviderProps) {
  const { initializeAuth, onAuthStateChange } = useAuthStore()

  useEffect(() => {
    // Initialize auth state on app start
    initializeAuth()

    // Set up auth state change listener
    const unsubscribe = onAuthStateChange((isAuthenticated, user) => {
      console.log('Auth state changed:', { isAuthenticated, user: user?.email })
      
      // You can add custom logic here for auth state changes
      if (isAuthenticated) {
        console.log('User authenticated:', user?.firstName, user?.lastName)
        // Example: Track user login
        // analytics.track('user_login', { userId: user?.id })
      } else {
        console.log('User logged out')
        // Example: Track user logout
        // analytics.track('user_logout')
      }
    })

    // Cleanup listener on unmount
    return () => {
      unsubscribe()
    }
  }, [initializeAuth, onAuthStateChange])

  return <>{children}</>
}



