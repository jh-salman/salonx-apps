'use client'

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store/auth'
import { tenantAPI } from '@/lib/api'

interface Tenant {
  id: string
  name: string
  domain: string
  subdomain?: string
  role: string
  isDefault: boolean
}

interface TenantContextType {
  currentTenant: Tenant | null
  availableTenants: Tenant[]
  isLoading: boolean
  isSwitching: boolean
  error: string | null
  switchTenant: (tenantId: string) => Promise<void>
  refreshTenants: () => Promise<void>
}

const TenantContext = createContext<TenantContextType | undefined>(undefined)

interface TenantProviderProps {
  children: ReactNode
}

export function TenantProvider({ children }: TenantProviderProps) {
  const { user, isAuthenticated } = useAuthStore()
  const queryClient = useQueryClient()
  const [currentTenant, setCurrentTenant] = useState<Tenant | null>(null)
  const [availableTenants, setAvailableTenants] = useState<Tenant[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isSwitching, setIsSwitching] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load user's tenants
  const loadTenants = async () => {
    if (!isAuthenticated || !user) return

    setIsLoading(true)
    setError(null)

    try {
      const response = await tenantAPI.getUserTenants()
      console.log('TenantContext: getUserTenants response:', response)

      // Handle different response structures
      const tenants = response?.data || response || []
      setAvailableTenants(tenants)

      // Set current tenant (default or first available)
      const defaultTenant = tenants.find((t: any) => t.isDefault) || tenants[0]
      if (defaultTenant) {
        setCurrentTenant(defaultTenant)
      }
    } catch (err: any) {
      console.error('Error loading tenants:', err)
      setError(err.response?.data?.error || err.message || 'Failed to load tenants')
      setAvailableTenants([])
      setCurrentTenant(null)
    } finally {
      setIsLoading(false)
    }
  }

  // Switch to a different tenant with complete state clearing and app reload
  const switchTenant = async (tenantId: string) => {
    if (!isAuthenticated || !user) return

    console.log('🔄 Switching tenant to:', tenantId)
    setIsSwitching(true)
    setError(null)

    try {
      const response = await tenantAPI.switchTenant(tenantId)

      if (response.success) {
        // Update current tenant
        const newTenant = availableTenants.find(t => t.id === tenantId)
        if (newTenant) {
          console.log('✅ New tenant set:', newTenant.name)
          setCurrentTenant(newTenant)
        }

        // Complete state clearing
        console.log('🧹 Clearing all cached data and state...')
        
        // 1. Clear React Query cache
        queryClient.clear()
        
        // 2. Clear localStorage (except auth tokens)
        const authToken = localStorage.getItem('authToken')
        const refreshToken = localStorage.getItem('refreshToken')
        localStorage.clear()
        if (authToken) localStorage.setItem('authToken', authToken)
        if (refreshToken) localStorage.setItem('refreshToken', refreshToken)
        
        // 3. Clear sessionStorage
        sessionStorage.clear()
        
        // 4. Clear any other browser storage
        if (typeof window !== 'undefined') {
          // Clear IndexedDB if used
          if ('indexedDB' in window) {
            try {
              indexedDB.deleteDatabase('salonx-cache')
            } catch (e) {
              console.log('IndexedDB clear failed:', e)
            }
          }
          
          // Clear service worker cache if exists
          if ('serviceWorker' in navigator && 'caches' in window) {
            caches.keys().then(cacheNames => {
              cacheNames.forEach(cacheName => {
                if (cacheName.includes('salonx')) {
                  caches.delete(cacheName)
                }
              })
            })
          }
        }
        
        // 5. Wait for UI to show loading state
        await new Promise(resolve => setTimeout(resolve, 1500))
        
        // 6. Complete app reload for fresh start
        console.log('🔄 Reloading entire app for fresh data...')
        window.location.reload()
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to switch tenant')
      console.error('❌ Error switching tenant:', err)
      setIsSwitching(false)
    }
  }

  // Refresh tenants list
  const refreshTenants = async () => {
    await loadTenants()
  }

  // Load tenants when user changes
  useEffect(() => {
    if (isAuthenticated && user) {
      loadTenants()
    } else {
      setCurrentTenant(null)
      setAvailableTenants([])
    }
  }, [isAuthenticated, user])

  // Clear all state on app load to ensure fresh start
  useEffect(() => {
    if (isAuthenticated && user) {
      console.log('🚀 App loaded - ensuring fresh state...')
      
      // Clear any stale data on app load
      queryClient.clear()
      
      // Clear any tenant-specific localStorage data
      const keysToRemove = []
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key && (key.includes('tenant') || key.includes('brand') || key.includes('cache'))) {
          keysToRemove.push(key)
        }
      }
      keysToRemove.forEach(key => localStorage.removeItem(key))
      
      console.log('✅ Fresh state ensured')
    }
  }, [isAuthenticated, user, queryClient])

  const value: TenantContextType = {
    currentTenant,
    availableTenants,
    isLoading,
    isSwitching,
    error,
    switchTenant,
    refreshTenants,
  }

  return (
    <TenantContext.Provider value={value}>
      {children}
    </TenantContext.Provider>
  )
}

export function useTenant() {
  const context = useContext(TenantContext)
  if (context === undefined) {
    throw new Error('useTenant must be used within a TenantProvider')
  }
  return context
}