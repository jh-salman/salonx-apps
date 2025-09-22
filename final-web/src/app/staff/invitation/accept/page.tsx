'use client'

import React, { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useQuery, useMutation } from '@tanstack/react-query'
import { CheckCircle, AlertCircle, Loader2, Eye, EyeOff, UserPlus, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { dashboardAPI } from '@/lib/api'
import { toast } from 'react-hot-toast'

interface InvitationData {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
  message?: string
  expiresAt: string
  tenant: {
    id: string
    name: string
    domain: string
  }
  invitedBy: {
    firstName: string
    lastName: string
    email: string
  }
}

function AcceptInvitationContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const token = searchParams.get('token')
  
  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: '',
    phone: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isAccepting, setIsAccepting] = useState(false)

  // Fetch invitation data
  const { data: invitation, isLoading, error } = useQuery({
    queryKey: ['staff-invitation', token],
    queryFn: () => dashboardAPI.getStaffInvitationByToken(token!),
    enabled: !!token,
    select: (response) => response.data as InvitationData
  })

  // Accept invitation mutation
  const acceptMutation = useMutation({
    mutationFn: (data: { password?: string; phone?: string }) => 
      dashboardAPI.acceptStaffInvitation(token!, data),
    onSuccess: (response) => {
      if (response.data.requiresSignup) {
        // User doesn't exist - redirect to signup
        toast.success('Please complete your signup to join the team!')
        router.push(`/register?invitation=${token}&email=${invitation?.email}&firstName=${invitation?.firstName}&lastName=${invitation?.lastName}`)
      } else {
        // User exists - auto-added to staff
        toast.success('Welcome to the team! You have been automatically added.')
        router.push('/login?message=joined-team')
      }
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to accept invitation')
      setIsAccepting(false)
    }
  })

  // Complete signup mutation
  const signupMutation = useMutation({
    mutationFn: (data: { password: string; phone?: string }) => 
      dashboardAPI.completeSignupForInvitedUser(token!, data),
    onSuccess: (response) => {
      toast.success('Account created successfully! Welcome to the team!')
      router.push('/login?message=account-created')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to create account')
    }
  })

  const handleAcceptInvitation = async () => {
    if (!token) return
    
    setIsAccepting(true)
    
    try {
      // Try to accept invitation (no password required for existing users)
      await acceptMutation.mutateAsync({
        phone: formData.phone || undefined
      })
    } catch (error) {
      console.error('Error accepting invitation:', error)
    } finally {
      setIsAccepting(false)
    }
  }

  const handleCompleteSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    if (formData.password.length < 8) {
      toast.error('Password must be at least 8 characters long')
      return
    }

    await signupMutation.mutateAsync({
      password: formData.password,
      phone: formData.phone || undefined
    })
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <div className="text-center">
              <AlertCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Invalid Invitation</h2>
              <p className="text-gray-600">No invitation token provided.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <div className="text-center">
              <Loader2 className="mx-auto h-12 w-12 text-blue-500 animate-spin mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Loading Invitation</h2>
              <p className="text-gray-600">Please wait while we verify your invitation...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error || !invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <div className="text-center">
              <AlertCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Invalid Invitation</h2>
              <p className="text-gray-600">
                {(error as any)?.response?.data?.error || 'This invitation is invalid or has expired.'}
              </p>
              <Button 
                onClick={() => router.push('/login')}
                className="mt-4"
              >
                Go to Login
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
            <UserPlus className="h-8 w-8 text-blue-600" />
          </div>
          <CardTitle className="text-2xl font-bold text-gray-900">
            You're Invited!
          </CardTitle>
          <p className="text-gray-600 mt-2">
            {invitation.invitedBy.firstName} {invitation.invitedBy.lastName} has invited you to join{' '}
            <span className="font-semibold text-blue-600">{invitation.tenant.name}</span>
          </p>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Invitation Details */}
          <div className="bg-gray-50 rounded-lg p-4 space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Your Role:</span>
              <span className="font-medium">{invitation.role}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Email:</span>
              <span className="font-medium">{invitation.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Name:</span>
              <span className="font-medium">{invitation.firstName} {invitation.lastName}</span>
            </div>
            {invitation.message && (
              <div className="pt-3 border-t">
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Message:</span> {invitation.message}
                </p>
              </div>
            )}
          </div>

          {/* Phone Number (Optional) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Phone Number (Optional)
            </label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="+8801711000000"
            />
          </div>

          {/* Accept Button */}
          <Button
            onClick={handleAcceptInvitation}
            disabled={isAccepting || acceptMutation.isPending}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 text-lg"
          >
            {isAccepting || acceptMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                Accept Invitation
                <ArrowRight className="ml-2 h-5 w-5" />
              </>
            )}
          </Button>

          {/* Info Text */}
          <div className="text-center">
            <p className="text-sm text-gray-500">
              By accepting this invitation, you will be automatically added to the team.
              {invitation.email.includes('@') && (
                <>
                  <br />
                  If you don't have an account yet, you'll be redirected to create one.
                </>
              )}
            </p>
          </div>

          {/* Decline Button */}
          <div className="text-center">
            <Button
              variant="outline"
              onClick={() => router.push('/login')}
              className="text-gray-600"
            >
              Decline Invitation
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function AcceptInvitationPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <div className="text-center">
              <Loader2 className="mx-auto h-12 w-12 text-blue-500 animate-spin mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Loading...</h2>
            </div>
          </CardContent>
        </Card>
      </div>
    }>
      <AcceptInvitationContent />
    </Suspense>
  )
}