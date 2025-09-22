'use client'

import React, { useState, useEffect } from 'react'
import ServiceCard from '@/components/ServiceCard'
import BookingForm from '@/components/BookingForm'
import ContactInfo from '@/components/ContactInfo'

interface Brand {
  name: string
  description?: string
  logo?: string
  theme: string
  fontFamily: string
  colors: any
  contact: any
  social: any
}

interface Service {
  id: string
  name: string
  durationMin: number
  priceCents: number
  category: any
}

export default function BrandHomePage() {
  const [brand, setBrand] = useState<Brand | null>(null)
  const [services, setServices] = useState<Service[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchBrandData = async () => {
      try {
        const response = await fetch('/api/brand-website')
        const data = await response.json()
        
        if (data.success) {
          setBrand(data.data.brand)
          setServices(data.data.services)
          setCategories(data.data.categories)
          
          // Apply brand theme
          applyBrandTheme(data.data.brand)
        }
      } catch (error) {
        console.error('Failed to fetch brand data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchBrandData()
  }, [])

  const applyBrandTheme = (brand: Brand) => {
    const root = document.documentElement
    
    // Apply brand colors as CSS variables
    if (brand.colors) {
      root.style.setProperty('--brand-primary', brand.colors.primary)
      root.style.setProperty('--brand-secondary', brand.colors.secondary)
      root.style.setProperty('--brand-accent', brand.colors.accent)
      root.style.setProperty('--brand-background', brand.colors.background)
      root.style.setProperty('--brand-surface', brand.colors.surface)
      root.style.setProperty('--brand-text-primary', brand.colors.textPrimary)
      root.style.setProperty('--brand-text-secondary', brand.colors.textSecondary)
      root.style.setProperty('--brand-text-muted', brand.colors.textMuted)
    }
    
    // Apply font family
    if (brand.fontFamily) {
      root.style.setProperty('--brand-font-family', brand.fontFamily)
    }
  }

  const getThemeClasses = () => {
    if (!brand) return {}
    
    const isDark = brand.theme === 'DARK'
    return {
      container: isDark ? 'bg-gray-900' : 'bg-white',
      text: isDark ? 'text-white' : 'text-gray-900',
      'text-muted': isDark ? 'text-gray-300' : 'text-gray-600',
      card: isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200',
      button: `bg-[var(--brand-primary)] hover:bg-[var(--brand-secondary)] text-white`,
      border: isDark ? 'border-gray-700' : 'border-gray-200'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!brand) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Brand Not Found</h1>
          <p className="text-gray-600">The requested brand website is not available.</p>
        </div>
      </div>
    )
  }

  const classes = getThemeClasses()

  return (
    <div className={`min-h-screen ${classes.container}`} style={{ fontFamily: 'var(--brand-font-family, Inter)' }}>
      {/* Header */}
      <header className={`border-b ${classes.border}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              {brand.logo && (
                <img src={brand.logo} alt={brand.name} className="h-8 w-auto mr-3" />
              )}
              <h1 className={`text-xl font-bold ${classes.text}`}>
                {brand.name}
              </h1>
            </div>
            
            <nav className="flex items-center space-x-4">
              <a href="#services" className={`text-sm ${classes['text-muted']} hover:${classes.text}`}>
                Services
              </a>
              <a href="#contact" className={`text-sm ${classes['text-muted']} hover:${classes.text}`}>
                Contact
              </a>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className={`text-4xl font-bold ${classes.text} mb-4`}>
            Welcome to {brand.name}
          </h2>
          {brand.description && (
            <p className={`text-xl ${classes['text-muted']} mb-8`}>
              {brand.description}
            </p>
          )}
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h3 className={`text-3xl font-bold text-center ${classes.text} mb-8`}>
            Our Services
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service) => (
              <ServiceCard key={service.id} service={service} theme={brand.theme} />
            ))}
          </div>
        </div>
      </section>

      {/* Booking Section */}
      <section className="py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h3 className={`text-3xl font-bold text-center ${classes.text} mb-8`}>
            Book an Appointment
          </h3>
          
          <BookingForm services={services} theme={brand.theme} />
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h3 className={`text-3xl font-bold text-center ${classes.text} mb-8`}>
            Contact Us
          </h3>
          
          <ContactInfo brand={brand} theme={brand.theme} />
        </div>
      </section>

      {/* Footer */}
      <footer className={`border-t ${classes.border} mt-16`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <p className={classes['text-muted']}>
              © 2024 {brand.name}. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
