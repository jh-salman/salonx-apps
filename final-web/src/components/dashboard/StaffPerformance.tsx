'use client'

import { Users } from 'lucide-react'

interface StaffPerformanceProps {
  staff: Array<{
    staffId: string
    name: string
    appointments: number
    revenue: number
  }>
}

export default function StaffPerformance({ staff }: StaffPerformanceProps) {
  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium text-gray-900">Staff Performance</h3>
        <Users className="h-5 w-5 text-gray-400" />
      </div>
      
      <div className="space-y-4">
        {staff.map((member, index) => (
          <div key={member.staffId} className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <span className="text-sm font-medium text-green-600">
                    {member.name.split(' ').map(n => n[0]).join('')}
                  </span>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">{member.name}</p>
                <p className="text-sm text-gray-500">{member.appointments} appointments</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900">
                ${member.revenue.toLocaleString()}
              </p>
              <p className="text-sm text-gray-500">
                ${(member.revenue / member.appointments).toFixed(2)} avg
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}



