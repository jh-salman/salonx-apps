'use client'

import { useRouter, usePathname } from 'next/navigation'
import { 
  LayoutDashboard,
  Calendar,
  Users,
  UserCheck,
  Scissors,
  CreditCard,
  BarChart3,
  Settings,
  Bell,
  MessageSquare,
  Clock,
  List,
  Globe,
  Shield,
  Building2,
  Plus,
  Share,
  Coins,
  DollarSign,
  Gift,
  Target
} from 'lucide-react'

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Calendar', href: '/calendar', icon: Calendar },
  { name: 'Appointments', href: '/appointments', icon: Calendar },
  { name: 'Clients', href: '/clients', icon: Users },
  { name: 'Staff', href: '/staff', icon: UserCheck },
  { name: 'Services', href: '/services', icon: Scissors },
  { name: 'Payments', href: '/payments', icon: CreditCard },
  { name: 'Analytics', href: '/analytics', icon: BarChart3 },
  { name: 'Waitlist', href: '/waitlist', icon: Clock },
  { name: 'Holds', href: '/holds', icon: List },
  { name: 'Marketing', href: '/marketing', icon: MessageSquare },
  { name: 'Reminders', href: '/reminders', icon: Bell },
  { name: 'Public Booking', href: '/public-booking', icon: Globe },
  { name: 'Brands', href: '/brands', icon: Building2 },
  { name: 'Settings', href: '/settings', icon: Settings },
]

// MLM Navigation Section
const mlmNavigation = [
  { name: 'MLM Dashboard', href: '/mlm', icon: Target },
  { name: 'My Network', href: '/mlm/referrals', icon: Share },
  { name: 'Token Wallet', href: '/mlm/tokens', icon: Coins },
  { name: 'Commissions', href: '/mlm/commissions', icon: DollarSign },
  { name: 'Rewards Store', href: '/mlm/rewards', icon: Gift },
]

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const router = useRouter()
  const pathname = usePathname()

  const handleNavigation = (href: string) => {
    router.push(href)
    onClose()
  }

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-gray-600 bg-opacity-75 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out
        lg:relative lg:translate-x-0 lg:shadow-none
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-center h-16 px-4 border-b border-gray-200">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Scissors className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">SalonX</span>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-4 overflow-y-auto">
            {/* Main Navigation */}
            <div className="space-y-2">
              {navigation.map((item) => {
                const isActive = pathname === item.href
                return (
                  <button
                    key={item.name}
                    onClick={() => handleNavigation(item.href)}
                    className={`
                      w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors
                      ${isActive
                        ? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700'
                        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                      }
                    `}
                  >
                    <item.icon className="mr-3 h-5 w-5" />
                    {item.name}
                  </button>
                )
              })}
            </div>

            {/* MLM Section */}
            <div className="pt-4 border-t border-gray-200">
              <h3 className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                MLM Network
              </h3>
              <div className="space-y-2">
                {mlmNavigation.map((item) => {
                  const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
                  return (
                    <button
                      key={item.name}
                      onClick={() => handleNavigation(item.href)}
                      className={`
                        w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors
                        ${isActive
                          ? 'bg-gradient-to-r from-yellow-100 to-green-100 text-green-700 border-r-2 border-green-700'
                          : 'text-gray-600 hover:bg-gradient-to-r hover:from-yellow-50 hover:to-green-50 hover:text-gray-900'
                        }
                      `}
                    >
                      <item.icon className={`mr-3 h-5 w-5 ${isActive ? 'text-green-600' : ''}`} />
                      {item.name}
                    </button>
                  )
                })}
              </div>
            </div>
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-gray-200">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                <Shield className="w-4 h-4 text-green-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  Premium Plan
                </p>
                <p className="text-xs text-gray-500 truncate">
                  Active until Feb 15, 2024
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
