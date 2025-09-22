'use client'

import { 
  DollarSign, 
  Calendar, 
  Users, 
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle
} from 'lucide-react'

interface StatsCardsProps {
  analytics: {
    totalRevenue: number
    totalAppointments: number
    completedAppointments: number
    cancelledAppointments: number
    averageAppointmentValue: number
  }
}

export default function StatsCards({ analytics }: StatsCardsProps) {
  const stats = [
    {
      name: 'Total Revenue',
      value: `$${analytics.totalRevenue.toLocaleString()}`,
      icon: DollarSign,
      change: '+12%',
      changeType: 'positive' as const,
    },
    {
      name: 'Total Appointments',
      value: analytics.totalAppointments.toString(),
      icon: Calendar,
      change: '+8%',
      changeType: 'positive' as const,
    },
    {
      name: 'Completed',
      value: analytics.completedAppointments.toString(),
      icon: CheckCircle,
      change: '+5%',
      changeType: 'positive' as const,
    },
    {
      name: 'Cancelled',
      value: analytics.cancelledAppointments.toString(),
      icon: XCircle,
      change: '-2%',
      changeType: 'negative' as const,
    },
    {
      name: 'Avg. Value',
      value: `$${analytics.averageAppointmentValue.toFixed(2)}`,
      icon: TrendingUp,
      change: '+3%',
      changeType: 'positive' as const,
    },
    {
      name: 'Completion Rate',
      value: `${((analytics.completedAppointments / analytics.totalAppointments) * 100).toFixed(1)}%`,
      icon: Clock,
      change: '+1%',
      changeType: 'positive' as const,
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {stats.map((stat) => (
        <div
          key={stat.name}
          className="bg-white overflow-hidden shadow rounded-lg"
        >
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <stat.icon className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    {stat.name}
                  </dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-gray-900">
                      {stat.value}
                    </div>
                    <div className={`ml-2 flex items-baseline text-sm font-semibold ${
                      stat.changeType === 'positive' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {stat.change}
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

