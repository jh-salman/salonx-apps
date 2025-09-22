'use client'

import React, { useState, useEffect } from 'react'
import { 
  Users, 
  Share, 
  Copy, 
  ExternalLink, 
  TrendingUp,
  Award,
  Eye,
  Calendar,
  Filter,
  Download
} from 'lucide-react'
import Layout from '@/components/layout/Layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { referralAPI } from '@/lib/api'
import { toast } from 'react-hot-toast'

interface ReferralData {
  referralCode: string
  clickCount: number
  totalReferrals: number
  activeReferrals: number
  pendingReferrals: number
  directReferrals: Array<{
    id: string
    referred: {
      firstName: string
      lastName: string
      email: string
    }
    status: string
    level: number
    createdAt: string
    conversionAt?: string
  }>
  levelBreakdown: Record<string, { active: number; pending: number; inactive: number }>
}

export default function ReferralsPage() {
  const [referralData, setReferralData] = useState<ReferralData | null>(null)
  const [analytics, setAnalytics] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month')
  const [showReferralTree, setShowReferralTree] = useState(false)

  useEffect(() => {
    fetchReferralData()
    fetchAnalytics()
  }, [period])

  const fetchReferralData = async () => {
    try {
      setLoading(true)
      const response = await referralAPI.getStats()
      if (response.success) {
        setReferralData(response.data)
      }
    } catch (error) {
      console.error('Error fetching referral data:', error)
      toast.error('Failed to load referral data')
    } finally {
      setLoading(false)
    }
  }

  const fetchAnalytics = async () => {
    try {
      const response = await referralAPI.getAnalytics(period)
      if (response.success) {
        setAnalytics(response.data)
      }
    } catch (error) {
      console.error('Error fetching analytics:', error)
    }
  }

  const copyReferralLink = () => {
    if (referralData?.referralCode) {
      const referralUrl = `${window.location.origin}/register?ref=${referralData.referralCode}`
      navigator.clipboard.writeText(referralUrl)
      toast.success('Referral link copied to clipboard!')
    }
  }

  const shareReferralLink = () => {
    if (referralData?.referralCode) {
      const referralUrl = `${window.location.origin}/register?ref=${referralData.referralCode}`
      const text = `Join SalonX and grow your business! Use my referral link: ${referralUrl}`
      
      if (navigator.share) {
        navigator.share({
          title: 'Join SalonX',
          text: text,
          url: referralUrl
        })
      } else {
        navigator.clipboard.writeText(text)
        toast.success('Referral message copied to clipboard!')
      }
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800'
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'inactive': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getConversionRate = () => {
    if (!referralData || referralData.clickCount === 0) return '0.00'
    return ((referralData.totalReferrals / referralData.clickCount) * 100).toFixed(2)
  }

  if (loading) {
    return (
      <Layout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-gray-900">My Network</h1>
            <div className="animate-pulse bg-gray-200 h-10 w-32 rounded"></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="animate-pulse bg-gray-200 h-32 rounded-lg"></div>
            ))}
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Network</h1>
            <p className="text-gray-600">Manage your referral network and track performance</p>
          </div>
          <div className="flex items-center space-x-3">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as 'week' | 'month' | 'year')}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="year">This Year</option>
            </select>
            <Button onClick={fetchReferralData}>
              <TrendingUp className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <Users className="h-4 w-4 mr-2" />
                Total Referrals
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{referralData?.totalReferrals || 0}</div>
              <p className="text-xs text-muted-foreground">
                {referralData?.activeReferrals || 0} active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <Eye className="h-4 w-4 mr-2" />
                Link Clicks
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{referralData?.clickCount || 0}</div>
              <p className="text-xs text-muted-foreground">
                {getConversionRate()}% conversion rate
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <Award className="h-4 w-4 mr-2" />
                Active Network
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {referralData?.activeReferrals || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                {referralData?.pendingReferrals || 0} pending
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <TrendingUp className="h-4 w-4 mr-2" />
                Performance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {analytics?.totalReferrals || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                This {period}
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
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg">
              <div>
                <div className="text-3xl font-mono font-bold text-blue-600 mb-2">
                  {referralData?.referralCode}
                </div>
                <p className="text-sm text-gray-600 mb-3">
                  Share this code or link to earn commissions and tokens!
                </p>
                <div className="text-xs text-gray-500">
                  Referral URL: {window.location.origin}/register?ref={referralData?.referralCode}
                </div>
              </div>
              <div className="flex flex-col space-y-2">
                <Button onClick={copyReferralLink} className="flex items-center">
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Link
                </Button>
                <Button variant="outline" onClick={shareReferralLink}>
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Share
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Referral List */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Direct Referrals */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center">
                  <Users className="h-5 w-5 mr-2" />
                  Direct Referrals ({referralData?.directReferrals?.length || 0})
                </span>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {referralData?.directReferrals && referralData.directReferrals.length > 0 ? (
                <div className="space-y-3">
                  {referralData.directReferrals.map((referral) => (
                    <div key={referral.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">
                          {referral.referred.firstName} {referral.referred.lastName}
                        </p>
                        <p className="text-sm text-gray-500">{referral.referred.email}</p>
                        <p className="text-xs text-gray-400">
                          Joined: {new Date(referral.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge className={getStatusColor(referral.status)}>
                          {referral.status}
                        </Badge>
                        <p className="text-xs text-gray-500 mt-1">Level {referral.level}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No referrals yet</h3>
                  <p className="text-gray-600 mb-4">
                    Start sharing your referral code to build your network!
                  </p>
                  <Button onClick={copyReferralLink}>
                    <Share className="h-4 w-4 mr-2" />
                    Share Your Code
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Level Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Award className="h-5 w-5 mr-2" />
                Network Levels
              </CardTitle>
            </CardHeader>
            <CardContent>
              {referralData?.levelBreakdown && Object.keys(referralData.levelBreakdown).length > 0 ? (
                <div className="space-y-4">
                  {Object.entries(referralData.levelBreakdown).map(([level, counts]) => (
                    <div key={level} className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">
                          {level.replace('level', 'Level ')}
                        </p>
                        <p className="text-sm text-gray-500">
                          {counts.active + counts.pending + counts.inactive} total
                        </p>
                      </div>
                      <div className="flex space-x-2">
                        {counts.active > 0 && (
                          <Badge className="bg-green-100 text-green-800">
                            {counts.active} active
                          </Badge>
                        )}
                        {counts.pending > 0 && (
                          <Badge className="bg-yellow-100 text-yellow-800">
                            {counts.pending} pending
                          </Badge>
                        )}
                        {counts.inactive > 0 && (
                          <Badge className="bg-gray-100 text-gray-800">
                            {counts.inactive} inactive
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Award className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">
                    Your network levels will appear here as you grow your referrals.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Analytics Timeline */}
        {analytics?.timeline && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="h-5 w-5 mr-2" />
                Referral Timeline ({period})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analytics.timeline.map((point: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium">{point.label}</p>
                      <p className="text-sm text-gray-500">{point.date}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-blue-600">
                        {point.referrals} referrals
                      </p>
                      <p className="text-sm text-green-600">
                        {point.conversions} conversions
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  )
}
