'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { useAuthStateChange } from '@/hooks/useAuthStateChange'
import { useAuthRedirect } from '@/hooks/useAuthRedirect'
import { TenantProvider, useTenant } from '@/contexts/TenantContext'
import Header from './Header'
import Sidebar from './Sidebar'
import { Toaster } from 'react-hot-toast'
import { LoadingOverlay } from '@/components/ui/loading-overlay'

interface LayoutProps {
  children: React.ReactNode
}

function LayoutContent({ children }: LayoutProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const { isSwitching } = useTenant()

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex">
        <Sidebar isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
        
        <div className="flex-1 lg:ml-0">
          <Header onMenuToggle={() => setIsMenuOpen(!isMenuOpen)} isMenuOpen={isMenuOpen} />
          
          <main className="py-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              {children}
            </div>
          </main>
        </div>
      </div>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#363636',
            color: '#fff',
          },
          success: {
            duration: 3000,
            iconTheme: {
              primary: '#10B981',
              secondary: '#fff',
            },
          },
          error: {
            duration: 5000,
            iconTheme: {
              primary: '#EF4444',
              secondary: '#fff',
            },
          },
        }}
      />

      {/* Global Loading Overlay for Tenant Switching */}
      <LoadingOverlay 
        isVisible={isSwitching} 
        message="Switching business... Clearing all data and reloading app..." 
      />
    </div>
  )
}

export default function Layout({ children }: LayoutProps) {
  const { isAuthenticated, isLoading } = useAuthStore()
  const router = useRouter()

  // Use auth redirect hook to handle redirects properly
  useAuthRedirect({
    requireAuth: true,
    redirectTo: '/login',
    publicPaths: ['/login', '/register', '/public-booking']
  })

  // Use auth state change hook for better auth management
  useAuthStateChange({
    onLogin: (user) => {
      console.log('User logged in via Layout:', user.email)
      // Don't redirect here - let the forms handle their own redirects
    },
    onLogout: () => {
      console.log('User logged out via Layout')
      // Use replace to avoid back button issues
      router.replace('/login')
    },
    onAuthChange: (isAuthenticated, user) => {
      console.log('Auth state changed in Layout:', { isAuthenticated, user: user?.email })
    }
  })

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  return (
    <TenantProvider>
      <LayoutContent>{children}</LayoutContent>
    </TenantProvider>
  )
}