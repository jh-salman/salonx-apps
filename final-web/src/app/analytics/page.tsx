'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { analyticsAPI } from '@/lib/api'
import Layout from '@/components/layout/Layout'
import StatsCards from '@/components/dashboard/StatsCards'
import RevenueChart from '@/components/dashboard/RevenueChart'
import TopServices from '@/components/dashboard/TopServices'
import StaffPerformance from '@/components/dashboard/StaffPerformance'
import { toast } from 'react-hot-toast'
import { Loader2, Calendar, TrendingUp } from 'lucide-react'

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  })

  // Fetch analytics data
  const { data: analyticsData, isLoading, error } = useQuery({
    queryKey: ['analytics', dateRange],
    queryFn: () => analyticsAPI.getDashboardAnalytics('default-tenant', '30d'),
    select: (response) => response.data,
  })

  // Use real API data only
  const revenueData = analyticsData?.revenueData || []

  if (error) {
    toast.error('Failed to load analytics data')
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
            <p className="text-gray-600">Detailed insights into your salon performance</p>
          </div>
          <div className="flex items-center space-x-3 bg-gray-50 px-4 py-2 rounded-lg">
            <Calendar className="h-5 w-5 text-gray-400" />
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <span className="text-gray-500 font-medium">to</span>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          </div>
        ) : (
          <>
            {/* Stats Cards */}
            {analyticsData && (
              <StatsCards analytics={analyticsData} />
            )}

            {/* Charts and Tables */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Revenue Chart */}
              <div className="lg:col-span-2">
                <RevenueChart data={revenueData} />
              </div>

              {/* Top Services */}
              {analyticsData?.topServices && (
                <TopServices services={analyticsData.topServices} />
              )}

              {/* Staff Performance */}
              {analyticsData?.staffPerformance && (
                <StaffPerformance staff={analyticsData.staffPerformance} />
              )}
            </div>

            {/* Additional Analytics */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Revenue Trend */}
              <div className="bg-white shadow rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-gray-900">Revenue Trend</h3>
                  <TrendingUp className="h-5 w-5 text-green-500" />
                </div>
                <div className="text-3xl font-bold text-gray-900">
                  +12.5%
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  Compared to last month
                </p>
              </div>

              {/* Appointment Completion Rate */}
              <div className="bg-white shadow rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-gray-900">Completion Rate</h3>
                  <Calendar className="h-5 w-5 text-blue-500" />
                </div>
                <div className="text-3xl font-bold text-gray-900">
                  {analyticsData && analyticsData.totalAppointments > 0 ? ((analyticsData.completedAppointments / analyticsData.totalAppointments) * 100).toFixed(1) : '0'}%
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  Appointments completed
                </p>
              </div>

              {/* Average Service Value */}
              <div className="bg-white shadow rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-gray-900">Avg. Service Value</h3>
                  <TrendingUp className="h-5 w-5 text-purple-500" />
                </div>
                <div className="text-3xl font-bold text-gray-900">
                  ${analyticsData?.averageAppointmentValue?.toFixed(2) || '0.00'}
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  Per appointment
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  )
}
