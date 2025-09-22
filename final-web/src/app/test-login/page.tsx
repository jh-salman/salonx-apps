'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { Button } from '@/components/ui/button'
import { toast } from 'react-hot-toast'

export default function TestLoginPage() {
  const [email, setEmail] = useState('demo@salonx.com')
  const [password, setPassword] = useState('DemoPass123!')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [showOTP, setShowOTP] = useState(false)
  const router = useRouter()
  const { webLogin, verifyLoginOTP } = useAuthStore()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await webLogin(email, password, false)
      console.log('Login response:', response)
      
      if (response?.requiresOTPVerification) {
        toast('OTP sent to your email. Please verify to complete login.', {
          icon: 'ℹ️',
          duration: 4000,
        })
        setShowOTP(true)
      } else if (response?.success) {
        toast.success('Login successful!')
        router.push('/dashboard')
      } else {
        toast.error(response?.message || 'Login failed')
      }
    } catch (error: any) {
      toast.error(error.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const handleOTPVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await verifyLoginOTP(email, otp, false)
      console.log('OTP verification response:', response)
      
      if (response?.success) {
        toast.success('Login successful!')
        router.push('/dashboard')
      } else {
        toast.error(response?.message || 'OTP verification failed')
      }
    } catch (error: any) {
      toast.error(error.message || 'OTP verification failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Test Login</h1>
          <p className="text-gray-600 mt-2">Test the login flow with OTP verification</p>
        </div>

        {!showOTP ? (
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full"
            >
              {loading ? 'Logging in...' : 'Login'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleOTPVerify} className="space-y-6">
            <div className="text-center mb-4">
              <p className="text-gray-600">
                OTP sent to <strong>{email}</strong>
              </p>
            </div>

            <div>
              <label htmlFor="otp" className="block text-sm font-medium text-gray-700 mb-2">
                Verification Code
              </label>
              <input
                type="text"
                id="otp"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-center text-lg tracking-widest"
                placeholder="000000"
                maxLength={6}
                required
              />
            </div>

            <Button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full"
            >
              {loading ? 'Verifying...' : 'Verify & Login'}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => setShowOTP(false)}
              className="w-full"
            >
              Back to Login
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
