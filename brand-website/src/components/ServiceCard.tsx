import React from 'react'

interface Service {
  id: string
  name: string
  durationMin: number
  priceCents: number
  category: {
    name: string
    color?: string
  }
}

interface ServiceCardProps {
  service: Service
  theme: string
}

const ServiceCard: React.FC<ServiceCardProps> = ({ service, theme }) => {
  const formatPrice = (cents: number) => {
    return `$${(cents / 100).toFixed(2)}`
  }

  const formatDuration = (minutes: number) => {
    if (minutes < 60) {
      return `${minutes} min`
    }
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60
    if (remainingMinutes === 0) {
      return `${hours}h`
    }
    return `${hours}h ${remainingMinutes}m`
  }

  const getThemeClasses = () => {
    const isDark = theme === 'DARK'
    return {
      card: isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200',
      text: isDark ? 'text-white' : 'text-gray-900',
      'text-muted': isDark ? 'text-gray-300' : 'text-gray-600',
      'text-accent': isDark ? 'text-blue-400' : 'text-blue-600',
      button: `bg-[var(--brand-primary)] hover:bg-[var(--brand-secondary)] text-white`
    }
  }

  const classes = getThemeClasses()

  return (
    <div className={`p-6 rounded-lg border ${classes.card} hover:shadow-lg transition-shadow duration-200`}>
      <div className="flex justify-between items-start mb-4">
        <h4 className={`text-lg font-semibold ${classes.text}`}>
          {service.name}
        </h4>
        <span className={`text-sm font-medium ${classes['text-accent']}`}>
          {formatPrice(service.priceCents)}
        </span>
      </div>
      
      <div className="flex items-center justify-between mb-4">
        <span className={`text-sm ${classes['text-muted']}`}>
          Duration: {formatDuration(service.durationMin)}
        </span>
        {service.category && (
          <span 
            className="px-2 py-1 rounded-full text-xs font-medium text-white"
            style={{ backgroundColor: service.category.color || 'var(--brand-primary)' }}
          >
            {service.category.name}
          </span>
        )}
      </div>
      
      <button className={`w-full py-2 px-4 rounded-md font-medium transition-colors duration-200 ${classes.button}`}>
        Book Now
      </button>
    </div>
  )
}

export default ServiceCard
