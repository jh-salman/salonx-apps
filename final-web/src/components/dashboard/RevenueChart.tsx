'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'
import { TrendingUp, DollarSign } from 'lucide-react'

interface RevenueChartProps {
  data?: {
    daily: Array<{
      date: string
      revenue: number
      appointments: number
    }>
    monthly: Array<{
      month: string
      revenue: number
      appointments: number
    }>
  }
  loading?: boolean
  period?: 'daily' | 'monthly'
  onPeriodChange?: (period: 'daily' | 'monthly') => void
}

export default function RevenueChart({ 
  data, 
  loading = false, 
  period = 'daily',
  onPeriodChange 
}: RevenueChartProps) {
  const chartData = period === 'daily' ? data?.daily : data?.monthly

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="h-6 bg-gray-200 rounded w-32 animate-pulse"></div>
            <div className="h-8 bg-gray-200 rounded w-20 animate-pulse"></div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-80 bg-gray-100 rounded animate-pulse"></div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <DollarSign className="h-5 w-5 text-green-600" />
            <CardTitle>Revenue Analytics</CardTitle>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => onPeriodChange?.('daily')}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                period === 'daily'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Daily
            </button>
            <button
              onClick={() => onPeriodChange?.('monthly')}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                period === 'monthly'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Monthly
            </button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey={period === 'daily' ? 'date' : 'month'}
                tick={{ fontSize: 12 }}
              />
              <YAxis 
                tick={{ fontSize: 12 }}
                tickFormatter={(value) => `$${value}`}
              />
              <Tooltip 
                formatter={(value: number) => [`$${value.toLocaleString()}`, 'Revenue']}
                labelFormatter={(label) => `Date: ${label}`}
              />
              <Line 
                type="monotone" 
                dataKey="revenue" 
                stroke="#10b981" 
                strokeWidth={2}
                dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: '#10b981', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}

export function AppointmentVolumeChart({ 
  data, 
  loading = false, 
  period = 'daily',
  onPeriodChange 
}: RevenueChartProps) {
  const chartData = period === 'daily' ? data?.daily : data?.monthly

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="h-6 bg-gray-200 rounded w-32 animate-pulse"></div>
            <div className="h-8 bg-gray-200 rounded w-20 animate-pulse"></div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-80 bg-gray-100 rounded animate-pulse"></div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <TrendingUp className="h-5 w-5 text-blue-600" />
            <CardTitle>Appointment Volume</CardTitle>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => onPeriodChange?.('daily')}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                period === 'daily'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Daily
            </button>
            <button
              onClick={() => onPeriodChange?.('monthly')}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                period === 'monthly'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Monthly
            </button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey={period === 'daily' ? 'date' : 'month'}
                tick={{ fontSize: 12 }}
              />
              <YAxis 
                tick={{ fontSize: 12 }}
              />
              <Tooltip 
                formatter={(value: number) => [value, 'Appointments']}
                labelFormatter={(label) => `Date: ${label}`}
              />
              <Bar 
                dataKey="appointments" 
                fill="#3b82f6"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}