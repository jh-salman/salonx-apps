'use client'

import React, { useState, useEffect } from 'react'
import { 
  DollarSign, 
  TrendingUp, 
  Calendar,
  Award,
  Clock,
  CheckCircle,
  XCircle,
  Settings,
  BarChart3,
  RefreshCw,
  Download
} from 'lucide-react'
import Layout from '@/components/layout/Layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { commissionAPI } from '@/lib/api'
import { toast } from 'react-hot-toast'

interface CommissionEarnings {
  commissions: Array<{
    id: string
    level: number
    rate: number
    baseAmount: number
    commissionAmount: number
    status: string
    createdAt: string
    paidAt?: string
    periodStart: string
    periodEnd: string
  }>
  totals: {
    pending: number
    approved: number
    paid: number
    canceled: number
    total: number
  }
  levelBreakdown: Record<string, { amount: number; count: number }>
  period: string
}

interface CommissionSettings {
  effectiveRates: {
    level1: number
    level2: number
    level3: number
    level4: number
    level5: number
    maxLevels: number
  }
  template: {
    name: string
    description: string
  }
}

export default function CommissionsPage() {
  const [earnings, setEarnings] = useState<CommissionEarnings | null>(null)
  const [settings, setSettings] = useState<CommissionSettings | null>(null)
  const [analytics, setAnalytics] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month')
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'paid' | 'canceled'>('all')

  useEffect(() => {
    fetchCommissionData()
  }, [period, statusFilter])

  const fetchCommissionData = async () => {
    try {
      setLoading(true)
      const [earningsRes, settingsRes, analyticsRes] = await Promise.all([
        commissionAPI.getEarnings(period, statusFilter === 'all' ? undefined : statusFilter),
        commissionAPI.getSettings(),
        commissionAPI.getAnalytics(period)
      ])

      if (earningsRes.success) setEarnings(earningsRes.data)
      if (settingsRes.success) setSettings(settingsRes.data)
      if (analyticsRes.success) setAnalytics(analyticsRes.data)
    } catch (error) {
      console.error('Error fetching commission data:', error)
      toast.error('Failed to load commission data')
    } finally {
      setLoading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4 text-yellow-500" />
      case 'approved': return <CheckCircle className="h-4 w-4 text-blue-500" />
      case 'paid': return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'canceled': return <XCircle className="h-4 w-4 text-red-500" />
      default: return <Clock className="h-4 w-4 text-gray-500" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'approved': return 'bg-blue-100 text-blue-800'
      case 'paid': return 'bg-green-100 text-green-800'
      case 'canceled': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getLevelBadgeColor = (level: number) => {
    switch (level) {
      case 1: return 'bg-green-100 text-green-800'
      case 2: return 'bg-blue-100 text-blue-800'
      case 3: return 'bg-purple-100 text-purple-800'
      case 4: return 'bg-orange-100 text-orange-800'
      case 5: return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-gray-900">Commission Earnings</h1>
            <div className="animate-pulse bg-gray-200 h-10 w-24 rounded"></div>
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
            <h1 className="text-3xl font-bold text-gray-900">Commission Earnings</h1>
            <p className="text-gray-600">Track your commission earnings and payment history</p>
          </div>
          <div className="flex items-center space-x-3">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as any)}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="year">This Year</option>
            </select>
            <Button onClick={fetchCommissionData} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Commission Totals */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <DollarSign className="h-4 w-4 mr-2 text-green-600" />
                Total Earned
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                ${(earnings?.totals.total || 0).toFixed(2)}
              </div>
              <p className="text-xs text-gray-600">All time earnings</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <CheckCircle className="h-4 w-4 mr-2 text-blue-600" />
                Paid Out
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                ${(earnings?.totals.paid || 0).toFixed(2)}
              </div>
              <p className="text-xs text-gray-600">Successfully paid</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <Clock className="h-4 w-4 mr-2 text-yellow-600" />
                Pending
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">
                ${(earnings?.totals.pending || 0).toFixed(2)}
              </div>
              <p className="text-xs text-gray-600">Awaiting approval</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <Award className="h-4 w-4 mr-2 text-purple-600" />
                This {period}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">
                ${(analytics?.totalCommissions || 0).toFixed(2)}
              </div>
              <p className="text-xs text-gray-600">
                {analytics?.totalCount || 0} commissions
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Commission Settings */}
        {settings && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center">
                  <Settings className="h-5 w-5 mr-2" />
                  Commission Settings
                </span>
                <Badge variant="outline">{settings.template.name} Template</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4">
                {Array.from({ length: settings.effectiveRates.maxLevels }, (_, i) => {
                  const level = i + 1
                  const rate = settings.effectiveRates[`level${level}` as keyof typeof settings.effectiveRates] as number
                  return (
                    <div key={level} className="text-center p-3 bg-gray-50 rounded-lg">
                      <div className="text-lg font-bold text-gray-900">{rate}%</div>
                      <div className="text-sm text-gray-600">Level {level}</div>
                    </div>
                  )
                })}
              </div>
              <p className="text-sm text-gray-600">{settings.template.description}</p>
            </CardContent>
          </Card>
        )}

        {/* Level Breakdown */}
        {earnings?.levelBreakdown && Object.keys(earnings.levelBreakdown).length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <BarChart3 className="h-5 w-5 mr-2" />
                Earnings by Level
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                {Object.entries(earnings.levelBreakdown).map(([level, data]) => (
                  <div key={level} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <Badge className={getLevelBadgeColor(parseInt(level.replace('level', '')))}>
                        {level.replace('level', 'Level ')}
                      </Badge>
                      <span className="text-sm text-gray-500">{data.count} commissions</span>
                    </div>
                    <div className="text-xl font-bold text-gray-900">
                      ${data.amount.toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Commission History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center">
                <Calendar className="h-5 w-5 mr-2" />
                Commission History ({earnings?.commissions.length || 0})
              </span>
              <div className="flex items-center space-x-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="paid">Paid</option>
                  <option value="canceled">Canceled</option>
                </select>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {earnings?.commissions && earnings.commissions.length > 0 ? (
              <div className="space-y-3">
                {earnings.commissions.map((commission) => (
                  <div key={commission.id} className="flex items-center justify-between p-4 border rounded-lg hover:shadow-sm transition-shadow">
                    <div className="flex items-center space-x-4">
                      {getStatusIcon(commission.status)}
                      <div>
                        <div className="flex items-center space-x-2">
                          <Badge className={getLevelBadgeColor(commission.level)}>
                            Level {commission.level}
                          </Badge>
                          <span className="text-sm text-gray-500">
                            {commission.rate}% commission
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          Base: ${commission.baseAmount.toFixed(2)} • 
                          Created: {new Date(commission.createdAt).toLocaleDateString()}
                        </p>
                        {commission.paidAt && (
                          <p className="text-xs text-green-600">
                            Paid: {new Date(commission.paidAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-semibold text-gray-900">
                        ${commission.commissionAmount.toFixed(2)}
                      </div>
                      <Badge className={getStatusColor(commission.status)}>
                        {commission.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <DollarSign className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No commissions yet</h3>
                <p className="text-gray-600 mb-4">
                  Start referring people to earn your first commission!
                </p>
                <Button onClick={() => window.location.href = '/mlm/referrals'}>
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Start Referring
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Analytics Charts */}
        {analytics && analytics.timeline && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <BarChart3 className="h-5 w-5 mr-2" />
                Commission Timeline ({period})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analytics.timeline.map((point: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{point.label}</p>
                      <p className="text-sm text-gray-500">{point.date}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-green-600">
                        ${point.totalAmount.toFixed(2)}
                      </p>
                      <p className="text-sm text-blue-600">
                        ${point.paidAmount.toFixed(2)} paid
                      </p>
                      <p className="text-xs text-gray-500">
                        {point.count} commissions
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Status Distribution */}
        {analytics && analytics.statusBreakdown && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Award className="h-5 w-5 mr-2" />
                Status Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {analytics.statusBreakdown.map((status: any) => (
                  <div key={status.status} className="text-center p-4 border rounded-lg">
                    <div className="text-2xl font-bold text-gray-900">
                      ${status.amount.toFixed(2)}
                    </div>
                    <div className="text-sm text-gray-600 mb-2">
                      {status.count} commissions
                    </div>
                    <Badge className={getStatusColor(status.status)}>
                      {status.status} ({status.percentage}%)
                    </Badge>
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
