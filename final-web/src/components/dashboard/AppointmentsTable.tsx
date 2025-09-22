'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Calendar, 
  Clock, 
  User, 
  MoreHorizontal, 
  Play, 
  Pause, 
  Square, 
  Car,
  Users,
  Edit,
  Trash2
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface Appointment {
  id: string
  clientName: string
  staffName: string
  serviceName: string
  startAt: string
  endAt: string
  status: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'canceled' | 'no_show' | 'parked'
  depositPaidCents?: number
  totalCents?: number
  timerStatus?: 'not_started' | 'running' | 'paused' | 'completed' | 'stopped'
  timerStartTime?: string
  timerElapsedSeconds?: number
  isParked?: boolean
  parkedAt?: string
  parkedBy?: string
  parkedReason?: string
}

interface AppointmentsTableProps {
  appointments?: Appointment[]
  loading?: boolean
  onStartTimer?: (appointmentId: string) => void
  onPauseTimer?: (appointmentId: string) => void
  onStopTimer?: (appointmentId: string) => void
  onParkAppointment?: (appointmentId: string, reason?: string) => void
  onUnparkAppointment?: (appointmentId: string) => void
  onEditAppointment?: (appointmentId: string) => void
  onDeleteAppointment?: (appointmentId: string) => void
  onViewDetails?: (appointmentId: string) => void
}

const statusColors = {
  scheduled: 'bg-blue-100 text-blue-800',
  confirmed: 'bg-green-100 text-green-800',
  in_progress: 'bg-yellow-100 text-yellow-800',
  completed: 'bg-gray-100 text-gray-800',
  canceled: 'bg-red-100 text-red-800',
  no_show: 'bg-orange-100 text-orange-800',
  parked: 'bg-purple-100 text-purple-800'
}

const statusLabels = {
  scheduled: 'Scheduled',
  confirmed: 'Confirmed',
  in_progress: 'In Progress',
  completed: 'Completed',
  canceled: 'Canceled',
  no_show: 'No Show',
  parked: 'Parked'
}

export default function AppointmentsTable({ 
  appointments = [], 
  loading = false,
  onStartTimer,
  onPauseTimer,
  onStopTimer,
  onParkAppointment,
  onUnparkAppointment,
  onEditAppointment,
  onDeleteAppointment,
  onViewDetails
}: AppointmentsTableProps) {
  const [activeTimers, setActiveTimers] = useState<Record<string, number>>({})

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    })
  }

  const formatCurrency = (cents: number) => {
    return `$${(cents / 100).toFixed(2)}`
  }

  const getTimerDisplay = (appointment: Appointment) => {
    if (appointment.timerStatus === 'running' && appointment.timerStartTime) {
      const startTime = new Date(appointment.timerStartTime).getTime()
      const elapsed = Math.floor((Date.now() - startTime) / 1000) + (appointment.timerElapsedSeconds || 0)
      const hours = Math.floor(elapsed / 3600)
      const minutes = Math.floor((elapsed % 3600) / 60)
      const seconds = elapsed % 60
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
    }
    return null
  }

  const handleTimerAction = (appointment: Appointment, action: 'start' | 'pause' | 'stop') => {
    switch (action) {
      case 'start':
        onStartTimer?.(appointment.id)
        break
      case 'pause':
        onPauseTimer?.(appointment.id)
        break
      case 'stop':
        onStopTimer?.(appointment.id)
        break
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <div className="h-6 bg-gray-200 rounded w-40 animate-pulse"></div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex items-center space-x-4 p-4 border rounded-lg animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-20"></div>
                <div className="h-4 bg-gray-200 rounded w-32"></div>
                <div className="h-4 bg-gray-200 rounded w-24"></div>
                <div className="h-4 bg-gray-200 rounded w-16"></div>
                <div className="h-4 bg-gray-200 rounded w-20"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Calendar className="h-5 w-5 text-blue-600" />
            <CardTitle>Today's Appointments</CardTitle>
          </div>
          <Badge variant="outline" className="text-sm">
            {appointments.length} appointments
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {appointments.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No appointments scheduled for today</p>
            </div>
          ) : (
            appointments.map((appointment) => (
              <div key={appointment.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                <div className="flex items-center space-x-6 flex-1">
                  {/* Time */}
                  <div className="text-center min-w-[80px]">
                    <div className="text-sm font-medium text-gray-900">
                      {formatTime(appointment.startAt)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {formatDate(appointment.startAt)}
                    </div>
                  </div>

                  {/* Client & Service */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <User className="h-4 w-4 text-gray-400" />
                      <span className="font-medium text-gray-900 truncate">
                        {appointment.clientName}
                      </span>
                    </div>
                    <div className="text-sm text-gray-500 truncate">
                      {appointment.serviceName} • {appointment.staffName}
                    </div>
                  </div>

                  {/* Status */}
                  <div className="min-w-[100px]">
                    <Badge className={statusColors[appointment.status]}>
                      {statusLabels[appointment.status]}
                    </Badge>
                  </div>

                  {/* Timer */}
                  {appointment.status === 'in_progress' && (
                    <div className="flex items-center space-x-2 min-w-[120px]">
                      <Clock className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm font-mono text-yellow-600">
                        {getTimerDisplay(appointment)}
                      </span>
                    </div>
                  )}

                  {/* Amount */}
                  {appointment.totalCents && (
                    <div className="text-sm font-medium text-gray-900 min-w-[80px]">
                      {formatCurrency(appointment.totalCents)}
                    </div>
                  )}

                  {/* Parked indicator */}
                  {appointment.isParked && (
                    <div className="flex items-center space-x-1 text-purple-600">
                      <Car className="h-4 w-4" />
                      <span className="text-xs">Parked</span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2">
                  {/* Timer Controls */}
                  {appointment.status === 'in_progress' && (
                    <div className="flex items-center space-x-1">
                      {appointment.timerStatus === 'running' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleTimerAction(appointment, 'pause')}
                        >
                          <Pause className="h-3 w-3" />
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleTimerAction(appointment, 'start')}
                        >
                          <Play className="h-3 w-3" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleTimerAction(appointment, 'stop')}
                      >
                        <Square className="h-3 w-3" />
                      </Button>
                    </div>
                  )}

                  {/* More Actions */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="sm" variant="ghost">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onViewDetails?.(appointment.id)}>
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onEditAppointment?.(appointment.id)}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      {appointment.isParked ? (
                        <DropdownMenuItem onClick={() => onUnparkAppointment?.(appointment.id)}>
                          <Car className="h-4 w-4 mr-2" />
                          Unpark
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem onClick={() => onParkAppointment?.(appointment.id)}>
                          <Car className="h-4 w-4 mr-2" />
                          Park
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem 
                        onClick={() => onDeleteAppointment?.(appointment.id)}
                        className="text-red-600"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}



