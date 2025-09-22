'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Calendar, 
  Users, 
  DollarSign, 
  Clock, 
  UserCheck, 
  AlertCircle,
  TrendingUp,
  TrendingDown
} from 'lucide-react'

interface OverviewCardsProps {
  data?: {
    todayAppointments: number
    totalRevenue: number
    activeStaff: number
    pendingHolds: number
    waitlistCount: number
    completedAppointments: number
    revenueChange: number
    appointmentChange: number
  }
  loading?: boolean
}

export default function OverviewCards({ data, loading = false }: OverviewCardsProps) {
  const cards = [
    {
      title: "Today's Appointments",
      value: data?.todayAppointments || 0,
      icon: Calendar,
      change: data?.appointmentChange || 0,
      changeLabel: "vs yesterday",
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      iconColor: "text-blue-600"
    },
    {
      title: "Total Revenue",
      value: `$${(data?.totalRevenue || 0).toLocaleString()}`,
      icon: DollarSign,
      change: data?.revenueChange || 0,
      changeLabel: "vs last month",
      color: "text-green-600",
      bgColor: "bg-green-50",
      iconColor: "text-green-600"
    },
    {
      title: "Active Staff",
      value: data?.activeStaff || 0,
      icon: UserCheck,
      change: 0,
      changeLabel: "currently working",
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      iconColor: "text-purple-600"
    },
    {
      title: "Completed Today",
      value: data?.completedAppointments || 0,
      icon: Clock,
      change: 0,
      changeLabel: "appointments",
      color: "text-orange-600",
      bgColor: "bg-orange-50",
      iconColor: "text-orange-600"
    },
    {
      title: "Pending Holds",
      value: data?.pendingHolds || 0,
      icon: AlertCircle,
      change: 0,
      changeLabel: "awaiting confirmation",
      color: "text-yellow-600",
      bgColor: "bg-yellow-50",
      iconColor: "text-yellow-600"
    },
    {
      title: "Waitlist",
      value: data?.waitlistCount || 0,
      icon: Users,
      change: 0,
      changeLabel: "clients waiting",
      color: "text-indigo-600",
      bgColor: "bg-indigo-50",
      iconColor: "text-indigo-600"
    }
  ]

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <Card key={index} className="animate-pulse">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 bg-gray-200 rounded w-24"></div>
              <div className="h-8 w-8 bg-gray-200 rounded"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-20"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {cards.map((card, index) => {
        const Icon = card.icon
        const isPositive = card.change > 0
        const isNegative = card.change < 0
        
        return (
          <Card key={index} className="hover:shadow-lg transition-shadow duration-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                {card.title}
              </CardTitle>
              <div className={`p-2 rounded-lg ${card.bgColor}`}>
                <Icon className={`h-4 w-4 ${card.iconColor}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {card.value}
              </div>
              <div className="flex items-center text-xs text-gray-500 mt-1">
                {card.change !== 0 && (
                  <>
                    {isPositive ? (
                      <TrendingUp className="h-3 w-3 text-green-500 mr-1" />
                    ) : isNegative ? (
                      <TrendingDown className="h-3 w-3 text-red-500 mr-1" />
                    ) : null}
                    <span className={isPositive ? 'text-green-600' : isNegative ? 'text-red-600' : 'text-gray-500'}>
                      {Math.abs(card.change)}%
                    </span>
                    <span className="ml-1">{card.changeLabel}</span>
                  </>
                )}
                {card.change === 0 && (
                  <span>{card.changeLabel}</span>
                )}
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}



