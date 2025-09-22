'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  Plus, 
  Calendar, 
  Users, 
  UserPlus, 
  CreditCard, 
  Car,
  Clock,
  Settings,
  Bell,
  BarChart3
} from 'lucide-react'

interface QuickActionsProps {
  onCreateAppointment?: () => void
  onAddClient?: () => void
  onAddStaff?: () => void
  onProcessPayment?: () => void
  onParkAppointment?: () => void
  onViewWaitlist?: () => void
  onViewHolds?: () => void
  onManageServices?: () => void
  onReminderSettings?: () => void
  onViewAnalytics?: () => void
}

export default function QuickActions({
  onCreateAppointment,
  onAddClient,
  onAddStaff,
  onProcessPayment,
  onParkAppointment,
  onViewWaitlist,
  onViewHolds,
  onManageServices,
  onReminderSettings,
  onViewAnalytics
}: QuickActionsProps) {
  const actions = [
    {
      title: 'New Appointment',
      description: 'Schedule a new appointment',
      icon: Plus,
      color: 'bg-blue-500 hover:bg-blue-600',
      onClick: onCreateAppointment
    },
    {
      title: 'Add Client',
      description: 'Register a new client',
      icon: UserPlus,
      color: 'bg-green-500 hover:bg-green-600',
      onClick: onAddClient
    },
    {
      title: 'Add Staff',
      description: 'Add new staff member',
      icon: Users,
      color: 'bg-purple-500 hover:bg-purple-600',
      onClick: onAddStaff
    },
    {
      title: 'Process Payment',
      description: 'Record a payment',
      icon: CreditCard,
      color: 'bg-yellow-500 hover:bg-yellow-600',
      onClick: onProcessPayment
    },
    {
      title: 'Park Appointment',
      description: 'Park an appointment',
      icon: Car,
      color: 'bg-orange-500 hover:bg-orange-600',
      onClick: onParkAppointment
    },
    {
      title: 'View Waitlist',
      description: 'Check waitlist',
      icon: Clock,
      color: 'bg-indigo-500 hover:bg-indigo-600',
      onClick: onViewWaitlist
    },
    {
      title: 'View Holds',
      description: 'Manage holds',
      icon: Car,
      color: 'bg-pink-500 hover:bg-pink-600',
      onClick: onViewHolds
    },
    {
      title: 'Manage Services',
      description: 'Edit services',
      icon: Settings,
      color: 'bg-gray-500 hover:bg-gray-600',
      onClick: onManageServices
    },
    {
      title: 'Reminder Settings',
      description: 'Configure reminders',
      icon: Bell,
      color: 'bg-teal-500 hover:bg-teal-600',
      onClick: onReminderSettings
    },
    {
      title: 'View Analytics',
      description: 'Check analytics',
      icon: BarChart3,
      color: 'bg-red-500 hover:bg-red-600',
      onClick: onViewAnalytics
    }
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Calendar className="h-5 w-5 text-blue-600" />
          <span>Quick Actions</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {actions.map((action, index) => {
            const Icon = action.icon
            return (
              <Button
                key={index}
                variant="outline"
                className="h-auto p-4 flex flex-col items-center space-y-2 hover:shadow-md transition-all duration-200"
                onClick={action.onClick}
              >
                <div className={`p-3 rounded-full ${action.color} text-white`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="text-center">
                  <div className="text-sm font-medium text-gray-900">
                    {action.title}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {action.description}
                  </div>
                </div>
              </Button>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}



