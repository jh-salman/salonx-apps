'use client'

import { useEffect, useState } from 'react'
import { useAuthStore } from '@/store/auth'

export default function DebugAuthPage() {
  const [localStorageData, setLocalStorageData] = useState<any>({})
  const { isAuthenticated, isLoading, user, accessToken, refreshToken, initializeAuth } = useAuthStore()

  useEffect(() => {
    // Get localStorage data
    const accessToken = localStorage.getItem('accessToken')
    const refreshToken = localStorage.getItem('refreshToken')
    const currentTenant = localStorage.getItem('currentTenant')
    
    setLocalStorageData({
      accessToken,
      refreshToken,
      currentTenant: currentTenant ? JSON.parse(currentTenant) : null
    })

    // Initialize auth
    initializeAuth()
  }, [initializeAuth])

  const handleRefreshAuth = () => {
    initializeAuth()
  }

  const handleClearStorage = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('currentTenant')
    setLocalStorageData({})
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Auth Debug Page</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Auth Store State */}
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">Auth Store State</h2>
            <div className="space-y-2">
              <div><strong>isAuthenticated:</strong> {isAuthenticated ? '✅ True' : '❌ False'}</div>
              <div><strong>isLoading:</strong> {isLoading ? '⏳ True' : '✅ False'}</div>
              <div><strong>User:</strong> {user ? `${user.firstName} ${user.lastName} (${user.email})` : '❌ None'}</div>
              <div><strong>Access Token:</strong> {accessToken ? '✅ Present' : '❌ Missing'}</div>
              <div><strong>Refresh Token:</strong> {refreshToken ? '✅ Present' : '❌ Missing'}</div>
            </div>
          </div>

          {/* LocalStorage Data */}
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">LocalStorage Data</h2>
            <div className="space-y-2">
              <div><strong>Access Token:</strong> {localStorageData.accessToken ? '✅ Present' : '❌ Missing'}</div>
              <div><strong>Refresh Token:</strong> {localStorageData.refreshToken ? '✅ Present' : '❌ Missing'}</div>
              <div><strong>Current Tenant:</strong> {localStorageData.currentTenant ? '✅ Present' : '❌ Missing'}</div>
            </div>
          </div>

          {/* Actions */}
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">Actions</h2>
            <div className="space-y-4">
              <button
                onClick={handleRefreshAuth}
                className="w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Refresh Auth State
              </button>
              <button
                onClick={handleClearStorage}
                className="w-full bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
              >
                Clear LocalStorage
              </button>
            </div>
          </div>

          {/* Raw Data */}
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">Raw Data</h2>
            <pre className="text-xs bg-gray-100 p-4 rounded overflow-auto">
              {JSON.stringify({
                authStore: {
                  isAuthenticated,
                  isLoading,
                  user,
                  accessToken: accessToken ? 'Present' : 'Missing',
                  refreshToken: refreshToken ? 'Present' : 'Missing'
                },
                localStorage: localStorageData
              }, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}
