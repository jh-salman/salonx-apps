'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { Button } from '@/components/ui/button'
import { toast } from 'react-hot-toast'
import { Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react'

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  rememberMe: z.boolean().optional(),
})

type LoginFormData = z.infer<typeof loginSchema>

export default function LoginForm() {
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const { webLogin, setError, clearError } = useAuthStore()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  // Enhanced error handling function
  const handleLoginError = (error: any) => {
    console.error('❌ Login error:', error)
    
    let errorMessage = 'Login failed'
    let errorType = 'error'
    let errorIcon = '❌'
    
    // Parse different types of errors
    if (error.response?.data?.error) {
      const apiError = error.response.data.error
      
      // Handle specific API errors
      switch (apiError) {
        case 'Invalid credentials':
          errorMessage = 'Invalid email or password. Please check your credentials.'
          errorType = 'error'
          errorIcon = '🔐'
          break
          
        case 'Account temporarily locked':
          errorMessage = 'Account temporarily locked due to too many failed attempts. Please try again later.'
          errorType = 'error'
          errorIcon = '🔒'
          break
          
        case 'Please verify your email before logging in':
          errorMessage = 'Please verify your email before logging in. Check your inbox for verification email.'
          errorType = 'info'
          errorIcon = '📧'
          break
          
        case 'OTP sent to your email':
          errorMessage = 'OTP sent to your email. Please verify to complete login.'
          errorType = 'info'
          errorIcon = '🔢'
          break
          
        case 'User not found':
          errorMessage = 'No account found with this email address. Please sign up first.'
          errorType = 'error'
          errorIcon = '👤'
          break
          
        case 'Password must be at least 10 characters long':
          errorMessage = 'Password must be at least 10 characters long with uppercase, lowercase, number, and special character.'
          errorType = 'error'
          errorIcon = '🔑'
          break
          
        case 'Too many requests':
          errorMessage = 'Too many login attempts. Please wait a few minutes before trying again.'
          errorType = 'error'
          errorIcon = '⏰'
          break
          
        case 'Network error':
          errorMessage = 'Network connection error. Please check your internet connection.'
          errorType = 'error'
          errorIcon = '🌐'
          break
          
        default:
          errorMessage = apiError
          errorType = 'error'
          errorIcon = '⚠️'
      }
    } else if (error.message) {
      // Handle direct error messages
      if (error.message.includes('Invalid credentials')) {
        errorMessage = 'Invalid email or password. Please check your credentials.'
        errorIcon = '🔐'
      } else if (error.message.includes('Unauthorized')) {
        errorMessage = 'Invalid email or password. Please check your credentials.'
        errorIcon = '🔐'
      } else if (error.message.includes('Network Error')) {
        errorMessage = 'Network connection error. Please check your internet connection.'
        errorIcon = '🌐'
      } else {
        errorMessage = error.message
      }
    }
    
    // Show appropriate toast based on error type
    if (errorType === 'info') {
      toast(errorMessage, {
        icon: errorIcon,
        duration: 5000,
        style: {
          background: '#3B82F6',
          color: '#fff',
        },
      })
    } else {
      toast.error(errorMessage, {
        icon: errorIcon,
        duration: 6000,
        style: {
          background: '#EF4444',
          color: '#fff',
        },
      })
    }
    
    setError(errorMessage)
  }

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true)
    clearError()

    try {
      console.log('🔐 Attempting login for:', data.email)
      
      // Show loading toast
      const loadingToast = toast.loading('Signing you in...', {
        icon: '⏳',
        duration: 10000,
      })
      
      const response = await webLogin(data.email, data.password, data.rememberMe)
      console.log('📨 Login response:', response)
      
      // Dismiss loading toast
      toast.dismiss(loadingToast)
      
      // Check if email verification is required
      if (response?.requiresEmailVerification) {
        console.log('📧 Email verification required')
        toast('Please verify your email before logging in. OTP sent to your email.', {
          icon: '📧',
          duration: 5000,
          style: {
            background: '#3B82F6',
            color: '#fff',
          },
        })
        router.push(`/verify-email?email=${encodeURIComponent(data.email)}`)
        return
      }
      
      // Check if OTP verification is required
      if (response?.requiresOTPVerification) {
        console.log('🔢 OTP verification required')
        toast('OTP sent to your email. Please verify to complete login.', {
          icon: '🔢',
          duration: 5000,
          style: {
            background: '#3B82F6',
            color: '#fff',
          },
        })
        router.push(`/verify-login-otp?email=${encodeURIComponent(data.email)}&rememberMe=${data.rememberMe}`)
        return
      }
      
      // Successful login
      if (response?.success) {
        console.log('✅ Login successful')
        toast.success('Welcome back! 👋', {
          icon: '✅',
          duration: 3000,
          style: {
            background: '#10B981',
            color: '#fff',
          },
        })
        setTimeout(() => {
          router.push('/dashboard')
        }, 100)
      }
      
    } catch (error: any) {
      console.error('❌ Login error caught:', error)
      handleLoginError(error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="bg-white shadow-lg rounded-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Welcome Back</h1>
          <p className="text-gray-600 mt-2">Sign in to your SalonX account</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              Email Address
            </label>
            <input
              {...register('email')}
              type="email"
              id="email"
              className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                errors.email ? 'border-red-300 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Enter your email"
              autoComplete="email"
            />
            {errors.email && (
              <div className="mt-1 flex items-center text-sm text-red-600">
                <AlertCircle className="h-4 w-4 mr-1" />
                {errors.email.message}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <div className="relative">
              <input
                {...register('password')}
                type={showPassword ? 'text' : 'password'}
                id="password"
                className={`w-full px-3 py-2 pr-10 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.password ? 'border-red-300 bg-red-50' : 'border-gray-300'
                }`}
                placeholder="Enter your password"
                autoComplete="current-password"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5 text-gray-400" />
                ) : (
                  <Eye className="h-5 w-5 text-gray-400" />
                )}
              </button>
            </div>
            {errors.password && (
              <div className="mt-1 flex items-center text-sm text-red-600">
                <AlertCircle className="h-4 w-4 mr-1" />
                {errors.password.message}
              </div>
            )}
          </div>

          <div className="flex items-center">
            <input
              {...register('rememberMe')}
              type="checkbox"
              id="rememberMe"
              className="mr-2"
            />
            <label htmlFor="rememberMe" className="text-sm text-gray-700">
              Remember me for 30 days
            </label>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing In...
              </>
            ) : (
              'Sign In'
            )}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            Don't have an account?{' '}
            <button
              onClick={() => router.push('/register')}
              className="font-medium text-blue-600 hover:text-blue-500"
            >
              Sign up
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}