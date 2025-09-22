'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'

interface UseAuthRedirectOptions {
  redirectTo?: string
  requireAuth?: boolean
  publicPaths?: string[]
}

export function useAuthRedirect(options: UseAuthRedirectOptions = {}) {
  const { redirectTo = '/login', requireAuth = true, publicPaths = ['/login', '/register', '/public-booking'] } = options
  const { isAuthenticated, isLoading } = useAuthStore()
  const router = useRouter()
  const [hasRedirected, setHasRedirected] = useState(false)

  useEffect(() => {
    // Don't redirect if still loading
    if (isLoading) {
      return
    }

    // Don't redirect if we've already redirected
    if (hasRedirected) {
      return
    }

    const currentPath = window.location.pathname

    // If we require auth but user is not authenticated
    if (requireAuth && !isAuthenticated) {
      // Only redirect if we're not already on a public page
      if (!publicPaths.includes(currentPath)) {
        console.log('Auth redirect: Redirecting to', redirectTo, 'from', currentPath)
        setHasRedirected(true)
        router.push(redirectTo)
      }
    }
    
    // If we don't require auth but user is authenticated
    if (!requireAuth && isAuthenticated) {
      // Redirect authenticated users away from auth pages
      if (publicPaths.includes(currentPath)) {
        console.log('Auth redirect: Redirecting authenticated user to dashboard from', currentPath)
        setHasRedirected(true)
        // Use replace instead of push to avoid back button issues
        router.replace('/dashboard')
      }
    }
  }, [isAuthenticated, isLoading, redirectTo, requireAuth, publicPaths, router, hasRedirected])

  return {
    isAuthenticated,
    isLoading,
    hasRedirected
  }
}
