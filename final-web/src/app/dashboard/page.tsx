'use client'

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { dashboardAPI } from '@/lib/api'
import Layout from '@/components/layout/Layout'
import OverviewCards from '@/components/dashboard/OverviewCards'
import RevenueChart, { AppointmentVolumeChart } from '@/components/dashboard/RevenueChart'
import StaffPerformanceChart, { StaffRatingChart, HoursWorkedChart } from '@/components/dashboard/StaffPerformanceChart'
import AppointmentsTable from '@/components/dashboard/AppointmentsTable'
import QuickActions from '@/components/dashboard/QuickActions'
import ActiveTimers from '@/components/dashboard/ActiveTimers'
import ReferralPerformanceWidget from '@/components/mlm/ReferralPerformanceWidget'
import { toast } from 'react-hot-toast'
import { Loader2 } from 'lucide-react'

export default function DashboardPage() {
  const [chartPeriod, setChartPeriod] = useState<'daily' | 'monthly'>('daily')

  // Fetch dashboard data
  const { data: dashboardData, isLoading: dashboardLoading, error: dashboardError } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardAPI.getDashboardData(),
    select: (response) => response.data,
  })

  // Fetch appointments for today
  const { data: appointmentsData, isLoading: appointmentsLoading } = useQuery({
    queryKey: ['appointments', 'today'],
    queryFn: () => dashboardAPI.getAppointments({
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    }),
    select: (response) => response.data,
  })

  // Fetch analytics data
  const { data: analyticsData, isLoading: analyticsLoading } = useQuery({
    queryKey: ['analytics', chartPeriod],
    queryFn: () => chartPeriod === 'daily' 
      ? dashboardAPI.getBasicAnalytics() 
      : dashboardAPI.getAdvancedAnalytics(),
    select: (response) => response.data,
  })

  // Use real API data only - no mock data
  const defaultOverviewData = {
    todayAppointments: 0,
    totalRevenue: 0,
    activeStaff: 0,
    pendingHolds: 0,
    waitlistCount: 0,
    completedAppointments: 0,
    revenueChange: 0,
    appointmentChange: 0
  }

  const defaultRevenueData: any[] = []
  const defaultStaffData = {
    staffPerformance: [],
    serviceDistribution: []
  }
  const defaultActiveTimers: any[] = []

  useEffect(() => {
    if (dashboardError) {
      toast.error('Failed to load dashboard data')
    }
  }, [dashboardError])

  const isLoading = dashboardLoading || appointmentsLoading || analyticsLoading

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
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
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600 mt-1">Welcome back! Here's what's happening at your salon today.</p>
          </div>
          <div className="text-sm text-gray-500">
            {new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </div>
        </div>

        {/* Overview Cards */}
        <OverviewCards data={dashboardData?.overview || defaultOverviewData} loading={isLoading} />

        {/* Quick Actions */}
        <QuickActions
          onCreateAppointment={() => toast.success('Create appointment clicked')}
          onAddClient={() => toast.success('Add client clicked')}
          onAddStaff={() => toast.success('Add staff clicked')}
          onProcessPayment={() => toast.success('Process payment clicked')}
          onParkAppointment={() => toast.success('Park appointment clicked')}
          onViewWaitlist={() => toast.success('View waitlist clicked')}
          onViewHolds={() => toast.success('View holds clicked')}
          onManageServices={() => toast.success('Manage services clicked')}
          onReminderSettings={() => toast.success('Reminder settings clicked')}
          onViewAnalytics={() => toast.success('View analytics clicked')}
        />

        {/* Active Timers and MLM Performance */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <ActiveTimers
              timers={dashboardData?.activeTimers || defaultActiveTimers}
              loading={isLoading}
              onStartTimer={(id) => toast.success(`Started timer for appointment ${id}`)}
              onPauseTimer={(id) => toast.success(`Paused timer for appointment ${id}`)}
              onStopTimer={(id) => toast.success(`Stopped timer for appointment ${id}`)}
            />
          </div>
          <div className="lg:col-span-1">
            <ReferralPerformanceWidget />
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <RevenueChart
            data={analyticsData?.revenue || defaultRevenueData}
            period={chartPeriod}
            onPeriodChange={setChartPeriod}
            loading={isLoading}
          />
          <AppointmentVolumeChart
            data={analyticsData?.revenue || defaultRevenueData}
            period={chartPeriod}
            onPeriodChange={setChartPeriod}
            loading={isLoading}
          />
        </div>

        {/* Staff Performance Charts */}
        <StaffPerformanceChart data={analyticsData?.staff || defaultStaffData} loading={isLoading} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <StaffRatingChart data={analyticsData?.staff || defaultStaffData} loading={isLoading} />
          <HoursWorkedChart data={analyticsData?.staff || defaultStaffData} loading={isLoading} />
        </div>

        {/* Today's Appointments */}
        <AppointmentsTable
          appointments={appointmentsData || []}
          loading={appointmentsLoading}
          onStartTimer={(id) => toast.success(`Started timer for appointment ${id}`)}
          onPauseTimer={(id) => toast.success(`Paused timer for appointment ${id}`)}
          onStopTimer={(id) => toast.success(`Stopped timer for appointment ${id}`)}
          onParkAppointment={(id) => toast.success(`Parked appointment ${id}`)}
          onUnparkAppointment={(id) => toast.success(`Unparked appointment ${id}`)}
          onEditAppointment={(id) => toast.success(`Edit appointment ${id}`)}
          onDeleteAppointment={(id) => toast.success(`Delete appointment ${id}`)}
          onViewDetails={(id) => toast.success(`View details for appointment ${id}`)}
        />
      </div>
    </Layout>
  )
}
