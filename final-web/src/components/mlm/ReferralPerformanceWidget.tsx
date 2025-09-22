'use client'

import React, { useState, useEffect } from 'react'
import { Users, TrendingUp, Share, Award } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { Button } from '../ui/button'
import { Badge } from '../ui/badge'
import { referralAPI } from '@/lib/api'

interface ReferralStats {
  referralCode: string
  clickCount: number
  totalReferrals: number
  activeReferrals: number
  pendingReferrals: number
  directReferrals: Array<{
    referred: {
      firstName: string
      lastName: string
      email: string
    }
    status: string
    createdAt: string
  }>
}

export default function ReferralPerformanceWidget() {
  const [stats, setStats] = useState<ReferralStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchReferralStats()
  }, [])

  const fetchReferralStats = async () => {
    try {
      setLoading(true)
      const response = await referralAPI.getStats()
      if (response.success) {
        setStats(response.data)
      }
    } catch (error) {
      console.error('Error fetching referral stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const getConversionRate = () => {
    if (!stats || stats.clickCount === 0) return '0.00'
    return ((stats.totalReferrals / stats.clickCount) * 100).toFixed(2)
  }

  if (loading) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="h-5 w-5 mr-2" />
            Referral Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!stats) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="h-5 w-5 mr-2" />
            Referral Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <p className="text-gray-500 mb-4">Failed to load referral data</p>
            <Button size="sm" onClick={fetchReferralStats}>
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Users className="h-5 w-5 mr-2" />
            Referral Performance
          </div>
          <Button 
            size="sm" 
            variant="outline"
            onClick={() => window.location.href = '/mlm/referrals'}
          >
            View All
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Key Metrics */}
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-3 bg-blue-50 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">
              {stats.totalReferrals}
            </div>
            <div className="text-sm text-gray-600">Total Referrals</div>
          </div>
          <div className="text-center p-3 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              {stats.activeReferrals}
            </div>
            <div className="text-sm text-gray-600">Active</div>
          </div>
        </div>

        {/* Performance Metrics */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Click Count:</span>
            <span className="font-medium">{stats.clickCount}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Conversion Rate:</span>
            <Badge variant={
              parseFloat(getConversionRate()) > 10 ? 'default' :
              parseFloat(getConversionRate()) > 5 ? 'secondary' : 'outline'
            }>
              {getConversionRate()}%
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Pending:</span>
            <span className="font-medium text-yellow-600">
              {stats.pendingReferrals}
            </span>
          </div>
        </div>

        {/* Recent Referrals */}
        {stats.directReferrals && stats.directReferrals.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">Recent Referrals</h4>
            <div className="space-y-2">
              {stats.directReferrals.slice(0, 3).map((referral, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <div>
                    <p className="text-sm font-medium">
                      {referral.referred.firstName} {referral.referred.lastName}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(referral.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant={
                    referral.status === 'active' ? 'default' :
                    referral.status === 'pending' ? 'secondary' : 'outline'
                  }>
                    {referral.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="pt-2 border-t space-y-2">
          <Button 
            size="sm" 
            className="w-full"
            onClick={() => {
              const referralUrl = `${window.location.origin}/register?ref=${stats.referralCode}`
              navigator.clipboard.writeText(referralUrl)
              // You might want to add a toast notification here
            }}
          >
            <Share className="h-4 w-4 mr-2" />
            Share Referral Link
          </Button>
          
          {stats.totalReferrals === 0 && (
            <div className="text-center py-2">
              <Award className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-xs text-gray-500">
                Share your referral code to start earning!
              </p>
            </div>
          )}
        </div>

        {/* Performance Tip */}
        {stats.clickCount > 0 && stats.totalReferrals === 0 && (
          <div className="bg-yellow-50 p-3 rounded-lg">
            <div className="flex items-center">
              <TrendingUp className="h-4 w-4 text-yellow-600 mr-2" />
              <p className="text-xs text-yellow-800">
                You have {stats.clickCount} clicks but no conversions yet. 
                Try personalizing your referral message!
              </p>
            </div>
          </div>
        )}

        {/* Success Message */}
        {stats.activeReferrals > 0 && (
          <div className="bg-green-50 p-3 rounded-lg">
            <div className="flex items-center">
              <Award className="h-4 w-4 text-green-600 mr-2" />
              <p className="text-xs text-green-800">
                Great job! You have {stats.activeReferrals} active referrals earning you commissions.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
