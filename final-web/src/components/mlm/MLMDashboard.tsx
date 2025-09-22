'use client'

import React, { useState, useEffect } from 'react'
import { 
  Users, 
  Coins, 
  TrendingUp, 
  Share, 
  Gift,
  DollarSign,
  Target,
  Award,
  Copy,
  ExternalLink,
  RefreshCw
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { Button } from '../ui/button'
import { Badge } from '../ui/badge'
import { mlmAPI, referralAPI, tokenAPI, commissionAPI } from '@/lib/api'
import { toast } from 'react-hot-toast'

interface MLMDashboardData {
  referrals: {
    referralCode: string
    totalReferrals: number
    activeReferrals: number
    clickCount: number
  }
  tokens: {
    balance: number
    lifetimeEarned: number
    lifetimeSpent: number
  }
  commissions: {
    totals: {
      total: number
      pending: number
      paid: number
    }
  }
  summary: {
    totalReferrals: number
    activeReferrals: number
    tokenBalance: number
    monthlyCommissions: number
    pendingCommissions: number
  }
  recentActivity: Array<{
    type: string
    title: string
    description: string
    amount?: number
    timestamp: string
    status: string
  }>
}

export default function MLMDashboard() {
  const [dashboardData, setDashboardData] = useState<MLMDashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const response = await mlmAPI.getDashboard()
      if (response.success) {
        setDashboardData(response.data)
      }
    } catch (error) {
      console.error('Error fetching MLM dashboard:', error)
      toast.error('Failed to load MLM dashboard')
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = async () => {
    try {
      setRefreshing(true)
      await fetchDashboardData()
      toast.success('Dashboard refreshed')
    } catch (error) {
      toast.error('Failed to refresh dashboard')
    } finally {
      setRefreshing(false)
    }
  }

  const copyReferralCode = () => {
    if (dashboardData?.referrals?.referralCode) {
      const referralUrl = `${window.location.origin}/register?ref=${dashboardData.referrals.referralCode}`
      navigator.clipboard.writeText(referralUrl)
      toast.success('Referral link copied to clipboard!')
    }
  }

  const shareReferralCode = () => {
    if (dashboardData?.referrals?.referralCode) {
      const referralUrl = `${window.location.origin}/register?ref=${dashboardData.referrals.referralCode}`
      const text = `Join SalonX and grow your business! Use my referral link: ${referralUrl}`
      
      if (navigator.share) {
        navigator.share({
          title: 'Join SalonX',
          text: text,
          url: referralUrl
        })
      } else {
        // Fallback to copying
        navigator.clipboard.writeText(text)
        toast.success('Referral message copied to clipboard!')
      }
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-gray-900">MLM Dashboard</h1>
          <div className="animate-pulse bg-gray-200 h-10 w-24 rounded"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse bg-gray-200 h-32 rounded-lg"></div>
          ))}
        </div>
      </div>
    )
  }

  if (!dashboardData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Failed to load MLM dashboard</p>
          <Button onClick={fetchDashboardData}>Try Again</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">MLM Dashboard</h1>
        <Button 
          variant="outline" 
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center space-x-2"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </Button>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Referrals */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Referrals</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.summary.totalReferrals}</div>
            <p className="text-xs text-muted-foreground">
              {dashboardData.summary.activeReferrals} active
            </p>
          </CardContent>
        </Card>

        {/* Token Balance */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Token Balance</CardTitle>
            <Coins className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {dashboardData.summary.tokenBalance.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              ~${(dashboardData.summary.tokenBalance / 100).toFixed(2)} value
            </p>
          </CardContent>
        </Card>

        {/* Monthly Commissions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Commissions</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              ${dashboardData.summary.monthlyCommissions.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              ${dashboardData.summary.pendingCommissions.toFixed(2)} pending
            </p>
          </CardContent>
        </Card>

        {/* Referral Clicks */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Referral Clicks</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.referrals.clickCount}</div>
            <p className="text-xs text-muted-foreground">
              {dashboardData.referrals.clickCount > 0 
                ? `${((dashboardData.summary.totalReferrals / dashboardData.referrals.clickCount) * 100).toFixed(1)}% conversion`
                : 'No clicks yet'
              }
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Referral Code Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Share className="h-5 w-5 mr-2" />
            Your Referral Code
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4">
            <div className="flex-1">
              <div className="text-2xl font-mono font-bold text-blue-600 mb-2">
                {dashboardData.referrals.referralCode}
              </div>
              <p className="text-sm text-gray-600">
                Share this code or link to earn commissions and tokens when people join!
              </p>
            </div>
            <div className="flex space-x-2">
              <Button variant="outline" onClick={copyReferralCode}>
                <Copy className="h-4 w-4 mr-2" />
                Copy Link
              </Button>
              <Button onClick={shareReferralCode}>
                <ExternalLink className="h-4 w-4 mr-2" />
                Share
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Award className="h-5 w-5 mr-2" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          {dashboardData.recentActivity && dashboardData.recentActivity.length > 0 ? (
            <div className="space-y-4">
              {dashboardData.recentActivity.slice(0, 5).map((activity, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-full ${
                      activity.type === 'referral' ? 'bg-blue-100' :
                      activity.type === 'token' ? 'bg-yellow-100' :
                      activity.type === 'commission' ? 'bg-green-100' :
                      'bg-gray-100'
                    }`}>
                      {activity.type === 'referral' ? (
                        <Users className="h-4 w-4 text-blue-600" />
                      ) : activity.type === 'token' ? (
                        <Coins className="h-4 w-4 text-yellow-600" />
                      ) : activity.type === 'commission' ? (
                        <DollarSign className="h-4 w-4 text-green-600" />
                      ) : (
                        <Target className="h-4 w-4 text-gray-600" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{activity.title}</p>
                      <p className="text-sm text-gray-600">{activity.description}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    {activity.amount && (
                      <p className={`font-medium ${
                        activity.type === 'token' ? 'text-yellow-600' :
                        activity.type === 'commission' ? 'text-green-600' :
                        'text-blue-600'
                      }`}>
                        {activity.type === 'token' ? `+${activity.amount} tokens` :
                         activity.type === 'commission' ? `$${activity.amount}` :
                         `+${activity.amount}`}
                      </p>
                    )}
                    <Badge variant={
                      activity.status === 'completed' ? 'default' :
                      activity.status === 'pending' ? 'secondary' :
                      'outline'
                    }>
                      {activity.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No activity yet</h3>
              <p className="text-gray-600 mb-4">
                Start sharing your referral code to see activity here!
              </p>
              <Button onClick={copyReferralCode}>
                <Share className="h-4 w-4 mr-2" />
                Share Referral Code
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => window.location.href = '/mlm/referrals'}>
          <CardContent className="p-6 text-center">
            <Users className="h-12 w-12 text-blue-600 mx-auto mb-4" />
            <h3 className="font-semibold text-gray-900 mb-2">Manage Referrals</h3>
            <p className="text-sm text-gray-600">
              View your referral tree, analytics, and performance metrics
            </p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => window.location.href = '/mlm/tokens'}>
          <CardContent className="p-6 text-center">
            <Coins className="h-12 w-12 text-yellow-600 mx-auto mb-4" />
            <h3 className="font-semibold text-gray-900 mb-2">Token Wallet</h3>
            <p className="text-sm text-gray-600">
              Manage your tokens, view rewards, and redeem benefits
            </p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => window.location.href = '/mlm/commissions'}>
          <CardContent className="p-6 text-center">
            <DollarSign className="h-12 w-12 text-green-600 mx-auto mb-4" />
            <h3 className="font-semibold text-gray-900 mb-2">Commission Earnings</h3>
            <p className="text-sm text-gray-600">
              Track your commission earnings and payment history
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
