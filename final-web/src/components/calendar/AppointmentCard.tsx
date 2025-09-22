'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { formatTime, formatDuration, formatCurrency } from '@/lib/utils'
import { useSocket } from '@/components/socket-provider'
import { 
  Clock, 
  Play, 
  Pause, 
  Square, 
  Car, 
  CarIcon,
  User,
  Scissors
} from 'lucide-react'

interface AppointmentCardProps {
  appointment: {
    id: string
    startAt: string
    endAt: string
    status: string
    isParked: boolean
    parkedBy?: string
    parkedAt?: string
    parkReason?: string
    timerStatus: string
    timerStartedAt?: string
    timerPausedAt?: string
    actualDurationMin?: number
    client: {
      name: string
      phone?: string
    }
    service: {
      name: string
      durationMin: number
      priceCents: number
    }
    staff: {
      name: string
    }
  }
  onPark?: (appointmentId: string) => void
  onUnpark?: (appointmentId: string) => void
  onStartTimer?: (appointmentId: string) => void
  onStopTimer?: (appointmentId: string) => void
  onPauseTimer?: (appointmentId: string) => void
  onResumeTimer?: (appointmentId: string) => void
}

export function AppointmentCard({ 
  appointment, 
  onPark, 
  onUnpark, 
  onStartTimer, 
  onStopTimer, 
  onPauseTimer, 
  onResumeTimer 
}: AppointmentCardProps) {
  const { socket } = useSocket()
  const [isLoading, setIsLoading] = useState(false)

  const handlePark = async () => {
    if (!onPark) return
    setIsLoading(true)
    try {
      await onPark(appointment.id)
    } finally {
      setIsLoading(false)
    }
  }

  const handleUnpark = async () => {
    if (!onUnpark) return
    setIsLoading(true)
    try {
      await onUnpark(appointment.id)
    } finally {
      setIsLoading(false)
    }
  }

  const handleTimerAction = async (action: 'start' | 'stop' | 'pause' | 'resume') => {
    setIsLoading(true)
    try {
      switch (action) {
        case 'start':
          if (onStartTimer) await onStartTimer(appointment.id)
          break
        case 'stop':
          if (onStopTimer) await onStopTimer(appointment.id)
          break
        case 'pause':
          if (onPauseTimer) await onPauseTimer(appointment.id)
          break
        case 'resume':
          if (onResumeTimer) await onResumeTimer(appointment.id)
          break
      }
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusColor = () => {
    switch (appointment.status) {
      case 'scheduled': return 'bg-blue-100 text-blue-800'
      case 'confirmed': return 'bg-green-100 text-green-800'
      case 'in_progress': return 'bg-yellow-100 text-yellow-800'
      case 'completed': return 'bg-gray-100 text-gray-800'
      case 'canceled': return 'bg-red-100 text-red-800'
      case 'parked': return 'bg-parking text-white'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getTimerStatusColor = () => {
    switch (appointment.timerStatus) {
      case 'running': return 'bg-timer-running text-white'
      case 'paused': return 'bg-timer-paused text-white'
      case 'completed': return 'bg-timer-stopped text-white'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className={`appointment-card ${appointment.isParked ? 'parked-appointment' : ''} p-4 rounded-lg border`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <Scissors className="h-4 w-4 text-salon-600" />
          <span className="font-medium text-sm">{appointment.service.name}</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor()}`}>
            {appointment.status.replace('_', ' ')}
          </span>
          {appointment.isParked && (
            <span className="px-2 py-1 rounded-full text-xs font-medium bg-parking text-white animate-pulse-parking">
              🅿️ Parked
            </span>
          )}
        </div>
      </div>

      {/* Client Info */}
      <div className="flex items-center space-x-2 mb-3">
        <User className="h-4 w-4 text-gray-500" />
        <span className="text-sm font-medium">{appointment.client.name}</span>
        {appointment.client.phone && (
          <span className="text-xs text-gray-500">({appointment.client.phone})</span>
        )}
      </div>

      {/* Time & Duration */}
      <div className="flex items-center space-x-4 mb-3 text-sm text-gray-600">
        <div className="flex items-center space-x-1">
          <Clock className="h-4 w-4" />
          <span>{formatTime(appointment.startAt)} - {formatTime(appointment.endAt)}</span>
        </div>
        <div className="flex items-center space-x-1">
          <span>Duration: {formatDuration(appointment.service.durationMin)}</span>
        </div>
      </div>

      {/* Timer Section */}
      {appointment.timerStatus !== 'not_started' && (
        <div className="mb-3 p-2 rounded bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className={`px-2 py-1 rounded text-xs font-medium ${getTimerStatusColor()}`}>
                Timer: {appointment.timerStatus}
              </span>
              {appointment.actualDurationMin && (
                <span className="text-xs text-gray-600">
                  Actual: {formatDuration(appointment.actualDurationMin)}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Parking Info */}
      {appointment.isParked && (
        <div className="mb-3 p-2 rounded bg-parking/10 border border-parking/20">
          <div className="flex items-center space-x-2">
            <Car className="h-4 w-4 text-parking" />
            <span className="text-sm text-parking-dark">
              Parked by: {appointment.parkedBy}
            </span>
          </div>
          {appointment.parkReason && (
            <p className="text-xs text-parking-dark mt-1">
              Reason: {appointment.parkReason}
            </p>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center space-x-2">
        {/* Timer Controls */}
        {appointment.status === 'in_progress' && (
          <>
            {appointment.timerStatus === 'not_started' && (
              <Button
                size="sm"
                variant="timer"
                onClick={() => handleTimerAction('start')}
                disabled={isLoading}
              >
                <Play className="h-3 w-3 mr-1" />
                Start
              </Button>
            )}
            {appointment.timerStatus === 'running' && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleTimerAction('pause')}
                  disabled={isLoading}
                >
                  <Pause className="h-3 w-3 mr-1" />
                  Pause
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleTimerAction('stop')}
                  disabled={isLoading}
                >
                  <Square className="h-3 w-3 mr-1" />
                  Stop
                </Button>
              </>
            )}
            {appointment.timerStatus === 'paused' && (
              <>
                <Button
                  size="sm"
                  variant="timer"
                  onClick={() => handleTimerAction('resume')}
                  disabled={isLoading}
                >
                  <Play className="h-3 w-3 mr-1" />
                  Resume
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleTimerAction('stop')}
                  disabled={isLoading}
                >
                  <Square className="h-3 w-3 mr-1" />
                  Stop
                </Button>
              </>
            )}
          </>
        )}

        {/* Parking Controls */}
        {appointment.status !== 'canceled' && appointment.status !== 'completed' && (
          <>
            {!appointment.isParked ? (
              <Button
                size="sm"
                variant="parking"
                onClick={handlePark}
                disabled={isLoading}
              >
                <CarIcon className="h-3 w-3 mr-1" />
                Park
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={handleUnpark}
                disabled={isLoading}
              >
                <CarIcon className="h-3 w-3 mr-1" />
                Unpark
              </Button>
            )}
          </>
        )}
      </div>

      {/* Price */}
      <div className="mt-3 pt-3 border-t border-gray-200">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">Price:</span>
          <span className="font-medium text-salon-600">
            {formatCurrency(appointment.service.priceCents)}
          </span>
        </div>
      </div>
    </div>
  )
}
