'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Clock, 
  Play, 
  Pause, 
  Square, 
  User, 
  Calendar,
  AlertCircle
} from 'lucide-react'

interface ActiveTimer {
  appointmentId: string
  clientName: string
  staffName: string
  serviceName: string
  startTime: string
  elapsedSeconds: number
  status: 'running' | 'paused' | 'stopped'
  estimatedDuration: number // in minutes
}

interface ActiveTimersProps {
  timers?: ActiveTimer[]
  loading?: boolean
  onStartTimer?: (appointmentId: string) => void
  onPauseTimer?: (appointmentId: string) => void
  onStopTimer?: (appointmentId: string) => void
}

export default function ActiveTimers({
  timers = [],
  loading = false,
  onStartTimer,
  onPauseTimer,
  onStopTimer
}: ActiveTimersProps) {
  const [currentTime, setCurrentTime] = useState(Date.now())

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now())
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const getElapsedTime = (timer: ActiveTimer) => {
    if (timer.status === 'running') {
      const startTime = new Date(timer.startTime).getTime()
      const elapsed = Math.floor((currentTime - startTime) / 1000) + timer.elapsedSeconds
      return elapsed
    }
    return timer.elapsedSeconds
  }

  const getProgressPercentage = (timer: ActiveTimer) => {
    const elapsed = getElapsedTime(timer)
    const estimatedSeconds = timer.estimatedDuration * 60
    return Math.min((elapsed / estimatedSeconds) * 100, 100)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running':
        return 'bg-green-100 text-green-800'
      case 'paused':
        return 'bg-yellow-100 text-yellow-800'
      case 'stopped':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'running':
        return 'Running'
      case 'paused':
        return 'Paused'
      case 'stopped':
        return 'Stopped'
      default:
        return 'Unknown'
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <div className="h-6 bg-gray-200 rounded w-32 animate-pulse"></div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="p-4 border rounded-lg animate-pulse">
                <div className="flex items-center justify-between mb-2">
                  <div className="h-4 bg-gray-200 rounded w-24"></div>
                  <div className="h-4 bg-gray-200 rounded w-16"></div>
                </div>
                <div className="h-2 bg-gray-200 rounded w-full mb-2"></div>
                <div className="flex space-x-2">
                  <div className="h-8 bg-gray-200 rounded w-16"></div>
                  <div className="h-8 bg-gray-200 rounded w-16"></div>
                  <div className="h-8 bg-gray-200 rounded w-16"></div>
                </div>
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
            <Clock className="h-5 w-5 text-blue-600" />
            <CardTitle>Active Timers</CardTitle>
          </div>
          <Badge variant="outline" className="text-sm">
            {timers.length} active
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {timers.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Clock className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No active timers</p>
              <p className="text-sm">Start a timer when an appointment begins</p>
            </div>
          ) : (
            timers.map((timer) => {
              const elapsed = getElapsedTime(timer)
              const progress = getProgressPercentage(timer)
              const isOverdue = progress > 100

              return (
                <div key={timer.appointmentId} className="p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <User className="h-4 w-4 text-gray-400" />
                      <span className="font-medium text-gray-900">{timer.clientName}</span>
                    </div>
                    <Badge className={getStatusColor(timer.status)}>
                      {getStatusLabel(timer.status)}
                    </Badge>
                  </div>

                  <div className="text-sm text-gray-600 mb-2">
                    {timer.serviceName} • {timer.staffName}
                  </div>

                  {/* Progress Bar */}
                  <div className="mb-3">
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>Progress</span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all duration-300 ${
                          isOverdue ? 'bg-red-500' : 'bg-blue-500'
                        }`}
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      ></div>
                    </div>
                    {isOverdue && (
                      <div className="flex items-center space-x-1 text-red-600 text-xs mt-1">
                        <AlertCircle className="h-3 w-3" />
                        <span>Overdue by {Math.round((progress - 100) / 100 * timer.estimatedDuration)} minutes</span>
                      </div>
                    )}
                  </div>

                  {/* Timer Display */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Clock className="h-4 w-4 text-gray-400" />
                      <span className="text-lg font-mono font-medium text-gray-900">
                        {formatTime(elapsed)}
                      </span>
                    </div>

                    {/* Timer Controls */}
                    <div className="flex items-center space-x-2">
                      {timer.status === 'running' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onPauseTimer?.(timer.appointmentId)}
                        >
                          <Pause className="h-3 w-3" />
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onStartTimer?.(timer.appointmentId)}
                        >
                          <Play className="h-3 w-3" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onStopTimer?.(timer.appointmentId)}
                      >
                        <Square className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </CardContent>
    </Card>
  )
}



