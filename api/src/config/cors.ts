import cors from 'cors'

// CORS configuration for both web and mobile apps
export const corsOptions = {
  origin: function (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true)
    
    // Define allowed origins
    const allowedOrigins = [
      'http://localhost:3000',    // Next.js dev server
      'http://localhost:3001',    // Alternative dev port
      'http://localhost:3002',    // Next.js dev server (port 3002)
      'https://salonx.app',       // Production domain
      'https://www.salonx.app',   // Production www domain
      'https://admin.salonx.app', // Admin subdomain
      'https://app.salonx.app',   // App subdomain
      'exp://localhost:19000',   // Expo dev server
      'exp://192.168.1.100:19000', // Expo dev server (local network)
      'exp://192.168.1.101:19000', // Expo dev server (alternative IP)
    ]
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  },
  credentials: true, // Allow cookies to be sent
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'X-CSRF-Token', // CSRF protection header
    'X-Platform',   // Mobile platform detection
    'X-Expo-Client', // Expo client detection
    'Cache-Control'
  ],
  exposedHeaders: ['Set-Cookie'], // Expose Set-Cookie header to client
  optionsSuccessStatus: 200 // For legacy browser support
}

export default cors(corsOptions)
