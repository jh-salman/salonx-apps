'use client'

import { format } from 'date-fns'
import { Calendar, Clock, User, Scissors } from 'lucide-react'

interface RecentAppointmentsProps {
  appointments: Array<{
    id: string
    client: {
      firstName: string
      lastName: string
    }
    staff: {
      firstName: string
      lastName: string
    }
    service: {
      name: string
    }
    startAt: string
    status: string
  }>
}

export default function RecentAppointments({ appointments }: RecentAppointmentsProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'scheduled':
        return 'bg-blue-100 text-blue-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      case 'in-progress':
        return 'bg-yellow-100 text-yellow-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium text-gray-900">Recent Appointments</h3>
        <Calendar className="h-5 w-5 text-gray-400" />
      </div>
      
      <div className="space-y-4">
        {appointments.map((appointment) => (
          <div key={appointment.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <User className="h-5 w-5 text-blue-600" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {appointment.client.firstName} {appointment.client.lastName}
                </p>
                <div className="flex items-center space-x-4 text-sm text-gray-500">
                  <div className="flex items-center space-x-1">
                    <Scissors className="h-4 w-4" />
                    <span>{appointment.service.name}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <User className="h-4 w-4" />
                    <span>{appointment.staff.firstName} {appointment.staff.lastName}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center space-x-1 text-sm text-gray-500 mb-1">
                <Clock className="h-4 w-4" />
                <span>{format(new Date(appointment.startAt), 'MMM dd, h:mm a')}</span>
              </div>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                {appointment.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

