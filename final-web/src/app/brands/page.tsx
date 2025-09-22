'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { 
  Building2, 
  Plus, 
  Edit, 
  Trash2, 
  Globe,
  Calendar,
  Users,
  Scissors,
  Check,
  ArrowLeft,
  ArrowRight,
  Mail,
  Phone,
  MapPin,
  Clock,
  CreditCard
} from 'lucide-react'
import { brandAPI } from '@/lib/api'
import toast from 'react-hot-toast'

interface BrandForm {
  // Step 1: Basic Info
  name: string
  subdomain: string
  description: string
  
  // Step 2: Contact Info
  email: string
  phone: string
  website: string
  
  // Step 3: Location
  address: string
  city: string
  state: string
  zipCode: string
  country: string
  
  // Step 4: Business Hours
  businessHours: {
    monday: { open: string; close: string; isOpen: boolean }
    tuesday: { open: string; close: string; isOpen: boolean }
    wednesday: { open: string; close: string; isOpen: boolean }
    thursday: { open: string; close: string; isOpen: boolean }
    friday: { open: string; close: string; isOpen: boolean }
    saturday: { open: string; close: string; isOpen: boolean }
    sunday: { open: string; close: string; isOpen: boolean }
  }
  
  // Step 5: Services
  addServices: boolean
  
  // Step 6: Staff
  addStaff: boolean
  
  // Step 7: Website Setup
  setupWebsite: boolean
  
  // Step 8: Payment Method
  addPaymentMethod: boolean
}

