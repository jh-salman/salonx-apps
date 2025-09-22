'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { appointmentAPI } from '@/lib/api'
import Layout from '@/components/layout/Layout'
import AppointmentList from '@/components/appointments/AppointmentList'
import AppointmentForm from '@/components/appointments/AppointmentForm'
import { Button } from '@/components/ui/button'
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'react-hot-toast'
import { Plus, Calendar, Filter, Search } from 'lucide-react'

export default function AppointmentsPage() {
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null)
  const [filters, setFilters] = useState({
    status: '',
    startDate: '',
    endDate: '',
    search: '',
  })

  const queryClient = useQueryClient()

  // Fetch appointments
  const { data: appointments, isLoading, error } = useQuery({
    queryKey: ['appointments', filters],
    queryFn: () => appointmentAPI.getAll({
      status: filters.status || undefined,
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
    }),
    select: (response) => response.data.data,
  })

  // Delete appointment mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => appointmentAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] })
      toast.success('Appointment deleted successfully')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to delete appointment')
    },
  })

  const handleCreateAppointment = () => {
    setSelectedAppointment(null)
    setIsFormOpen(true)
  }

  const handleEditAppointment = (appointment: any) => {
    setSelectedAppointment(appointment)
    setIsFormOpen(true)
  }

  const handleDeleteAppointment = (appointmentId: string) => {
    if (window.confirm('Are you sure you want to delete this appointment?')) {
      deleteMutation.mutate(appointmentId)
    }
  }

  const handleViewAppointment = (appointment: any) => {
    // For now, just show the appointment details in an alert
    // In a real app, you might want to create a detailed view modal
    alert(`Appointment Details:\n\nClient: ${appointment.client?.firstName} ${appointment.client?.lastName}\nService: ${appointment.service?.name}\nStaff: ${appointment.staff?.firstName} ${appointment.staff?.lastName}\nTime: ${new Date(appointment.startAt).toLocaleString()}\nStatus: ${appointment.status}`)
  }

  const handleFormSuccess = () => {
    setIsFormOpen(false)
    setSelectedAppointment(null)
    queryClient.invalidateQueries({ queryKey: ['appointments'] })
  }

  const handleFormCancel = () => {
    setIsFormOpen(false)
    setSelectedAppointment(null)
  }

  const filteredAppointments = appointments?.filter((appointment: any) => {
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase()
      const clientName = `${appointment.client?.firstName} ${appointment.client?.lastName}`.toLowerCase()
      const serviceName = appointment.service?.name?.toLowerCase() || ''
      const staffName = `${appointment.staff?.firstName} ${appointment.staff?.lastName}`.toLowerCase()
      
      return clientName.includes(searchTerm) || 
             serviceName.includes(searchTerm) || 
             staffName.includes(searchTerm)
    }
    return true
  }) || []

  if (error) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-red-600">Failed to load appointments</p>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
            <p className="text-gray-600">Manage your salon appointments</p>
          </div>
          <Button onClick={handleCreateAppointment}>
            <Plus className="mr-2 h-4 w-4" />
            New Appointment
          </Button>
        </div>

        {/* Filters */}
        <div className="bg-white shadow rounded-lg p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search appointments..."
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={filters.status}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">All Statuses</option>
                <option value="scheduled">Scheduled</option>
                <option value="confirmed">Confirmed</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
                <option value="no-show">No Show</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Start Date
              </label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                End Date
              </label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Appointments List */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading appointments...</p>
          </div>
        ) : (
          <AppointmentList
            appointments={filteredAppointments}
            onEdit={handleEditAppointment}
            onDelete={handleDeleteAppointment}
            onView={handleViewAppointment}
          />
        )}

        {/* Appointment Form Modal */}
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {selectedAppointment ? 'Edit Appointment' : 'Create New Appointment'}
              </DialogTitle>
            </DialogHeader>
            <AppointmentForm
              appointment={selectedAppointment}
              onSuccess={handleFormSuccess}
              onCancel={handleFormCancel}
            />
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  )
}

