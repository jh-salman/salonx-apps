'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { appointmentAPI, clientAPI, staffAPI, serviceAPI } from '@/lib/api'
// Types will be defined inline for now
type Client = any
type Staff = any
type Service = any
import { Button } from '@/components/ui/button'
import { toast } from 'react-hot-toast'
import { Loader2, Calendar, Clock, User, Scissors } from 'lucide-react'

const appointmentSchema = z.object({
  clientId: z.string().min(1, 'Client is required'),
  staffId: z.string().min(1, 'Staff is required'),
  serviceId: z.string().min(1, 'Service is required'),
  startAt: z.string().min(1, 'Start time is required'),
  endAt: z.string().min(1, 'End time is required'),
  status: z.string().default('scheduled'),
  notes: z.string().optional(),
  reminderChannel: z.enum(['sms', 'email', 'both']).optional(),
  clientReminderOptOut: z.boolean().default(false),
})

type AppointmentFormData = z.infer<typeof appointmentSchema>

interface AppointmentFormProps {
  appointment?: any
  onSuccess: () => void
  onCancel: () => void
}

export default function AppointmentForm({ appointment, onSuccess, onCancel }: AppointmentFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [clients, setClients] = useState<Client[]>([])
  const [staff, setStaff] = useState<Staff[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [selectedService, setSelectedService] = useState<Service | null>(null)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<AppointmentFormData>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: appointment ? {
      clientId: appointment.clientId,
      staffId: appointment.staffId,
      serviceId: appointment.serviceId,
      startAt: appointment.startAt ? new Date(appointment.startAt).toISOString().slice(0, 16) : '',
      endAt: appointment.endAt ? new Date(appointment.endAt).toISOString().slice(0, 16) : '',
      status: appointment.status,
      notes: appointment.notes || '',
      reminderChannel: appointment.reminderChannel || 'both',
      clientReminderOptOut: appointment.clientReminderOptOut || false,
    } : {
      status: 'scheduled',
      reminderChannel: 'both',
      clientReminderOptOut: false,
    },
  })

  const watchedServiceId = watch('serviceId')
  const watchedStartAt = watch('startAt')

  // Fetch data on component mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [clientsRes, staffRes, servicesRes] = await Promise.all([
          clientAPI.getAll(),
          staffAPI.getAll(),
          serviceAPI.getAll(),
        ])
        
        setClients(clientsRes.data.data)
        setStaff(staffRes.data.data)
        setServices(servicesRes.data.data)
      } catch (error) {
        toast.error('Failed to load form data')
      }
    }

    fetchData()
  }, [])

  // Update end time when service or start time changes
  useEffect(() => {
    if (watchedServiceId && watchedStartAt) {
      const service = services.find(s => s.id === watchedServiceId)
      if (service) {
        setSelectedService(service)
        const startTime = new Date(watchedStartAt)
        const endTime = new Date(startTime.getTime() + service.duration * 60000)
        setValue('endAt', endTime.toISOString().slice(0, 16))
      }
    }
  }, [watchedServiceId, watchedStartAt, services, setValue])

  const onSubmit = async (data: AppointmentFormData) => {
    setIsLoading(true)

    try {
      if (appointment) {
        await appointmentAPI.update(appointment.id, data)
        toast.success('Appointment updated successfully')
      } else {
        await appointmentAPI.create(data)
        toast.success('Appointment created successfully')
      }
      onSuccess()
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Failed to save appointment'
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Client Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <User className="inline h-4 w-4 mr-1" />
            Client
          </label>
          <select
            {...register('clientId')}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Select a client</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.firstName} {client.lastName} ({client.email})
              </option>
            ))}
          </select>
          {errors.clientId && (
            <p className="mt-1 text-sm text-red-600">{errors.clientId.message}</p>
          )}
        </div>

        {/* Staff Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <User className="inline h-4 w-4 mr-1" />
            Staff Member
          </label>
          <select
            {...register('staffId')}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Select a staff member</option>
            {staff.map((member) => (
              <option key={member.id} value={member.id}>
                {member.firstName} {member.lastName} ({member.role})
              </option>
            ))}
          </select>
          {errors.staffId && (
            <p className="mt-1 text-sm text-red-600">{errors.staffId.message}</p>
          )}
        </div>

        {/* Service Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Scissors className="inline h-4 w-4 mr-1" />
            Service
          </label>
          <select
            {...register('serviceId')}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Select a service</option>
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name} - ${service.price} ({service.duration} min)
              </option>
            ))}
          </select>
          {errors.serviceId && (
            <p className="mt-1 text-sm text-red-600">{errors.serviceId.message}</p>
          )}
        </div>

        {/* Status */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Status
          </label>
          <select
            {...register('status')}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="scheduled">Scheduled</option>
            <option value="confirmed">Confirmed</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no-show">No Show</option>
          </select>
        </div>

        {/* Start Time */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Calendar className="inline h-4 w-4 mr-1" />
            Start Time
          </label>
          <input
            {...register('startAt')}
            type="datetime-local"
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          {errors.startAt && (
            <p className="mt-1 text-sm text-red-600">{errors.startAt.message}</p>
          )}
        </div>

        {/* End Time */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Clock className="inline h-4 w-4 mr-1" />
            End Time
          </label>
          <input
            {...register('endAt')}
            type="datetime-local"
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          {errors.endAt && (
            <p className="mt-1 text-sm text-red-600">{errors.endAt.message}</p>
          )}
        </div>
      </div>

      {/* Reminder Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Reminder Channel
          </label>
          <select
            {...register('reminderChannel')}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="both">SMS & Email</option>
            <option value="sms">SMS Only</option>
            <option value="email">Email Only</option>
          </select>
        </div>

        <div className="flex items-center space-x-2">
          <input
            {...register('clientReminderOptOut')}
            type="checkbox"
            id="clientReminderOptOut"
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="clientReminderOptOut" className="text-sm text-gray-700">
            Client opted out of reminders
          </label>
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Notes
        </label>
        <textarea
          {...register('notes')}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Add any notes about this appointment..."
        />
      </div>

      {/* Service Info */}
      {selectedService && (
        <div className="bg-blue-50 p-4 rounded-lg">
          <h4 className="font-medium text-blue-900">Service Details</h4>
          <p className="text-sm text-blue-700">
            {selectedService.name} - ${selectedService.price} ({selectedService.duration} minutes)
          </p>
          {selectedService.description && (
            <p className="text-sm text-blue-600 mt-1">{selectedService.description}</p>
          )}
        </div>
      )}

      {/* Form Actions */}
      <div className="flex justify-end space-x-3">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isLoading}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {appointment ? 'Updating...' : 'Creating...'}
            </>
          ) : (
            appointment ? 'Update Appointment' : 'Create Appointment'
          )}
        </Button>
      </div>
    </form>
  )
}



