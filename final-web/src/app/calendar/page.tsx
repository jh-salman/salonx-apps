'use client'

import React, { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, Plus, MoreHorizontal, Clock, User, Calendar } from 'lucide-react'
import Layout from '@/components/layout/Layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { dashboardAPI } from '@/lib/api'
import { toast } from 'react-hot-toast'

interface CalendarEvent {
  id: string
  title: string
  start: Date
  end: Date
  type: 'appointment' | 'break' | 'block'
  color: string
  clientName?: string
  staffName?: string
  serviceName?: string
  status?: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'canceled'
}

interface Staff {
  id: string
  name: string
  email: string
  phone?: string
  services: string[]
  isActive: boolean
}

interface Service {
  id: string
  name: string
  duration: number
  price: number
  category: string
  description?: string
}

interface Client {
  id: string
  firstName: string
  lastName: string
  email: string
  phone?: string
}

const CalendarPage = () => {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [view, setView] = useState<'month' | 'week' | 'day'>('week')
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [showAppointmentModal, setShowAppointmentModal] = useState(false)
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<{ date: Date; time: string } | null>(null)
  const [staff, setStaff] = useState<Staff[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(false)

  // Appointment form state
  const [appointmentForm, setAppointmentForm] = useState({
    staffId: '',
    serviceId: '',
    clientId: '',
    startTime: '',
    endTime: '',
    notes: '',
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    serviceName: '',
    serviceDuration: 60,
    servicePrice: 0
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      // Load staff, services, clients, and appointments
      const [staffRes, servicesRes, clientsRes, appointmentsRes] = await Promise.all([
        dashboardAPI.getStaff(),
        dashboardAPI.getServices(),
        dashboardAPI.getClients(),
        dashboardAPI.getAppointments({
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        })
      ])

      setStaff(staffRes.data || [])
      setServices(servicesRes.data || [])
      setClients(clientsRes.data || [])
      
      // Convert appointments to calendar events
      const calendarEvents = (appointmentsRes.data || []).map((apt: any) => ({
        id: apt.id,
        title: `${apt.serviceName} - ${apt.clientName}`,
        start: new Date(apt.startAt),
        end: new Date(apt.endAt),
        type: 'appointment' as const,
        color: getEventColor(apt.status),
        clientName: apt.clientName,
        staffName: apt.staffName,
        serviceName: apt.serviceName,
        status: apt.status
      }))
      
      setEvents(calendarEvents)
    } catch (error) {
      console.error('Error loading data:', error)
      toast.error('Failed to load calendar data')
    } finally {
      setLoading(false)
    }
  }

  const getEventColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-500'
      case 'confirmed': return 'bg-green-500'
      case 'in_progress': return 'bg-yellow-500'
      case 'completed': return 'bg-gray-500'
      case 'canceled': return 'bg-red-500'
      default: return 'bg-blue-500'
    }
  }

  const getWeekDays = (date: Date) => {
    const start = new Date(date)
    const day = start.getDay()
    const diff = start.getDate() - day
    start.setDate(diff)
    
    const days = []
    for (let i = 0; i < 7; i++) {
      const day = new Date(start)
      day.setDate(start.getDate() + i)
      days.push(day)
    }
    return days
  }

  const getDayHours = () => {
    const hours = []
    for (let i = 8; i <= 20; i++) {
      hours.push(`${i.toString().padStart(2, '0')}:00`)
    }
    return hours
  }

  const getEventsForDate = (date: Date) => {
    return events.filter(event => {
      const eventDate = new Date(event.start)
      return eventDate.toDateString() === date.toDateString()
    })
  }

  const getEventsForTimeSlot = (date: Date, time: string) => {
    const [hour] = time.split(':')
    const slotStart = new Date(date)
    slotStart.setHours(parseInt(hour), 0, 0, 0)
    const slotEnd = new Date(slotStart)
    slotEnd.setHours(parseInt(hour) + 1, 0, 0, 0)

    return events.filter(event => {
      const eventStart = new Date(event.start)
      const eventEnd = new Date(event.end)
      return eventStart < slotEnd && eventEnd > slotStart
    })
  }

  const handleTimeSlotClick = (date: Date, time: string) => {
    setSelectedTimeSlot({ date, time })
    setAppointmentForm(prev => ({
      ...prev,
      startTime: `${date.toISOString().split('T')[0]}T${time}:00`,
      endTime: `${date.toISOString().split('T')[0]}T${(parseInt(time.split(':')[0]) + 1).toString().padStart(2, '0')}:00:00`
    }))
    setShowAppointmentModal(true)
  }

  const handleServiceChange = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId)
    if (service) {
      setAppointmentForm(prev => ({
        ...prev,
        serviceId,
        serviceName: service.name,
        serviceDuration: service.duration,
        servicePrice: service.price,
        endTime: new Date(new Date(prev.startTime).getTime() + service.duration * 60000).toISOString()
      }))
    }
  }

  const handleCreateAppointment = async () => {
    try {
      if (!appointmentForm.staffId || !appointmentForm.serviceId || !appointmentForm.clientId) {
        toast.error('Please fill in all required fields')
        return
      }

      const appointmentData = {
        staffId: appointmentForm.staffId,
        serviceId: appointmentForm.serviceId,
        clientId: appointmentForm.clientId,
        startAt: appointmentForm.startTime,
        endAt: appointmentForm.endTime,
        notes: appointmentForm.notes
      }

      await dashboardAPI.createAppointment(appointmentData)
      toast.success('Appointment created successfully!')
      setShowAppointmentModal(false)
      loadData() // Reload data
    } catch (error) {
      console.error('Error creating appointment:', error)
      toast.error('Failed to create appointment')
    }
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const navigateDate = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev)
      if (view === 'week') {
        newDate.setDate(prev.getDate() + (direction === 'next' ? 7 : -7))
      } else if (view === 'day') {
        newDate.setDate(prev.getDate() + (direction === 'next' ? 1 : -1))
      } else {
        newDate.setMonth(prev.getMonth() + (direction === 'next' ? 1 : -1))
      }
      return newDate
    })
  }

  const isToday = (date: Date) => {
    const today = new Date()
    return date.toDateString() === today.toDateString()
  }

  const weekDays = getWeekDays(currentDate)
  const dayHours = getDayHours()

  return (
    <Layout>
      <div className="h-full bg-white">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-bold text-gray-900">Calendar</h1>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => navigateDate('prev')}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <h2 className="text-lg font-semibold text-gray-700 min-w-[200px] text-center">
                {view === 'week' && `${weekDays[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekDays[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`}
                {view === 'day' && currentDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                {view === 'month' && currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </h2>
              <button
                onClick={() => navigateDate('next')}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            {/* View Toggle */}
            <div className="flex items-center bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setView('month')}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  view === 'month' ? 'bg-white shadow-sm' : 'text-gray-600'
                }`}
              >
                Month
              </button>
              <button
                onClick={() => setView('week')}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  view === 'week' ? 'bg-white shadow-sm' : 'text-gray-600'
                }`}
              >
                Week
              </button>
              <button
                onClick={() => setView('day')}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  view === 'day' ? 'bg-white shadow-sm' : 'text-gray-600'
                }`}
              >
                Day
              </button>
            </div>
            
            {/* Add Event Button */}
            <button 
              onClick={() => setShowAppointmentModal(true)}
              className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>New Appointment</span>
            </button>
          </div>
        </div>

        {/* Calendar Content */}
        <div className="flex-1 overflow-auto">
          {view === 'week' && (
            <div className="h-full">
              {/* Week Header */}
              <div className="grid grid-cols-8 border-b bg-gray-50">
                <div className="p-4 border-r"></div>
                {weekDays.map((day, index) => (
                  <div key={index} className={`p-4 text-center border-r last:border-r-0 ${isToday(day) ? 'bg-blue-50' : ''}`}>
                    <div className="text-sm font-medium text-gray-500">
                      {day.toLocaleDateString('en-US', { weekday: 'short' })}
                    </div>
                    <div className={`text-lg font-semibold ${isToday(day) ? 'text-blue-600' : 'text-gray-900'}`}>
                      {day.getDate()}
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Week Grid */}
              <div className="grid grid-cols-8">
                {/* Time Column */}
                <div className="border-r bg-gray-50">
                  {dayHours.map((hour, index) => (
                    <div key={index} className="h-16 border-b flex items-center justify-center text-sm text-gray-500">
                      {hour}
                    </div>
                  ))}
                </div>
                
                {/* Day Columns */}
                {weekDays.map((day, dayIndex) => (
                  <div key={dayIndex} className="border-r last:border-r-0">
                    {dayHours.map((hour, hourIndex) => {
                      const timeSlotEvents = getEventsForTimeSlot(day, hour)
                      return (
                        <div
                          key={hourIndex}
                          className="h-16 border-b hover:bg-blue-50 cursor-pointer relative group"
                          onClick={() => handleTimeSlotClick(day, hour)}
                        >
                          {timeSlotEvents.map((event, eventIndex) => (
                            <div
                              key={eventIndex}
                              className={`absolute inset-1 rounded text-xs p-1 text-white ${event.color} overflow-hidden`}
                            >
                              <div className="font-medium truncate">{event.title}</div>
                              <div className="text-xs opacity-90">
                                {event.start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </div>
                          ))}
                          <div className="absolute inset-0 opacity-0 group-hover:opacity-100 bg-blue-100 transition-opacity flex items-center justify-center">
                            <Plus className="h-4 w-4 text-blue-600" />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}

          {view === 'day' && (
            <div className="h-full">
              {/* Day Header */}
              <div className="p-4 border-b bg-gray-50 text-center">
                <h2 className="text-xl font-semibold text-gray-900">
                  {currentDate.toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    month: 'long', 
                    day: 'numeric', 
                    year: 'numeric' 
                  })}
                </h2>
              </div>
              
              {/* Day Grid */}
              <div className="grid grid-cols-2">
                {/* Time Column */}
                <div className="border-r bg-gray-50">
                  {dayHours.map((hour, index) => (
                    <div key={index} className="h-16 border-b flex items-center justify-center text-sm text-gray-500">
                      {hour}
                    </div>
                  ))}
                </div>
                
                {/* Day Column */}
                <div>
                  {dayHours.map((hour, hourIndex) => {
                    const timeSlotEvents = getEventsForTimeSlot(currentDate, hour)
                    return (
                      <div
                        key={hourIndex}
                        className="h-16 border-b hover:bg-blue-50 cursor-pointer relative group"
                        onClick={() => handleTimeSlotClick(currentDate, hour)}
                      >
                        {timeSlotEvents.map((event, eventIndex) => (
                          <div
                            key={eventIndex}
                            className={`absolute inset-1 rounded text-xs p-1 text-white ${event.color} overflow-hidden`}
                          >
                            <div className="font-medium truncate">{event.title}</div>
                            <div className="text-xs opacity-90">
                              {event.start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        ))}
                        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 bg-blue-100 transition-opacity flex items-center justify-center">
                          <Plus className="h-4 w-4 text-blue-600" />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Appointment Creation Modal */}
        {showAppointmentModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b">
                <h2 className="text-xl font-semibold text-gray-900">Create New Appointment</h2>
                {selectedTimeSlot && (
                  <p className="text-sm text-gray-600 mt-1">
                    {formatDate(selectedTimeSlot.date)} at {selectedTimeSlot.time}
                  </p>
                )}
              </div>
              
              <div className="p-6 space-y-6">
                {/* Staff Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Staff/Provider *
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    {staff.map((member) => (
                      <button
                        key={member.id}
                        onClick={() => setAppointmentForm(prev => ({ ...prev, staffId: member.id }))}
                        className={`p-3 border rounded-lg text-left transition-colors ${
                          appointmentForm.staffId === member.id 
                            ? 'border-blue-500 bg-blue-50' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="font-medium text-gray-900">{member.name}</div>
                        <div className="text-sm text-gray-500">{member.email}</div>
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex space-x-2">
                    <Button variant="outline" size="sm">
                      <User className="h-4 w-4 mr-2" />
                      Create Staff
                    </Button>
                    <Button variant="outline" size="sm">
                      <User className="h-4 w-4 mr-2" />
                      Invite Staff
                    </Button>
                  </div>
                </div>

                {/* Service Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Service *
                  </label>
                  <div className="space-y-2">
                    {services.map((service) => (
                      <button
                        key={service.id}
                        onClick={() => handleServiceChange(service.id)}
                        className={`w-full p-3 border rounded-lg text-left transition-colors ${
                          appointmentForm.serviceId === service.id 
                            ? 'border-blue-500 bg-blue-50' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="font-medium text-gray-900">{service.name}</div>
                            <div className="text-sm text-gray-500">{service.category}</div>
                            <div className="text-sm text-gray-500">
                              {service.duration} min • ${service.price}
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex space-x-2">
                    <Button variant="outline" size="sm">
                      <Plus className="h-4 w-4 mr-2" />
                      Create Service Category
                    </Button>
                    <Button variant="outline" size="sm">
                      <Plus className="h-4 w-4 mr-2" />
                      Create Service
                    </Button>
                  </div>
                </div>

                {/* Client Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Client *
                  </label>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {clients.map((client) => (
                      <button
                        key={client.id}
                        onClick={() => setAppointmentForm(prev => ({ 
                          ...prev, 
                          clientId: client.id,
                          clientName: `${client.firstName} ${client.lastName}`,
                          clientEmail: client.email,
                          clientPhone: client.phone || ''
                        }))}
                        className={`w-full p-3 border rounded-lg text-left transition-colors ${
                          appointmentForm.clientId === client.id 
                            ? 'border-blue-500 bg-blue-50' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="font-medium text-gray-900">
                          {client.firstName} {client.lastName}
                        </div>
                        <div className="text-sm text-gray-500">{client.email}</div>
                        {client.phone && (
                          <div className="text-sm text-gray-500">{client.phone}</div>
                        )}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2">
                    <Button variant="outline" size="sm">
                      <User className="h-4 w-4 mr-2" />
                      Create New Client
                    </Button>
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Notes (Optional)
                  </label>
                  <textarea
                    value={appointmentForm.notes}
                    onChange={(e) => setAppointmentForm(prev => ({ ...prev, notes: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    rows={3}
                    placeholder="Add any special notes or requests..."
                  />
                </div>
              </div>
              
              <div className="p-6 border-t flex justify-end space-x-3">
                <Button 
                  variant="outline" 
                  onClick={() => setShowAppointmentModal(false)}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleCreateAppointment}
                  disabled={!appointmentForm.staffId || !appointmentForm.serviceId || !appointmentForm.clientId}
                >
                  Create Appointment
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}

export default CalendarPage