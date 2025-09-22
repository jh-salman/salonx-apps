'use client'

import { useState } from 'react'
import { brandAPI } from '@/lib/api'
import { toast } from 'react-hot-toast'

export default function TestCreateBusiness() {
  const [formData, setFormData] = useState({
    name: '',
    subdomain: '',
    description: ''
  })
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.name || !formData.subdomain) {
      toast.error('Please fill in all required fields')
      return
    }

    setIsLoading(true)
    
    try {
      console.log('Creating brand with data:', formData)
      console.log('Access token:', typeof window !== 'undefined' ? localStorage.getItem('accessToken') : 'N/A')
      
      const response = await brandAPI.createBrand(formData)
      console.log('Brand creation response:', response)
      
      toast.success('Business created successfully!')
      setFormData({ name: '', subdomain: '', description: '' })
    } catch (error: any) {
      console.error('Brand creation error:', error)
      toast.error(error.response?.data?.error || 'Failed to create business')
    } finally {
      setIsLoading(false)
    }
  }

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value
    setFormData(prev => ({
      ...prev,
      name,
      subdomain: name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')
    }))
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-md mx-auto bg-white rounded-lg shadow-md p-6">
        <h1 className="text-2xl font-bold text-center mb-6">Test Create Business</h1>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Business Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={handleNameChange}
              placeholder="e.g., Bella Hair Studio"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Subdomain *
            </label>
            <div className="flex items-center">
              <input
                type="text"
                value={formData.subdomain}
                onChange={(e) => setFormData(prev => ({ ...prev, subdomain: e.target.value }))}
                placeholder="bella-hair-studio"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
              <span className="ml-2 text-sm text-gray-500">.salonx.com</span>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description (Optional)
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Tell us about your salon..."
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <button
            type="submit"
            disabled={isLoading || !formData.name || !formData.subdomain}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Creating...' : 'Create Business'}
          </button>
        </form>
        
        <div className="mt-6 p-4 bg-gray-100 rounded-md">
          <h3 className="font-medium mb-2">Debug Info:</h3>
          <p className="text-sm text-gray-600">
            Access Token: {typeof window !== 'undefined' && localStorage.getItem('accessToken') ? 'Present' : 'Missing'}
          </p>
          <p className="text-sm text-gray-600">
            API Base URL: {process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}
          </p>
        </div>
      </div>
    </div>
  )
}
