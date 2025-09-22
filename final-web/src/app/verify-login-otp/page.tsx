'use client'

import React, { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { Button } from '@/components/ui/button'
import { toast } from 'react-hot-toast'
import { Loader2, CheckCircle } from 'lucide-react'

function VerifyLoginOTPContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { verifyLoginOTP, sendOTP } = useAuthStore()
  
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [resendLoading, setResendLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  
  const email = searchParams.get('email') || ''
  const rememberMe = searchParams.get('rememberMe') === 'true'

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await verifyLoginOTP(email, otp, rememberMe)
      if (response.success) {
        setSuccess(true)
        toast.success('Login successful!')
        setTimeout(() => {
          router.push('/dashboard')
        }, 2000)
      }
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setResendLoading(true)

    try {
      await sendOTP(email, 'login')
      toast.success('OTP sent successfully!')
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setResendLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Login Successful!
            </h2>
            <p className="text-gray-600">
              Redirecting to dashboard...
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Verify Login
          </h2>
          <p className="text-gray-600">
            We've sent a verification code to <strong>{email}</strong>
          </p>
        </div>

        <form onSubmit={handleVerify} className="space-y-6">
          <div>
            <label htmlFor="otp" className="block text-sm font-medium text-gray-700 mb-2">
              Verification Code
            </label>
            <input
              type="text"
              id="otp"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
              maxLength={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-center text-lg tracking-widest"
              placeholder="000000"
            />
          </div>

          <Button
            type="submit"
            disabled={loading || otp.length !== 6}
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : (
              'Verify & Login'
            )}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={handleResend}
            disabled={resendLoading}
            className="text-sm text-gray-600 hover:text-blue-600 transition-colors duration-200"
          >
            {resendLoading ? (
              <>
                <Loader2 className="inline mr-1 h-3 w-3 animate-spin" />
                Sending...
              </>
            ) : (
              "Didn't receive the code? Resend"
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function VerifyLoginOTPPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <VerifyLoginOTPContent />
    </Suspense>
  )
}

