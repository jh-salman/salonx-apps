'use client'

import { useAuthRedirect } from '@/hooks/useAuthRedirect'
import RegisterForm from '@/components/auth/RegisterForm'

export default function RegisterPage() {
  // Redirect authenticated users to dashboard
  useAuthRedirect({
    requireAuth: false,
    redirectTo: '/dashboard'
  })

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <RegisterForm />
    </div>
  )
}
