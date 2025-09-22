# SalonX Web Application

A comprehensive salon management web application built with Next.js, React, and TypeScript.

## Features

### 🔐 Authentication
- User registration and login
- JWT-based authentication
- OTP verification system
- Password reset functionality

### 📊 Dashboard
- Real-time analytics and metrics
- Revenue tracking
- Appointment statistics
- Staff performance metrics
- Service popularity charts

### 📅 Appointment Management
- Create, edit, and delete appointments
- Real-time appointment status updates
- Client and staff assignment
- Service selection with automatic duration calculation
- Reminder settings (SMS/Email)

### 👥 Client Management
- Client profiles and contact information
- Appointment history
- Notes and preferences
- Search and filter functionality

### 👨‍💼 Staff Management
- Staff profiles and roles
- Specialties and skills
- Hourly rates and commission tracking
- Performance metrics

### 🛍️ Service Management
- Service catalog with pricing
- Duration and category management
- Consultation requirements
- Active/inactive status

### 💳 Payment Processing
- Payment tracking
- Multiple payment methods (Stripe, Cash, Swipe)
- Revenue analytics
- Payment history

### 📈 Analytics & Reporting
- Revenue trends and forecasts
- Staff performance reports
- Service popularity analysis
- Client retention metrics

### 🎯 Advanced Features
- **Hold System**: Temporary slot reservations
- **Waitlist Management**: Client waitlist with auto-matching
- **Reminder System**: Automated SMS/Email reminders
- **Marketing Campaigns**: Email and SMS marketing tools
- **Public Booking**: Online booking for clients
- **Real-time Updates**: Socket.IO integration

## Technology Stack

- **Frontend**: Next.js 14, React 18, TypeScript
- **Styling**: Tailwind CSS, Radix UI components
- **State Management**: Zustand with persistence
- **Data Fetching**: TanStack Query (React Query)
- **Forms**: React Hook Form with Zod validation
- **Charts**: Recharts
- **Icons**: Lucide React
- **Notifications**: React Hot Toast
- **Real-time**: Socket.IO Client

## Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- SalonX API running on localhost:3001

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env.local
```

3. Update environment variables:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── app/                    # Next.js app router pages
│   ├── dashboard/         # Dashboard page
│   ├── appointments/      # Appointment management
│   ├── clients/          # Client management
│   ├── staff/            # Staff management
│   ├── services/         # Service management
│   ├── analytics/        # Analytics and reports
│   ├── payments/         # Payment management
│   ├── waitlist/         # Waitlist management
│   ├── holds/            # Hold system
│   ├── marketing/        # Marketing campaigns
│   ├── reminders/        # Reminder settings
│   ├── public-booking/   # Public booking settings
│   ├── settings/         # User settings
│   ├── profile/          # User profile
│   ├── login/            # Login page
│   └── register/         # Registration page
├── components/           # Reusable components
│   ├── auth/            # Authentication components
│   ├── dashboard/       # Dashboard components
│   ├── appointments/    # Appointment components
│   ├── layout/          # Layout components
│   └── ui/              # UI components
├── lib/                 # Utility libraries
│   ├── api.ts          # API client
│   └── utils.ts        # Utility functions
├── store/              # State management
│   └── auth.ts         # Authentication store
└── types/              # TypeScript type definitions
```

## API Integration

The web application integrates with the SalonX API through a comprehensive API client (`src/lib/api.ts`) that includes:

- **Authentication**: Login, register, OTP verification
- **User Management**: Profile management
- **Tenant Management**: Salon settings
- **Staff Management**: CRUD operations
- **Service Management**: Service catalog
- **Client Management**: Client profiles
- **Appointment Management**: Full appointment lifecycle
- **Payment Processing**: Payment tracking
- **Analytics**: Dashboard metrics
- **Marketing**: Campaign management
- **Public Booking**: Online booking system

## Key Features

### Real-time Updates
- Socket.IO integration for live updates
- Real-time appointment status changes
- Live notification system

### Responsive Design
- Mobile-first approach
- Responsive grid layouts
- Touch-friendly interfaces

### Performance
- Server-side rendering with Next.js
- Optimized bundle size
- Lazy loading components
- Efficient state management

### Security
- JWT token management
- Automatic token refresh
- Secure API communication
- Input validation with Zod

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run type-check` - Run TypeScript checks

### Code Quality

- TypeScript for type safety
- ESLint for code linting
- Prettier for code formatting
- Husky for git hooks

## Deployment

The application can be deployed to:
- Vercel (recommended for Next.js)
- Netlify
- AWS Amplify
- Any Node.js hosting platform

### Environment Variables

Required environment variables:
- `NEXT_PUBLIC_API_URL` - API base URL
- `NEXT_PUBLIC_SOCKET_URL` - Socket.IO server URL (optional)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is part of the SalonX platform and is proprietary software.

## Support

For support and questions, please contact the development team.



