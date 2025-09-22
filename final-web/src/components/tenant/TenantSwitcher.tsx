'use client'

import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu'
import { 
  Building2, 
  ChevronDown, 
  Plus, 
  Settings, 
  Loader2 
} from 'lucide-react'
import { brandAPI } from '@/lib/api'
import { useAuthStore } from '@/store/auth'
import { useTenant } from '@/contexts/TenantContext'
import toast from 'react-hot-toast'

interface BrandForm {
  name: string
  subdomain: string
  description: string
}

export default function TenantSwitcher() {
  const { user } = useAuthStore()
  const queryClient = useQueryClient()
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [selectedBrand, setSelectedBrand] = useState<any>(null)
  const [brandForm, setBrandForm] = useState<BrandForm>({
    name: '',
    subdomain: '',
    description: ''
  })

  // Load selected brand from localStorage on component mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedBrand = localStorage.getItem('selectedBrand')
      if (savedBrand) {
        try {
          const parsedBrand = JSON.parse(savedBrand)
          setSelectedBrand(parsedBrand)
          console.log('Loaded selected brand from localStorage:', parsedBrand)
        } catch (error) {
          console.error('Error parsing saved brand:', error)
          localStorage.removeItem('selectedBrand')
        }
      }
    }
  }, [])

  // Save selected brand to localStorage whenever it changes
  useEffect(() => {
    if (selectedBrand && typeof window !== 'undefined') {
      localStorage.setItem('selectedBrand', JSON.stringify(selectedBrand))
      console.log('Saved selected brand to localStorage:', selectedBrand)
    }
  }, [selectedBrand])

  // Try to use tenant context, fallback to brands if not available
  let currentTenant: any, availableTenants: any[], isLoading: boolean, switchTenant: any
  try {
    const tenantContext = useTenant()
    currentTenant = tenantContext.currentTenant
    availableTenants = tenantContext.availableTenants || []
    isLoading = tenantContext.isLoading
    switchTenant = tenantContext.switchTenant
  } catch (error) {
    console.log('TenantSwitcher: TenantProvider not available, using brands API fallback')
    // Fallback to brands API if TenantProvider is not available
    currentTenant = null
    availableTenants = []
    isLoading = false
    switchTenant = async () => {}
  }

  // Fetch user brands (for creating new businesses)
  const { data: brandsData, isLoading: brandsLoading, error: brandsError } = useQuery({
    queryKey: ['user-brands'],
    queryFn: () => brandAPI.getUserBrands(),
    enabled: !!user
  })

  // Ensure brands is always an array and remove duplicates
  const rawBrands = Array.isArray(brandsData) ? brandsData : (Array.isArray(brandsData?.data) ? brandsData.data : [])
  
  // Remove duplicates based on ID
  const brands = rawBrands.filter((brand: any, index: number, self: any[]) => 
    index === self.findIndex((b: any) => b.id === brand.id)
  )
  
  // Use brandsError as error for consistency
  const error = brandsError

  // Create brand mutation
  const createBrandMutation = useMutation({
    mutationFn: (data: BrandForm) => brandAPI.createBrand(data),
    onSuccess: () => {
      toast.success('Business created successfully!')
      setIsCreateModalOpen(false)
      setBrandForm({ name: '', subdomain: '', description: '' })
      queryClient.invalidateQueries({ queryKey: ['user-brands'] })
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to create business')
    }
  })

  const handleCreateTenant = () => {
    console.log('Create tenant clicked, redirecting to brands page')
    setIsOpen(false) // Close dropdown
    router.push('/brands') // Redirect to brands page
  }

  const handleBrandFormChange = (field: string, value: string) => {
    console.log('handleBrandFormChange called:', { field, value, currentForm: brandForm })
    setBrandForm(prev => {
      const newForm = {
        ...prev,
        [field]: value
      }
      console.log('New form state:', newForm)
      return newForm
    })
    
    // Auto-generate subdomain from name
    if (field === 'name') {
      const subdomain = value
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
      console.log('Auto-generating subdomain:', subdomain)
      setBrandForm(prev => ({ ...prev, subdomain }))
    }
  }

  const handleCreateBrand = () => {
    if (!brandForm.name || !brandForm.subdomain) {
      toast.error('Please fill in all required fields')
      return
    }
    createBrandMutation.mutate(brandForm)
  }

  const handleTenantSwitch = async (tenantId: string) => {
    if (!tenantId) {
      toast.error('Invalid tenant ID')
      return
    }
    
    try {
      await switchTenant(tenantId)
      toast.success('Tenant switched successfully!')
      setIsOpen(false)
    } catch (error: any) {
      console.error('Error switching tenant:', error)
      toast.error(error.message || 'Failed to switch tenant')
    }
  }

  // Debug logs
  useEffect(() => {
    console.log('TenantSwitcher Debug:', {
      user: user?.email,
      brandsData,
      brands: brands.length,
      brandsArray: brands,
      selectedBrand: selectedBrand?.name,
      selectedBrandId: selectedBrand?.id,
      localStorageBrand: typeof window !== 'undefined' ? localStorage.getItem('selectedBrand') : 'N/A',
      availableTenants: availableTenants?.length || 0,
      availableTenantsArray: availableTenants,
      isLoading,
      error,
      tenantsLength: brands.length,
      isCreateModalOpen
    })
  }, [user, brandsData, brands, selectedBrand, availableTenants, isLoading, error, isCreateModalOpen])

  return (
    <>
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
          <Button variant="outline" className="flex items-center gap-2" disabled={isLoading}>
            <Building2 className="h-4 w-4" />
            <span className="hidden sm:inline">
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <div className="flex flex-col">
                  <span className="font-medium">
                    {selectedBrand?.name || currentTenant?.name || 'Select Business'}
                  </span>
                  {(selectedBrand?.role || currentTenant?.role) && (
                    <span className="text-xs text-muted-foreground">
                      {(selectedBrand?.role || currentTenant?.role)}
                    </span>
                  )}
                </div>
              )}
          </span>
            <ChevronDown className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>Your Businesses</DropdownMenuLabel>
          
          {/* Show combined unique businesses */}
          {(() => {
            // Combine brands and availableTenants, remove duplicates
            const allBusinesses = [...(brands || []), ...(availableTenants || [])]
            const uniqueBusinesses = allBusinesses.filter((business: any, index: number, self: any[]) => 
              index === self.findIndex((b: any) => b.id === business.id)
            )
            
            return uniqueBusinesses.map((business: any) => {
              // Get role from business object or default to 'Owner'
              const role = business?.role || 'Owner'
              
              // Role color mapping
              const getRoleColor = (role: string) => {
                switch (role.toLowerCase()) {
                  case 'owner': return 'text-green-600'
                  case 'admin': return 'text-blue-600'
                  case 'manager': return 'text-purple-600'
                  case 'staff': return 'text-orange-600'
                  default: return 'text-gray-600'
                }
              }
              
              return (
                <DropdownMenuItem 
                  key={business?.id || Math.random()}
                  onClick={() => {
                    console.log('Business selected:', business)
                    setSelectedBrand(business)
                    toast.success(`Selected: ${business.name}`)
                    setIsOpen(false)
                  }}
                  className={`cursor-pointer ${selectedBrand?.id === business?.id ? 'bg-accent' : ''}`}
                >
                  <Building2 className="mr-2 h-4 w-4" />
                  <span className="flex-1">{business?.name || 'Unknown Business'}</span>
                  <span className={`text-xs ml-2 font-medium ${getRoleColor(role)}`}>
                    {role}
                  </span>
                </DropdownMenuItem>
              )
            })
          })()}
        
          {/* Show message if no businesses */}
          {(() => {
            const allBusinesses = [...(brands || []), ...(availableTenants || [])]
            const uniqueBusinesses = allBusinesses.filter((business: any, index: number, self: any[]) => 
              index === self.findIndex((b: any) => b.id === business.id)
            )
            
            return uniqueBusinesses.length === 0 && (
              <DropdownMenuItem disabled>
                <Building2 className="mr-2 h-4 w-4" />
                <span className="flex-1 text-gray-500">No businesses yet</span>
              </DropdownMenuItem>
            )
          })()}
        <DropdownMenuSeparator />
          
          {/* Clear Selection Option */}
          {selectedBrand && (
            <DropdownMenuItem 
              onClick={() => {
                setSelectedBrand(null)
                if (typeof window !== 'undefined') {
                  localStorage.removeItem('selectedBrand')
                }
                toast.success('Selection cleared')
                setIsOpen(false)
              }}
              className="text-red-600 hover:text-red-700"
            >
              <Building2 className="mr-2 h-4 w-4" />
              <span>Clear Selection</span>
            </DropdownMenuItem>
          )}
          
        <DropdownMenuItem onClick={handleCreateTenant}>
          <Plus className="mr-2 h-4 w-4" />
          <span>Create New Business</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => window.location.href = '/settings'}>
          <Settings className="mr-2 h-4 w-4" />
          <span>Manage Businesses</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>

      {/* Simple Create Business Modal */}
      {isCreateModalOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsCreateModalOpen(false)
            }
          }}
        >
          {/* Debug info */}
          <div className="absolute top-4 left-4 bg-yellow-200 p-2 rounded text-xs">
            MODAL IS OPEN! State: {isCreateModalOpen ? 'TRUE' : 'FALSE'}
          </div>
          <div 
            className="bg-white rounded-lg p-6 max-w-md w-full mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-semibold mb-4">Create New Business</h2>
            
            {/* Test input */}
            <div className="mb-4 p-2 bg-green-100 rounded">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Test Input (Should work):
              </label>
              <input
                type="text"
                placeholder="Type here to test..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                onChange={(e) => console.log('Test input changed:', e.target.value)}
              />
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Business Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g., Bella Hair Studio"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={brandForm.name}
                  onChange={(e) => {
                    console.log('Business name input changed:', e.target.value)
                    handleBrandFormChange('name', e.target.value)
                  }}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Website URL *
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    placeholder="bella-hair-studio"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={brandForm.subdomain}
                    onChange={(e) => {
                      console.log('Subdomain input changed:', e.target.value)
                      handleBrandFormChange('subdomain', e.target.value)
                    }}
                  />
                  <span className="text-sm text-gray-500">.salonx.com</span>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description (Optional)
                </label>
                <textarea
                  placeholder="Tell us about your salon..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  value={brandForm.description}
                  onChange={(e) => handleBrandFormChange('description', e.target.value)}
                />
              </div>
            </div>
            
            <div className="flex justify-end space-x-2 mt-6">
              <Button
                variant="outline"
                onClick={() => setIsCreateModalOpen(false)}
                disabled={createBrandMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateBrand}
                disabled={createBrandMutation.isPending || !brandForm.name || !brandForm.subdomain}
              >
                {createBrandMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Business'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}