'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { Button } from '@/components/ui/button'
import { toast } from 'react-hot-toast'

export default function DebugLoginPage() {
  const [email, setEmail] = useState('demo@salonx.com')
  const [password, setPassword] = useState('DemoPass123!')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [showOTP, setShowOTP] = useState(false)
  const [debugInfo, setDebugInfo] = useState('')
  const router = useRouter()
  const { webLogin, verifyLoginOTP } = useAuthStore()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setDebugInfo('')

    try {
      console.log('🔐 Attempting login for:', email)
      setDebugInfo(`🔐 Attempting login for: ${email}`)
      
      const response = await webLogin(email, password, false)
      console.log('📨 Login response:', response)
      setDebugInfo(prev => prev + `\n📨 Login response: ${JSON.stringify(response, null, 2)}`)
      
      if (response?.requiresOTPVerification) {
        console.log('🔢 OTP verification required')
        setDebugInfo(prev => prev + `\n🔢 OTP verification required`)
        toast('OTP sent to your email. Please verify to complete login.', {
          icon: 'ℹ️',
          duration: 4000,
        })
        setShowOTP(true)
      } else if (response?.success) {
        console.log('✅ Login successful')
        setDebugInfo(prev => prev + `\n✅ Login successful`)
        toast.success('Login successful!')
        router.push('/dashboard')
      } else {
        console.log('❌ Login failed:', response)
        setDebugInfo(prev => prev + `\n❌ Login failed: ${JSON.stringify(response)}`)
        toast.error(response?.message || 'Login failed')
      }
    } catch (error: any) {
      console.error('❌ Login error:', error)
      setDebugInfo(prev => prev + `\n❌ Login error: ${error.message}`)
      toast.error(error.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const handleOTPVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      console.log('🔢 Verifying OTP:', otp)
      setDebugInfo(prev => prev + `\n🔢 Verifying OTP: ${otp}`)
      
      const response = await verifyLoginOTP(email, otp, false)
      console.log('📨 OTP verification response:', response)
      setDebugInfo(prev => prev + `\n📨 OTP verification response: ${JSON.stringify(response, null, 2)}`)
      
      if (response?.success) {
        console.log('✅ OTP verification successful')
        setDebugInfo(prev => prev + `\n✅ OTP verification successful`)
        toast.success('Login successful!')
        router.push('/dashboard')
      } else {
        console.log('❌ OTP verification failed:', response)
        setDebugInfo(prev => prev + `\n❌ OTP verification failed: ${JSON.stringify(response)}`)
        toast.error(response?.message || 'OTP verification failed')
      }
    } catch (error: any) {
      console.error('❌ OTP verification error:', error)
      setDebugInfo(prev => prev + `\n❌ OTP verification error: ${error.message}`)
      toast.error(error.message || 'OTP verification failed')
    } finally {
      setLoading(false)
    }
  }

  const clearDebug = () => {
    setDebugInfo('')
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white shadow-lg rounded-lg p-8">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900">Debug Login Flow</h1>
            <p className="text-gray-600 mt-2">Test the complete login flow with detailed debugging</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Login Form */}
            <div>
              <h2 className="text-lg font-semibold mb-4">Login Form</h2>
              
              {!showOTP ? (
                <form onSubmit={handleLogin} className="space-y-4">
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
                <form onSubmit={handleOTPVerify} className="space-y-4">
                  <div className="text-center mb-4">
                    <p className="text-gray-600">
                      OTP sent to <strong>{email}</strong>
                    </p>
                    <p className="text-sm text-gray-500 mt-2">
                      Check API logs for OTP code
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

            {/* Debug Info */}
            <div>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold">Debug Information</h2>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={clearDebug}
                >
                  Clear
                </Button>
              </div>
              
              <div className="bg-gray-100 p-4 rounded-lg h-96 overflow-y-auto">
                <pre className="text-sm text-gray-800 whitespace-pre-wrap">
                  {debugInfo || 'Debug information will appear here...'}
                </pre>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="mt-8 p-4 bg-blue-50 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2">Instructions:</h3>
            <ol className="text-sm text-blue-800 space-y-1">
              <li>1. Click "Login" to start the login process</li>
              <li>2. Check the debug information for API responses</li>
              <li>3. Check API logs for OTP code: <code>docker logs salonx-api --tail 5</code></li>
              <li>4. Enter the OTP code in the verification form</li>
              <li>5. Complete the login process</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  )
}
