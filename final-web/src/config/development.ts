// Development configuration
export const developmentConfig = {
  // Suppress React DevTools warning in development
  suppressReactDevToolsWarning: process.env.NODE_ENV === 'development',
  
  // Enable console logging in development
  enableConsoleLogging: process.env.NODE_ENV === 'development',
  
  // Enable debug mode
  debugMode: process.env.NODE_ENV === 'development',
}

// Suppress React DevTools warning
if (typeof window !== 'undefined' && developmentConfig.suppressReactDevToolsWarning) {
  // Override console.warn to filter out React DevTools warning
  const originalWarn = console.warn
  console.warn = (...args) => {
    const message = args[0]
    if (typeof message === 'string' && message.includes('Download the React DevTools')) {
      return // Suppress this specific warning
    }
    originalWarn.apply(console, args)
  }
}



