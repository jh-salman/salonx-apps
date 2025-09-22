'use client'

import { TrendingUp } from 'lucide-react'

interface TopServicesProps {
  services: Array<{
    serviceId: string
    name: string
    count: number
    revenue: number
  }>
}

export default function TopServices({ services }: TopServicesProps) {
  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium text-gray-900">Top Services</h3>
        <TrendingUp className="h-5 w-5 text-gray-400" />
      </div>
      
      <div className="space-y-4">
        {services.map((service, index) => (
          <div key={service.serviceId} className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-sm font-medium text-blue-600">
                    {index + 1}
                  </span>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">{service.name}</p>
                <p className="text-sm text-gray-500">{service.count} appointments</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900">
                ${service.revenue.toLocaleString()}
              </p>
              <p className="text-sm text-gray-500">
                ${(service.revenue / service.count).toFixed(2)} avg
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

