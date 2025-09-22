'use client'

import { useEffect } from 'react'
import { useAuthStore } from '@/store/auth'
import { User } from '@/lib/api'

interface UseAuthStateChangeOptions {
  onLogin?: (user: User) => void
  onLogout?: () => void
  onAuthChange?: (isAuthenticated: boolean, user: User | null) => void
}

export function useAuthStateChange(options: UseAuthStateChangeOptions = {}) {
  const { onAuthStateChange } = useAuthStore()
  const { onLogin, onLogout, onAuthChange } = options

  useEffect(() => {
    const unsubscribe = onAuthStateChange((isAuthenticated, user) => {
      // Call the general auth change callback
      onAuthChange?.(isAuthenticated, user)

      // Call specific callbacks
      if (isAuthenticated && user) {
        onLogin?.(user)
      } else if (!isAuthenticated) {
        onLogout?.()
      }
    })

    return unsubscribe
  }, [onAuthStateChange, onLogin, onLogout, onAuthChange])
}

// Example usage:
// useAuthStateChange({
//   onLogin: (user) => {
//     console.log('User logged in:', user.email)
//     // Track analytics, redirect, etc.
//   },
//   onLogout: () => {
//     console.log('User logged out')
//     // Clear cache, redirect to login, etc.
//   },
//   onAuthChange: (isAuthenticated, user) => {
//     console.log('Auth state changed:', isAuthenticated)
//   }
// })