export default function BrandsPage() {
  const queryClient = useQueryClient()
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [currentStep, setCurrentStep] = useState(1)
  const [brandForm, setBrandForm] = useState<BrandForm>({
    // Step 1: Basic Info
    name: '',
    subdomain: '',
    description: '',
    
    // Step 2: Contact Info
    email: '',
    phone: '',
    website: '',
    
    // Step 3: Location
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'Bangladesh',
    
    // Step 4: Business Hours
    businessHours: {
      monday: { open: '09:00', close: '18:00', isOpen: true },
      tuesday: { open: '09:00', close: '18:00', isOpen: true },
      wednesday: { open: '09:00', close: '18:00', isOpen: true },
      thursday: { open: '09:00', close: '18:00', isOpen: true },
      friday: { open: '09:00', close: '18:00', isOpen: true },
      saturday: { open: '09:00', close: '17:00', isOpen: true },
      sunday: { open: '10:00', close: '16:00', isOpen: false }
    },
    
    // Step 5: Services
    addServices: false,
    
    // Step 6: Staff
    addStaff: false,
    
    // Step 7: Website Setup
    setupWebsite: false,
    
    // Step 8: Payment Method
    addPaymentMethod: false
  })

  // Fetch user brands
  const { data: brandsData, isLoading, error } = useQuery({
    queryKey: ['user-brands'],
    queryFn: () => brandAPI.getUserBrands(),
    retry: 1
  })

  // Debug logging
  console.log('🔍 Brands Page Debug:')
  console.log('brandsData:', brandsData)
  console.log('isLoading:', isLoading)
  console.log('error:', error)

  // Ensure brands is always an array and remove duplicates
  const rawBrands = Array.isArray(brandsData) ? brandsData : (Array.isArray(brandsData?.data) ? brandsData.data : [])
  
  // Remove duplicates based on ID
  const brands = rawBrands.filter((brand: any, index: number, self: any[]) => 
    index === self.findIndex((b: any) => b.id === brand.id)
  )

  console.log('rawBrands:', rawBrands)
  console.log('final brands:', brands)

  // Create brand mutation
  const createBrandMutation = useMutation({
    mutationFn: (data: BrandForm) => brandAPI.createBrand(data),
    onSuccess: () => {
      toast.success('Brand created successfully!')
      setIsCreateModalOpen(false)
      setBrandForm({
        name: '',
        subdomain: '',
        description: '',
        email: '',
        phone: '',
        website: '',
        address: '',
        city: '',
        state: '',
        zipCode: '',
        country: '',
        businessHours: {
          monday: { open: '09:00', close: '18:00', isOpen: true },
          tuesday: { open: '09:00', close: '18:00', isOpen: true },
          wednesday: { open: '09:00', close: '18:00', isOpen: true },
          thursday: { open: '09:00', close: '18:00', isOpen: true },
          friday: { open: '09:00', close: '18:00', isOpen: true },
          saturday: { open: '09:00', close: '18:00', isOpen: true },
          sunday: { open: '09:00', close: '18:00', isOpen: true },
        },
        addServices: false,
        addStaff: false,
        setupWebsite: false,
        addPaymentMethod: false,
      })
      queryClient.invalidateQueries({ queryKey: ['user-brands'] })
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to create brand')
    }
  })

  const handleBrandFormChange = (field: keyof BrandForm, value: string) => {
    setBrandForm(prev => {
      const newForm = { ...prev, [field]: value }
      console.log('Form updated:', newForm)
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

  const handleBusinessHoursChange = (day: string, field: 'open' | 'close' | 'isOpen', value: string | boolean) => {
    setBrandForm(prev => ({
      ...prev,
      businessHours: {
        ...prev.businessHours,
        [day]: {
          ...prev.businessHours[day as keyof typeof prev.businessHours],
          [field]: value
        }
      }
    }))
  }

  const nextStep = () => {
    if (currentStep < 8) {
      setCurrentStep(currentStep + 1)
    }
  }

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const resetForm = () => {
    setCurrentStep(1)
    setBrandForm({
      name: '',
      subdomain: '',
      description: '',
      email: '',
      phone: '',
      website: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'Bangladesh',
      businessHours: {
        monday: { open: '09:00', close: '18:00', isOpen: true },
        tuesday: { open: '09:00', close: '18:00', isOpen: true },
        wednesday: { open: '09:00', close: '18:00', isOpen: true },
        thursday: { open: '09:00', close: '18:00', isOpen: true },
        friday: { open: '09:00', close: '18:00', isOpen: true },
        saturday: { open: '09:00', close: '17:00', isOpen: true },
        sunday: { open: '10:00', close: '16:00', isOpen: false }
      },
      addServices: false,
      addStaff: false,
      setupWebsite: false,
      addPaymentMethod: false
    })
  }

  const handleCreateBrand = () => {
    if (!brandForm.name || !brandForm.subdomain) {
      toast.error('Please fill in all required fields')
      return
    }
    createBrandMutation.mutate(brandForm)
  }

  // Progress Indicator Component
  const ProgressIndicator = () => {
    const steps = [
      { number: 1, title: 'Basic Info', icon: Building2 },
      { number: 2, title: 'Contact Info', icon: Mail },
      { number: 3, title: 'Location', icon: MapPin },
      { number: 4, title: 'Business Hours', icon: Clock },
      { number: 5, title: 'Services', icon: Scissors },
      { number: 6, title: 'Staff', icon: Users },
      { number: 7, title: 'Website', icon: Globe },
      { number: 8, title: 'Payment', icon: CreditCard }
    ]

    return (
      <div className="flex items-center justify-between mb-8">
        {steps.map((step, index) => {
          const isCompleted = currentStep > step.number
          const isCurrent = currentStep === step.number
          const isPending = currentStep < step.number

          return (
            <div key={step.number} className="flex items-center">
              <div className="flex flex-col items-center">
                <div className={`
                  w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors
                  ${isCompleted ? 'bg-teal-500 border-teal-500 text-white' : 
                    isCurrent ? 'bg-blue-500 border-blue-500 text-white' : 
                    'bg-gray-200 border-gray-300 text-gray-500'}
                `}>
                  {isCompleted ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    <step.icon className="w-5 h-5" />
                  )}
                </div>
                <span className={`
                  text-xs mt-2 font-medium
                  ${isCompleted || isCurrent ? 'text-teal-600' : 'text-gray-500'}
                `}>
                  {step.title}
                </span>
              </div>
              {index < steps.length - 1 && (
                <div className={`
                  flex-1 h-0.5 mx-4 transition-colors
                  ${isCompleted ? 'bg-teal-500' : 'bg-gray-300'}
                `} />
              )}
            </div>
          )
        })}
      </div>
    )
  }

  // Step Components
  const Step1BasicInfo = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Basic Business Information</h3>
        <p className="text-sm text-gray-600 mb-6">Tell us about your business</p>
      </div>
      
      <div className="space-y-4">
        <div>
          <Label htmlFor="name">Business Name *</Label>
          <Input
            id="name"
            value={brandForm.name}
            onChange={(e) => handleBrandFormChange('name', e.target.value)}
            placeholder="Enter your business name"
            className="mt-1"
          />
        </div>
        
        <div>
          <Label htmlFor="subdomain">Subdomain *</Label>
          <Input
            id="subdomain"
            value={brandForm.subdomain}
            onChange={(e) => handleBrandFormChange('subdomain', e.target.value)}
            placeholder="business-name"
            className="mt-1"
          />
          <p className="text-sm text-gray-500 mt-1">
            Your booking URL will be: {brandForm.subdomain}.salonx.com
          </p>
        </div>
        
        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={brandForm.description}
            onChange={(e) => handleBrandFormChange('description', e.target.value)}
            placeholder="Describe your business"
            className="mt-1"
            rows={3}
          />
        </div>
      </div>
    </div>
  )

  const Step2ContactInfo = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h3>
        <p className="text-sm text-gray-600 mb-6">How can customers reach you?</p>
      </div>
      
      <div className="space-y-4">
        <div>
          <Label htmlFor="email">Business Email *</Label>
          <Input
            id="email"
            type="email"
            value={brandForm.email}
            onChange={(e) => handleBrandFormChange('email', e.target.value)}
            placeholder="business@example.com"
            className="mt-1"
          />
        </div>
        
        <div>
          <Label htmlFor="phone">Phone Number *</Label>
          <Input
            id="phone"
            type="tel"
            value={brandForm.phone}
            onChange={(e) => handleBrandFormChange('phone', e.target.value)}
            placeholder="+880 1234 567890"
            className="mt-1"
          />
        </div>
        
        <div>
          <Label htmlFor="website">Website (Optional)</Label>
          <Input
            id="website"
            type="url"
            value={brandForm.website}
            onChange={(e) => handleBrandFormChange('website', e.target.value)}
            placeholder="https://yourwebsite.com"
            className="mt-1"
          />
        </div>
      </div>
    </div>
  )

  const Step3Location = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Business Location</h3>
        <p className="text-sm text-gray-600 mb-6">Where is your business located?</p>
      </div>
      
      <div className="space-y-4">
        <div>
          <Label htmlFor="address">Street Address *</Label>
          <Input
            id="address"
            value={brandForm.address}
            onChange={(e) => handleBrandFormChange('address', e.target.value)}
            placeholder="123 Main Street"
            className="mt-1"
          />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="city">City *</Label>
            <Input
              id="city"
              value={brandForm.city}
              onChange={(e) => handleBrandFormChange('city', e.target.value)}
              placeholder="Dhaka"
              className="mt-1"
            />
          </div>
          
          <div>
            <Label htmlFor="state">State/Division *</Label>
            <Input
              id="state"
              value={brandForm.state}
              onChange={(e) => handleBrandFormChange('state', e.target.value)}
              placeholder="Dhaka"
              className="mt-1"
            />
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="zipCode">Postal Code *</Label>
            <Input
              id="zipCode"
              value={brandForm.zipCode}
              onChange={(e) => handleBrandFormChange('zipCode', e.target.value)}
              placeholder="1000"
              className="mt-1"
            />
          </div>
          
          <div>
            <Label htmlFor="country">Country *</Label>
            <Input
              id="country"
              value={brandForm.country}
              onChange={(e) => handleBrandFormChange('country', e.target.value)}
              placeholder="Bangladesh"
              className="mt-1"
            />
          </div>
        </div>
      </div>
    </div>
  )

  const Step4BusinessHours = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Business Hours</h3>
        <p className="text-sm text-gray-600 mb-6">When is your business open?</p>
      </div>
      
      <div className="space-y-4">
        {Object.entries(brandForm.businessHours).map(([day, hours]) => (
          <div key={day} className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg">
            <div className="w-20">
              <span className="text-sm font-medium text-gray-900 capitalize">{day}</span>
            </div>
            
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={hours.isOpen}
                onChange={(e) => handleBusinessHoursChange(day, 'isOpen', e.target.checked)}
                className="rounded border-gray-300"
              />
              <span className="text-sm text-gray-600">Open</span>
            </div>
            
            {hours.isOpen && (
              <div className="flex items-center space-x-2">
                <Input
                  type="time"
                  value={hours.open}
                  onChange={(e) => handleBusinessHoursChange(day, 'open', e.target.value)}
                  className="w-32"
                />
                <span className="text-sm text-gray-500">to</span>
                <Input
                  type="time"
                  value={hours.close}
                  onChange={(e) => handleBusinessHoursChange(day, 'close', e.target.value)}
                  className="w-32"
                />
              </div>
            )}
            
            {!hours.isOpen && (
              <span className="text-sm text-gray-500">Closed</span>
            )}
          </div>
        ))}
      </div>
    </div>
  )

  const Step5Services = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Services</h3>
        <p className="text-sm text-gray-600 mb-6">Set up your salon services and pricing</p>
      </div>
      
      <div className="space-y-4">
        <div className="p-6 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-md font-medium text-gray-900">Services Management</h4>
              <p className="text-sm text-gray-600 mt-1">
                Add haircuts, styling, coloring, and other salon services
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <Button 
                variant="outline" 
                onClick={() => {
                  setBrandForm(prev => ({ ...prev, addServices: false }))
                  nextStep()
                }}
              >
                Skip Now
              </Button>
              <Button 
                onClick={() => {
                  setBrandForm(prev => ({ ...prev, addServices: true }))
                  // Redirect to services page
                  window.open('/services', '_blank')
                  nextStep()
                }}
              >
                Add Services
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  const Step6Staff = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Invite Staff</h3>
        <p className="text-sm text-gray-600 mb-6">Invite your team members to join your salon</p>
      </div>
      
      <div className="space-y-4">
        <div className="p-6 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-md font-medium text-gray-900">Staff Management</h4>
              <p className="text-sm text-gray-600 mt-1">
                Invite stylists, receptionists, and other team members
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <Button 
                variant="outline" 
                onClick={() => {
                  setBrandForm(prev => ({ ...prev, addStaff: false }))
                  nextStep()
                }}
              >
                Skip Now
              </Button>
              <Button 
                onClick={() => {
                  setBrandForm(prev => ({ ...prev, addStaff: true }))
                  // Redirect to staff invitation page
                  window.open('/staff/invitation', '_blank')
                  nextStep()
                }}
              >
                Invite Staff
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  const Step7WebsiteSetup = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Website Setup</h3>
        <p className="text-sm text-gray-600 mb-6">Customize your salon's online presence</p>
      </div>
      
      <div className="space-y-4">
        <div className="p-6 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-md font-medium text-gray-900">Website Customization</h4>
              <p className="text-sm text-gray-600 mt-1">
                Set up your salon's branding, colors, and online booking page
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <Button 
                variant="outline" 
                onClick={() => {
                  setBrandForm(prev => ({ ...prev, setupWebsite: false }))
                  nextStep()
                }}
              >
                Skip Now
              </Button>
              <Button 
                onClick={() => {
                  setBrandForm(prev => ({ ...prev, setupWebsite: true }))
                  // Redirect to website setup page
                  window.open('/setup', '_blank')
                  nextStep()
                }}
              >
                Setup Website
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  const Step8PaymentMethod = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Payment Method</h3>
        <p className="text-sm text-gray-600 mb-6">Set up payment processing for payouts</p>
      </div>
      
      <div className="space-y-4">
        <div className="p-6 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-md font-medium text-gray-900">Payment Processing</h4>
              <p className="text-sm text-gray-600 mt-1">
                Connect your bank account or payment method for receiving payments
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <Button 
                variant="outline" 
                onClick={() => {
                  setBrandForm(prev => ({ ...prev, addPaymentMethod: false }))
                  handleCreateBrand()
                }}
              >
                Skip Now
              </Button>
              <Button 
                onClick={() => {
                  setBrandForm(prev => ({ ...prev, addPaymentMethod: true }))
                  // Redirect to payment setup page
                  window.open('/payments/setup', '_blank')
                  handleCreateBrand()
                }}
              >
                Add Payment Method
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Error Loading Brands</h2>
          <p className="text-gray-600 mb-4">Failed to load your brands. Please try again.</p>
          <Button onClick={() => window.location.reload()}>Retry</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">My Brands</h1>
              <p className="text-gray-600 mt-2">Manage your salon businesses</p>
            </div>
            
            <Dialog open={isCreateModalOpen} onOpenChange={(open) => {
              setIsCreateModalOpen(open)
              if (!open) {
                resetForm()
              }
            }}>
              <DialogTrigger asChild>
                <Button className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Create New Business
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create New Business</DialogTitle>
                </DialogHeader>
                
                <div className="space-y-6">
                  {/* Progress Indicator */}
                  <ProgressIndicator />
                  
                  {/* Step Content */}
                  <div className="min-h-[400px]">
                    {currentStep === 1 && <Step1BasicInfo />}
                    {currentStep === 2 && <Step2ContactInfo />}
                    {currentStep === 3 && <Step3Location />}
                    {currentStep === 4 && <Step4BusinessHours />}
                    {currentStep === 5 && <Step5Services />}
                    {currentStep === 6 && <Step6Staff />}
                    {currentStep === 7 && <Step7WebsiteSetup />}
                    {currentStep === 8 && <Step8PaymentMethod />}
                  </div>
                  
                  {/* Navigation Buttons */}
                  <div className="flex justify-between pt-6 border-t border-gray-200">
                    <Button 
                      variant="outline" 
                      onClick={prevStep}
                      disabled={currentStep === 1}
                      className="flex items-center gap-2"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    
                    <div className="flex space-x-2">
                      <Button 
                        variant="outline" 
                        onClick={() => {
                          setIsCreateModalOpen(false)
                          resetForm()
                        }}
                      >
                        Cancel
                      </Button>
                      
                      {currentStep < 8 ? (
                        <Button 
                          onClick={nextStep}
                          className="flex items-center gap-2"
                        >
                          Next
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Button 
                          onClick={handleCreateBrand}
                          disabled={createBrandMutation.isPending}
                          className="flex items-center gap-2"
                        >
                          {createBrandMutation.isPending ? 'Creating...' : 'Create Business'}
                          <Check className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Brands Grid */}
        {brands.length === 0 ? (
          <div className="text-center py-12">
            <Building2 className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No businesses yet</h3>
            <p className="mt-1 text-sm text-gray-500">
              Get started by creating your first business.
            </p>
            <div className="mt-6">
              <Button onClick={() => setIsCreateModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Business
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {brands.map((brand: any) => (
              <div key={brand.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-semibold text-gray-900">{brand.name}</h3>
                        {brand.role && (
                          <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                            brand.role.toLowerCase() === 'owner' ? 'bg-green-100 text-green-700' :
                            brand.role.toLowerCase() === 'admin' ? 'bg-blue-100 text-blue-700' :
                            brand.role.toLowerCase() === 'manager' ? 'bg-purple-100 text-purple-700' :
                            brand.role.toLowerCase() === 'staff' ? 'bg-orange-100 text-orange-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {brand.role}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500">{brand.subdomain}.salonx.com</p>
                    </div>
                  </div>
                  
                  <div className="flex space-x-1">
                    <Button variant="ghost" size="sm">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                
                {brand.description && (
                  <p className="text-sm text-gray-600 mt-3">{brand.description}</p>
                )}
                
                <div className="mt-4 flex items-center space-x-4 text-sm text-gray-500">
                  <div className="flex items-center">
                    <Globe className="h-4 w-4 mr-1" />
                    <span>Public Booking</span>
                  </div>
                  <div className="flex items-center">
                    <Users className="h-4 w-4 mr-1" />
                    <span>Staff Management</span>
                  </div>
                </div>
                
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <Button variant="outline" size="sm" className="w-full">
                    Manage Business
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
