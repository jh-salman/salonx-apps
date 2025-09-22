'use client'

import Layout from '@/components/layout/Layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle, ArrowRight, Users, Scissors, Calendar, DollarSign } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function GetStartedPage() {
  const router = useRouter()

  const steps = [
    {
      title: 'Complete Your Profile',
      description: 'Add your salon information, contact details, and business hours',
      icon: Users,
      completed: false,
      action: () => router.push('/setup')
    },
    {
      title: 'Add Your Services',
      description: 'Create service categories and add pricing for each service',
      icon: Scissors,
      completed: false,
      action: () => router.push('/services')
    },
    {
      title: 'Invite Your Staff',
      description: 'Add team members and assign roles and permissions',
      icon: Users,
      completed: false,
      action: () => router.push('/staff')
    },
    {
      title: 'Set Up Appointments',
      description: 'Configure your calendar and appointment settings',
      icon: Calendar,
      completed: false,
      action: () => router.push('/appointments')
    },
    {
      title: 'Configure Payments',
      description: 'Set up payment methods and pricing for your services',
      icon: DollarSign,
      completed: false,
      action: () => router.push('/payments')
    }
  ]

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Welcome to SalonX!</h1>
          <p className="text-xl text-gray-600 mb-8">
            Let's get your salon set up and running in just a few steps.
          </p>
        </div>

        {/* Progress Steps */}
        <div className="space-y-6">
          {steps.map((step, index) => (
            <Card key={index} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-center space-x-4">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                    step.completed ? 'bg-green-100' : 'bg-blue-100'
                  }`}>
                    {step.completed ? (
                      <CheckCircle className="h-6 w-6 text-green-600" />
                    ) : (
                      <step.icon className="h-6 w-6 text-blue-600" />
                    )}
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-xl">{step.title}</CardTitle>
                    <p className="text-gray-600 mt-1">{step.description}</p>
                  </div>
                  <Button onClick={step.action} className="flex items-center space-x-2">
                    <span>{step.completed ? 'Review' : 'Start'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>

        {/* Skip Setup */}
        <div className="text-center">
          <Button 
            variant="outline" 
            onClick={() => router.push('/dashboard')}
            className="text-gray-600"
          >
            Skip setup and go to dashboard
          </Button>
        </div>
      </div>
    </Layout>
  )
}