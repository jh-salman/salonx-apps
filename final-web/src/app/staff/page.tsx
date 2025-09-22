'use client'

import React, { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTenant } from '@/contexts/TenantContext'
import { useAuthStore } from '@/store/auth'
import { 
  Plus, 
  Users, 
  Mail, 
  Phone, 
  Calendar, 
  DollarSign, 
  Star,
  MoreHorizontal,
  Edit,
  Trash2,
  UserPlus,
  Clock,
  TrendingUp,
  Award,
  Search
} from 'lucide-react'
import Layout from '@/components/layout/Layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { dashboardAPI } from '@/lib/api'
import { toast } from 'react-hot-toast'

interface Staff {
  id: string
  name: string
  email?: string
  phone?: string
  role: 'Owner' | 'Admin' | 'Staff' | 'Manager'
  status: 'active' | 'inactive' | 'suspended'
  commissionEnabled: boolean
  commissionRate: number
  workHours?: any
  services?: string[]
  totalAppointments?: number
  monthlyRevenue?: number
  rating?: number
  createdAt: string
}

interface Service {
  id: string
  name: string
  duration: number
  price: number
  category: string
}

export default function StaffPage() {
  const { currentTenant } = useTenant()
  const { user } = useAuthStore()
  const [searchTerm, setSearchTerm] = useState('')
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null)
  const [inviteForm, setInviteForm] = useState({
    email: '',
    firstName: '',
    lastName: '',
    role: 'Staff' as const,
    message: ''
  })
  const [addForm, setAddForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'Staff' as const,
    commissionEnabled: false,
    commissionRate: 0,
    workHours: {
      monday: ['09:00-17:00'],
      tuesday: ['09:00-17:00'],
      wednesday: ['09:00-17:00'],
      thursday: ['09:00-17:00'],
      friday: ['09:00-17:00'],
      saturday: ['10:00-16:00'],
      sunday: []
    }
  })

  const queryClient = useQueryClient()
  const previousTenantId = useRef<string | null>(null)

  // Track tenant changes and force refetch
  useEffect(() => {
    if (currentTenant?.id && previousTenantId.current !== currentTenant.id) {
      console.log('🔄 Tenant changed from', previousTenantId.current, 'to', currentTenant.id)
      previousTenantId.current = currentTenant.id
      
      // Force refetch staff data immediately
      queryClient.refetchQueries({ queryKey: ['staff', currentTenant.id] })
      queryClient.refetchQueries({ queryKey: ['services'] })
      queryClient.refetchQueries({ queryKey: ['clients'] })
      queryClient.refetchQueries({ queryKey: ['appointments'] })
      queryClient.refetchQueries({ queryKey: ['analytics'] })
      queryClient.refetchQueries({ queryKey: ['dashboard'] })
    }
  }, [currentTenant?.id, queryClient])

  // Refetch data when window gains focus
  useEffect(() => {
    const handleFocus = () => {
      if (currentTenant?.id) {
        console.log('🔄 Window focused, refetching data for tenant:', currentTenant.name)
        queryClient.refetchQueries({ queryKey: ['staff', currentTenant.id] })
        queryClient.refetchQueries({ queryKey: ['services'] })
        queryClient.refetchQueries({ queryKey: ['clients'] })
        queryClient.refetchQueries({ queryKey: ['appointments'] })
        queryClient.refetchQueries({ queryKey: ['analytics'] })
        queryClient.refetchQueries({ queryKey: ['dashboard'] })
      }
    }

    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [currentTenant?.id, queryClient])

  // Fetch staff data
  const { data: staffData, isLoading: staffLoading, error: staffError } = useQuery({
    queryKey: ['staff', currentTenant?.id],
    queryFn: () => {
      console.log('🔍 Fetching staff data for tenant:', currentTenant?.name, currentTenant?.id)
      return dashboardAPI.getStaff(currentTenant?.id)
    },
    select: (response) => {
      console.log('📊 Staff data received:', response)
      return response.data || []
    },
    enabled: !!currentTenant?.id,
    staleTime: 0, // Always consider data stale
    refetchOnWindowFocus: true, // Refetch when window gains focus
    refetchOnMount: true // Refetch when component mounts
  })

  // Fetch services for assignment
  const { data: servicesData } = useQuery({
    queryKey: ['services'],
    queryFn: () => dashboardAPI.getServices(),
    select: (response) => response.data || []
  })

  // Use real API data only
  const staff = staffData || []

  // Calculate overview stats
  const overviewStats = {
    totalStaff: staff.length,
    activeStaff: staff.filter((s: any) => s.status === 'active').length,
    newThisMonth: staff.filter((s: any) => {
      const created = new Date(s.createdAt)
      const now = new Date()
      return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear()
    }).length,
    averageRating: staff.reduce((acc: number, s: any) => acc + (s.rating || 0), 0) / staff.length
  }

  const handleInviteStaff = async () => {
    console.log('Invitation attempt for email:', inviteForm.email)
    console.log('Invitation data:', {
      email: inviteForm.email,
      firstName: inviteForm.firstName,
      lastName: inviteForm.lastName,
      role: inviteForm.role,
      message: inviteForm.message
    })
    
    try {
      // Use the new staff invitation API
      const response = await dashboardAPI.createStaffInvitation({
        email: inviteForm.email,
        firstName: inviteForm.firstName,
        lastName: inviteForm.lastName,
        role: inviteForm.role,
        message: inviteForm.message
      })
      
      if (response.success) {
        toast.success(`Invitation sent to ${inviteForm.email}`)
        setShowInviteModal(false)
        setInviteForm({
          email: '',
          firstName: '',
          lastName: '',
          role: 'Staff',
          message: ''
        })
        
        // Refresh staff data
        queryClient.invalidateQueries({ queryKey: ['staff'] })
      } else {
        toast.error(response.error || 'Failed to send invitation')
      }
    } catch (error: any) {
      console.error('Invitation error:', error)
      console.error('Error response:', error.response?.data)
      console.error('Error status:', error.response?.status)
      console.error('Error headers:', error.response?.headers)
      
      // Check if it's a specific error about existing team member
      if (error.response?.data?.error === 'ALREADY_STAFF') {
        toast.error('This person is already a staff member')
      } else if (error.response?.data?.error) {
        toast.error(`Error: ${error.response.data.error}`)
      } else {
        toast.error('Failed to send invitation. Please try again.')
      }
    }  }

  const handleAddStaff = async () => {
    try {
      await dashboardAPI.createStaff({
        name: addForm.name,
        email: addForm.email,
        phone: addForm.phone,
        role: addForm.role,
        commissionEnabled: addForm.commissionEnabled,
        commissionRate: addForm.commissionRate,
        workHours: addForm.workHours
      })
      
      toast.success(`Staff member ${addForm.name} added successfully`)
      setShowAddModal(false)
      setAddForm({
        name: '',
        email: '',
        phone: '',
        role: 'Staff',
        commissionEnabled: false,
        commissionRate: 0,
        workHours: {
          monday: ['09:00-17:00'],
          tuesday: ['09:00-17:00'],
          wednesday: ['09:00-17:00'],
          thursday: ['09:00-17:00'],
          friday: ['09:00-17:00'],
          saturday: ['10:00-16:00'],
          sunday: []
        }
      })
      // Refresh staff data
      queryClient.invalidateQueries({ queryKey: ['staff'] })
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to add staff member')
    }
  }

  const handleDeleteStaff = async (staffId: string, staffName: string) => {
    if (window.confirm(`Are you sure you want to delete ${staffName}?`)) {
      try {
        await dashboardAPI.deleteStaff(staffId)
        toast.success(`${staffName} deleted successfully`)
        queryClient.invalidateQueries({ queryKey: ['staff'] })
      } catch (error: any) {
        toast.error(error.response?.data?.error || 'Failed to delete staff member')
      }
    }
  }

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'Owner': return 'bg-purple-100 text-purple-800'
      case 'Admin': return 'bg-blue-100 text-blue-800'
      case 'Manager': return 'bg-green-100 text-green-800'
      case 'Staff': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800'
      case 'inactive': return 'bg-yellow-100 text-yellow-800'
      case 'suspended': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const filteredStaff = staff?.filter((member: any) => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      return (
        member.name.toLowerCase().includes(searchLower) ||
        member.email?.toLowerCase().includes(searchLower) ||
        member.role.toLowerCase().includes(searchLower) ||
        member.services?.some((service: any) => service.toLowerCase().includes(searchLower))
      )
    }
    return true
  }) || []

  if (staffLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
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
            <h1 className="text-3xl font-bold text-gray-900">Staff Management</h1>
            <p className="text-gray-600 mt-1">Manage your salon staff, roles, and performance</p>
          </div>
          <div className="flex space-x-3">
            <Button
              variant="outline"
              onClick={() => {
                console.log('🔄 Manual refresh triggered')
                queryClient.refetchQueries({ queryKey: ['staff', currentTenant?.id] })
                queryClient.refetchQueries({ queryKey: ['services'] })
                queryClient.refetchQueries({ queryKey: ['clients'] })
                queryClient.refetchQueries({ queryKey: ['appointments'] })
                queryClient.refetchQueries({ queryKey: ['analytics'] })
                queryClient.refetchQueries({ queryKey: ['dashboard'] })
                toast.success('Data refreshed successfully')
              }}
              className="flex items-center space-x-2"
            >
              <TrendingUp className="h-4 w-4" />
              <span>Refresh</span>
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowInviteModal(true)}
              className="flex items-center space-x-2"
            >
              <Mail className="h-4 w-4" />
              <span>Invite Staff</span>
            </Button>
            <Button
              onClick={() => setShowAddModal(true)}
              className="flex items-center space-x-2"
            >
              <Plus className="h-4 w-4" />
              <span>Add Staff</span>
            </Button>
          </div>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Staff</CardTitle>
              <Users className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{overviewStats.totalStaff}</div>
              <p className="text-xs text-gray-500">Active team members</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Active Staff</CardTitle>
              <Award className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{overviewStats.activeStaff}</div>
              <p className="text-xs text-gray-500">Currently working</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">New This Month</CardTitle>
              <UserPlus className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{overviewStats.newThisMonth}</div>
              <p className="text-xs text-gray-500">Recent hires</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Average Rating</CardTitle>
              <Star className="h-4 w-4 text-yellow-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{overviewStats.averageRating.toFixed(1)}</div>
              <p className="text-xs text-gray-500">Team performance</p>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card>
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search staff by name, email, role, or services..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </CardContent>
        </Card>

        {/* Staff List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-blue-600" />
              <span>Staff Members</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredStaff.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No staff found</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {searchTerm ? 'Try adjusting your search terms.' : 'Get started by adding a new staff member.'}
                  </p>
                </div>
              ) : (
                filteredStaff.map((member: any) => (
                  <div key={member.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                    <div className="flex items-center space-x-4 flex-1">
                      {/* Avatar */}
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 font-semibold text-lg">
                          {member.name.split(' ').map((n: any) => n[0]).join('')}
                        </span>
                      </div>

                      {/* Staff Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-medium text-gray-900 truncate">{member.name}</h3>
                          <Badge className={getRoleColor(member.role)}>
                            {member.role}
                          </Badge>
                          <Badge className={getStatusColor(member.status)}>
                            {member.status}
                          </Badge>
                        </div>
                        <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
                          {member.email && (
                            <div className="flex items-center space-x-1">
                              <Mail className="h-3 w-3" />
                              <span>{member.email}</span>
                            </div>
                          )}
                          {member.phone && (
                            <div className="flex items-center space-x-1">
                              <Phone className="h-3 w-3" />
                              <span>{member.phone}</span>
                            </div>
                          )}
                        </div>
                        {member.services && member.services.length > 0 && (
                          <div className="flex items-center space-x-1 mt-1">
                            <span className="text-xs text-gray-500">Services:</span>
                            <span className="text-xs text-gray-700">
                              {member.services.slice(0, 3).join(', ')}
                              {member.services.length > 3 && ` +${member.services.length - 3} more`}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Stats */}
                      <div className="flex items-center space-x-6 text-sm">
                        <div className="text-center">
                          <div className="font-medium text-gray-900">{member.totalAppointments || 0}</div>
                          <div className="text-gray-500">Appointments</div>
                        </div>
                        <div className="text-center">
                          <div className="font-medium text-gray-900">${member.monthlyRevenue || 0}</div>
                          <div className="text-gray-500">Revenue</div>
                        </div>
                        <div className="text-center">
                          <div className="flex items-center space-x-1">
                            <Star className="h-3 w-3 text-yellow-500" />
                            <span className="font-medium text-gray-900">{member.rating || 0}</span>
                          </div>
                          <div className="text-gray-500">Rating</div>
                        </div>
                        {member.commissionEnabled && (
                          <div className="text-center">
                            <div className="font-medium text-gray-900">{(member.commissionRate * 100).toFixed(0)}%</div>
                            <div className="text-gray-500">Commission</div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedStaff(member)}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteStaff(member.id, member.name)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Invite Staff Modal */}
        {showInviteModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full">
              <div className="p-6 border-b">
                <h2 className="text-xl font-semibold text-gray-900">Invite Staff Member</h2>
                <p className="text-sm text-gray-600 mt-1">Send an invitation to join your salon team</p>
              </div>
              
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    value={inviteForm.email}
                    onChange={(e) => setInviteForm(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="staff@example.com"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      First Name *
                    </label>
                    <input
                      type="text"
                      value={inviteForm.firstName}
                      onChange={(e) => setInviteForm(prev => ({ ...prev, firstName: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="John"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      value={inviteForm.lastName}
                      onChange={(e) => setInviteForm(prev => ({ ...prev, lastName: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Doe"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Role *
                  </label>
                  <select
                    value={inviteForm.role}
                    onChange={(e) => setInviteForm(prev => ({ ...prev, role: e.target.value as any }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="Staff">Staff</option>
                    <option value="Manager">Manager</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Personal Message (Optional)
                  </label>
                  <textarea
                    value={inviteForm.message}
                    onChange={(e) => setInviteForm(prev => ({ ...prev, message: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    rows={3}
                    placeholder="Welcome to our team! We're excited to have you join us..."
                  />
                </div>
              </div>
              
              <div className="p-6 border-t flex justify-end space-x-3">
                <Button 
                  variant="outline" 
                  onClick={() => setShowInviteModal(false)}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleInviteStaff}
                  disabled={!inviteForm.email || !inviteForm.firstName || !inviteForm.lastName}
                >
                  Send Invitation
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Add Staff Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b">
                <h2 className="text-xl font-semibold text-gray-900">Add Staff Member</h2>
                <p className="text-sm text-gray-600 mt-1">Create a new staff member account</p>
              </div>
              
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={addForm.name}
                    onChange={(e) => setAddForm(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    value={addForm.email}
                    onChange={(e) => setAddForm(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="john@example.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={addForm.phone}
                    onChange={(e) => setAddForm(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="+8801711000000"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Role *
                  </label>
                  <select
                    value={addForm.role}
                    onChange={(e) => setAddForm(prev => ({ ...prev, role: e.target.value as any }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="Staff">Staff</option>
                    <option value="Manager">Manager</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="commissionEnabled"
                    checked={addForm.commissionEnabled}
                    onChange={(e) => setAddForm(prev => ({ ...prev, commissionEnabled: e.target.checked }))}
                    className="rounded border-gray-300"
                  />
                  <label htmlFor="commissionEnabled" className="text-sm font-medium text-gray-700">
                    Enable Commission
                  </label>
                </div>

                {addForm.commissionEnabled && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Commission Rate (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={addForm.commissionRate}
                      onChange={(e) => setAddForm(prev => ({ ...prev, commissionRate: parseFloat(e.target.value) }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="10"
                    />
                  </div>
                )}
              </div>
              
              <div className="p-6 border-t flex justify-end space-x-3">
                <Button 
                  variant="outline" 
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleAddStaff}
                  disabled={!addForm.name || !addForm.email}
                >
                  Add Staff Member
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}

