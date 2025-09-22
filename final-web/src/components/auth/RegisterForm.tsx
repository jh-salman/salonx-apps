'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useRouter, useSearchParams } from 'next/navigation'
import { authAPI, referralAPI } from '@/lib/api'
import { useAuthStore } from '@/store/auth'
import { Button } from '@/components/ui/button'
import { toast } from 'react-hot-toast'
import { Eye, EyeOff, Loader2, AlertCircle, Users, Gift } from 'lucide-react'

const registerSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().min(2, 'Last name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(10, 'Password must be at least 10 characters'),
  confirmPassword: z.string(),
  referralCode: z.string().optional(),
  userType: z.enum(['individual', 'brand_owner', 'staff_member', 'hybrid']).optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
})

type RegisterFormData = z.infer<typeof registerSchema>

export default function RegisterForm() {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [referralInfo, setReferralInfo] = useState<any>(null)
  const [validatingReferral, setValidatingReferral] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  const { setError, clearError } = useAuthStore()

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  })

  // Check for referral code in URL and validate it
  useEffect(() => {
    const referralCode = searchParams.get('ref')
    if (referralCode) {
      setValue('referralCode', referralCode)
      validateReferralCode(referralCode)
    }
  }, [searchParams, setValue])

  const validateReferralCode = async (code: string) => {
    if (!code) return
    
    try {
      setValidatingReferral(true)
      const response = await referralAPI.validateCode(code)
      if (response.success && response.data.valid) {
        setReferralInfo(response.data)
        toast.success(`You've been invited by ${response.data.referrer.firstName} ${response.data.referrer.lastName}!`)
      } else {
        toast.error('Invalid referral code')
        setReferralInfo(null)
      }
    } catch (error) {
      console.error('Error validating referral code:', error)
      setReferralInfo(null)
    } finally {
      setValidatingReferral(false)
    }
  }

  // Enhanced error handling function
  const handleRegisterError = (error: any) => {
    console.error('❌ Registration error:', error)
    
    let errorMessage = 'Registration failed'
    let errorType = 'error'
    let errorIcon = '❌'
    
    // Parse different types of errors
    if (error.response?.data?.error) {
      const apiError = error.response.data.error
      
      // Handle specific API errors
      switch (apiError) {
        case 'Email already exists':
          errorMessage = 'An account with this email already exists. Please use a different email or try logging in.'
          errorType = 'error'
          errorIcon = '📧'
          break
          
        case 'Password must be at least 10 characters long':
          errorMessage = 'Password must be at least 10 characters long with uppercase, lowercase, number, and special character.'
          errorType = 'error'
          errorIcon = '🔑'
          break
          
        case 'Invalid email format':
          errorMessage = 'Please enter a valid email address.'
          errorType = 'error'
          errorIcon = '📧'
          break
          
        case 'First name is required':
          errorMessage = 'Please enter your first name.'
          errorType = 'error'
          errorIcon = '👤'
          break
          
        case 'Last name is required':
          errorMessage = 'Please enter your last name.'
          errorType = 'error'
          errorIcon = '👤'
          break
          
          
        case 'Too many requests':
          errorMessage = 'Too many registration attempts. Please wait a few minutes before trying again.'
          errorType = 'error'
          errorIcon = '⏰'
          break
          
        case 'Network error':
          errorMessage = 'Network connection error. Please check your internet connection.'
          errorType = 'error'
          errorIcon = '🌐'
          break
          
        case 'Server error':
          errorMessage = 'Server is temporarily unavailable. Please try again later.'
          errorType = 'error'
          errorIcon = '🔧'
          break
          
        default:
          errorMessage = apiError
          errorType = 'error'
          errorIcon = '⚠️'
      }
    } else if (error.message) {
      errorMessage = error.message
    }
    
    // Show appropriate toast based on error type
    toast.error(errorMessage, {
      icon: errorIcon,
      duration: 6000,
      style: {
        background: '#EF4444',
        color: '#fff',
      },
    })
    
    setError(errorMessage)
  }

  const onSubmit = async (data: RegisterFormData) => {
    setIsLoading(true)
    clearError()

    try {
      const { confirmPassword, ...registerData } = data
      
      // Show loading toast
      const loadingToast = toast.loading('Creating your account...', {
        icon: '⏳',
        duration: 10000,
      })
      
      // Include referral tracking
      if (data.referralCode && referralInfo) {
        await referralAPI.trackClick(data.referralCode, {
          source: 'registration_form',
          timestamp: new Date().toISOString()
        })
      }
      
      const response = await authAPI.register(registerData)
      
      // Dismiss loading toast
      toast.dismiss(loadingToast)
      
      if (response.success) {
        toast.success('Registration successful! Please verify your email.', {
          icon: '✅',
          duration: 5000,
          style: {
            background: '#10B981',
            color: '#fff',
          },
        })
        router.push(`/verify-email?email=${encodeURIComponent(data.email)}`)
      }
      
    } catch (error: any) {
      handleRegisterError(error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="bg-white shadow-lg rounded-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Create Account</h1>
          <p className="text-gray-600 mt-2">Join SalonX and start managing your salon</p>
        </div>

        {/* Referral Information */}
        {referralInfo && (
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-green-50 border border-blue-200 rounded-lg">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 rounded-full">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-blue-900">
                  You've been invited by {referralInfo.referrer.firstName} {referralInfo.referrer.lastName}!
                </h3>
                <p className="text-sm text-blue-700">
                  Join their network and both of you will earn rewards
                </p>
              </div>
              <div className="text-center">
                <Gift className="h-6 w-6 text-green-600 mx-auto mb-1" />
                <p className="text-xs text-green-700 font-medium">Welcome Bonus</p>
                <p className="text-sm font-bold text-green-800">+100 Tokens</p>
              </div>
            </div>
          </div>
        )}

        {/* Validating Referral Code */}
        {validatingReferral && (
          <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-center space-x-3">
              <Loader2 className="h-5 w-5 text-yellow-600 animate-spin" />
              <p className="text-yellow-800">Validating referral code...</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-2">
                First Name
              </label>
              <input
                {...register('firstName')}
                type="text"
                id="firstName"
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.firstName ? 'border-red-300 bg-red-50' : 'border-gray-300'
                }`}
                placeholder="First name"
                autoComplete="given-name"
              />
              {errors.firstName && (
                <div className="mt-1 flex items-center text-sm text-red-600">
                  <AlertCircle className="h-4 w-4 mr-1" />
                  {errors.firstName.message}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-2">
                Last Name
              </label>
              <input
                {...register('lastName')}
                type="text"
                id="lastName"
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.lastName ? 'border-red-300 bg-red-50' : 'border-gray-300'
                }`}
                placeholder="Last name"
                autoComplete="family-name"
              />
              {errors.lastName && (
                <div className="mt-1 flex items-center text-sm text-red-600">
                  <AlertCircle className="h-4 w-4 mr-1" />
                  {errors.lastName.message}
                </div>
              )}
            </div>
          </div>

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
                autoComplete="new-password"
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

          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
              Confirm Password
            </label>
            <div className="relative">
              <input
                {...register('confirmPassword')}
                type={showConfirmPassword ? 'text' : 'password'}
                id="confirmPassword"
                className={`w-full px-3 py-2 pr-10 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.confirmPassword ? 'border-red-300 bg-red-50' : 'border-gray-300'
                }`}
                placeholder="Confirm your password"
                autoComplete="new-password"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-5 w-5 text-gray-400" />
                ) : (
                  <Eye className="h-5 w-5 text-gray-400" />
                )}
              </button>
            </div>
            {errors.confirmPassword && (
              <div className="mt-1 flex items-center text-sm text-red-600">
                <AlertCircle className="h-4 w-4 mr-1" />
                {errors.confirmPassword.message}
              </div>
            )}
          </div>


          <Button
            type="submit"
            className="w-full"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating Account...
              </>
            ) : (
              'Create Account'
            )}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            Already have an account?{' '}
            <button
              onClick={() => router.push('/login')}
              className="font-medium text-blue-600 hover:text-blue-500"
            >
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}