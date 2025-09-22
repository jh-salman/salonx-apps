import React from 'react'

interface Brand {
  name: string
  contact: {
    email?: string
    phone?: string
    address?: string
    city?: string
    state?: string
    country?: string
    zipCode?: string
  }
  social: {
    website?: string
    facebook?: string
    instagram?: string
    twitter?: string
  }
}

interface ContactInfoProps {
  brand: Brand
  theme: string
}

const ContactInfo: React.FC<ContactInfoProps> = ({ brand, theme }) => {
  const getThemeClasses = () => {
    const isDark = theme === 'DARK'
    return {
      card: isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200',
      text: isDark ? 'text-white' : 'text-gray-900',
      'text-muted': isDark ? 'text-gray-300' : 'text-gray-600',
      'text-accent': isDark ? 'text-blue-400' : 'text-blue-600'
    }
  }

  const classes = getThemeClasses()

  const formatAddress = () => {
    const { address, city, state, country, zipCode } = brand.contact
    const parts = [address, city, state, zipCode, country].filter(Boolean)
    return parts.join(', ')
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Contact Information */}
      <div className={`p-6 rounded-lg border ${classes.card}`}>
        <div className="flex items-center mb-4">
          <div className="w-10 h-10 bg-[var(--brand-primary)] rounded-full flex items-center justify-center mr-3">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h4 className={`font-semibold ${classes.text}`}>Email</h4>
        </div>
        {brand.contact.email ? (
          <a 
            href={`mailto:${brand.contact.email}`}
            className={`${classes['text-accent']} hover:underline`}
          >
            {brand.contact.email}
          </a>
        ) : (
          <p className={classes['text-muted']}>Not provided</p>
        )}
      </div>

      <div className={`p-6 rounded-lg border ${classes.card}`}>
        <div className="flex items-center mb-4">
          <div className="w-10 h-10 bg-[var(--brand-primary)] rounded-full flex items-center justify-center mr-3">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
            </svg>
          </div>
          <h4 className={`font-semibold ${classes.text}`}>Phone</h4>
        </div>
        {brand.contact.phone ? (
          <a 
            href={`tel:${brand.contact.phone}`}
            className={`${classes['text-accent']} hover:underline`}
          >
            {brand.contact.phone}
          </a>
        ) : (
          <p className={classes['text-muted']}>Not provided</p>
        )}
      </div>

      <div className={`p-6 rounded-lg border ${classes.card}`}>
        <div className="flex items-center mb-4">
          <div className="w-10 h-10 bg-[var(--brand-primary)] rounded-full flex items-center justify-center mr-3">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <h4 className={`font-semibold ${classes.text}`}>Address</h4>
        </div>
        {formatAddress() ? (
          <p className={classes['text-muted']}>{formatAddress()}</p>
        ) : (
          <p className={classes['text-muted']}>Not provided</p>
        )}
      </div>

      {/* Social Media */}
      {(brand.social.website || brand.social.facebook || brand.social.instagram || brand.social.twitter) && (
        <div className="md:col-span-3">
          <h4 className={`text-lg font-semibold ${classes.text} mb-4`}>Follow Us</h4>
          <div className="flex space-x-4">
            {brand.social.website && (
              <a 
                href={brand.social.website}
                target="_blank"
                rel="noopener noreferrer"
                className={`p-3 rounded-full bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-secondary)] transition-colors duration-200`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9v-9m0-9v9" />
                </svg>
              </a>
            )}
            
            {brand.social.facebook && (
              <a 
                href={brand.social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className={`p-3 rounded-full bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-secondary)] transition-colors duration-200`}
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </a>
            )}
            
            {brand.social.instagram && (
              <a 
                href={brand.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className={`p-3 rounded-full bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-secondary)] transition-colors duration-200`}
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 6.62 5.367 11.987 11.988 11.987s11.987-5.367 11.987-11.987C24.014 5.367 18.647.001 12.017.001zM8.449 16.988c-1.297 0-2.448-.49-3.323-1.297C4.198 14.895 3.708 13.744 3.708 12.447s.49-2.448 1.297-3.323c.875-.807 2.026-1.297 3.323-1.297s2.448.49 3.323 1.297c.807.875 1.297 2.026 1.297 3.323s-.49 2.448-1.297 3.323c-.875.807-2.026 1.297-3.323 1.297zm7.718-1.297c-.875.807-2.026 1.297-3.323 1.297s-2.448-.49-3.323-1.297c-.807-.875-1.297-2.026-1.297-3.323s.49-2.448 1.297-3.323c.875-.807 2.026-1.297 3.323-1.297s2.448.49 3.323 1.297c.807.875 1.297 2.026 1.297 3.323s-.49 2.448-1.297 3.323z"/>
                </svg>
              </a>
            )}
            
            {brand.social.twitter && (
              <a 
                href={brand.social.twitter}
                target="_blank"
                rel="noopener noreferrer"
                className={`p-3 rounded-full bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-secondary)] transition-colors duration-200`}
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                </svg>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default ContactInfo
