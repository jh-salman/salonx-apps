import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting comprehensive database seeding...')

  // Create a tenant
  const tenant = await prisma.tenant.create({
    data: {
      name: 'SalonX Demo',
      plan: 'premium',
      domain: 'demo.salonx.com',
      timezone: 'Asia/Dhaka',
      businessHours: {
        monday: ['10:00-20:00'],
        tuesday: ['10:00-20:00'],
        wednesday: ['10:00-20:00'],
        thursday: ['10:00-20:00'],
        friday: ['10:00-20:00'],
        saturday: ['12:00-18:00'],
        sunday: ['12:00-18:00']
      },
      policies: {
        cancellation: '24h notice required',
        deposit: '50% for premium services',
        noShow: 'Full charge after 2 no-shows'
      }
    }
  })

  console.log('✅ Created tenant:', tenant.name)

  // Create users
  const hashedPassword = await bcrypt.hash('password123', 12)
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@salonx.com',
      passwordHash: hashedPassword,
      firstName: 'SalonX',
      lastName: 'Admin',
      phone: '+8801711000000',
      emailVerified: true,
      phoneVerified: true,
      mfaEnabled: false
    }
  })

  const staffUser = await prisma.user.create({
    data: {
      email: 'staff@salonx.com',
      passwordHash: hashedPassword,
      firstName: 'Jane',
      lastName: 'Smith',
      phone: '+8801711000001',
      emailVerified: true,
      phoneVerified: true,
      mfaEnabled: false
    }
  })

  console.log('✅ Created users')

  // Create user-tenant memberships
  const adminMembership = await prisma.userTenant.create({
    data: {
      userId: adminUser.id,
      tenantId: tenant.id,
      role: 'Owner',
      isDefault: true
    }
  })

  const staffMembership = await prisma.userTenant.create({
    data: {
      userId: staffUser.id,
      tenantId: tenant.id,
      role: 'Staff',
      isDefault: false
    }
  })

  console.log('✅ Created user memberships')

  // Create devices
  const adminDevice = await prisma.device.create({
    data: {
      userId: adminUser.id,
      name: 'Admin Desktop',
      platform: 'macos',
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      lastUsed: new Date()
    }
  })

  const staffDevice = await prisma.device.create({
    data: {
      userId: staffUser.id,
      name: 'Staff Mobile',
      platform: 'ios',
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0)',
      lastUsed: new Date()
    }
  })

  console.log('✅ Created devices')

  // Create user sessions
  await prisma.userSession.createMany({
    data: [
      {
        userId: adminUser.id,
        deviceId: adminDevice.id,
        token: 'admin-session-token-001',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        isActive: true
      },
      {
        userId: staffUser.id,
        deviceId: staffDevice.id,
        token: 'staff-session-token-002',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        isActive: true
      }
    ]
  })

  console.log('✅ Created user sessions')

  // Create OTP records
  await prisma.otpRecord.createMany({
    data: [
      {
        tenantId: tenant.id,
        phone: '+8801711000000',
        otp: '123456',
        type: 'phone_verification',
        expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes
        used: false
      },
      {
        tenantId: tenant.id,
        email: 'admin@salonx.com',
        otp: '789012',
        type: 'email_verification',
        expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes
        used: true
      }
    ]
  })

  console.log('✅ Created OTP records')

  // Create service categories
  const hairCategory = await prisma.serviceCategory.create({
    data: {
      tenantId: tenant.id,
      name: 'Hair Services',
      color: '#FF6B6B',
      icon: 'scissors',
      sort: 1
    }
  })

  const nailCategory = await prisma.serviceCategory.create({
    data: {
      tenantId: tenant.id,
      name: 'Nail Services',
      color: '#4ECDC4',
      icon: 'nail-polish',
      sort: 2
    }
  })

  const facialCategory = await prisma.serviceCategory.create({
    data: {
      tenantId: tenant.id,
      name: 'Facial & Skincare',
      color: '#45B7D1',
      icon: 'spa',
      sort: 3
    }
  })

  console.log('✅ Created service categories')

  // Create services
  const haircutService = await prisma.service.create({
    data: {
      tenantId: tenant.id,
      categoryId: hairCategory.id,
      name: 'Premium Haircut',
      durationMin: 60,
      priceCents: 2500,
      depositRequired: true,
      depositCents: 1000,
      active: true
    }
  })

  const hairColorService = await prisma.service.create({
    data: {
      tenantId: tenant.id,
      categoryId: hairCategory.id,
      name: 'Hair Color & Highlights',
      durationMin: 180,
      priceCents: 8000,
      depositRequired: true,
      depositCents: 3000,
      active: true
    }
  })

  const manicureService = await prisma.service.create({
    data: {
      tenantId: tenant.id,
      categoryId: nailCategory.id,
      name: 'Manicure & Pedicure',
      durationMin: 90,
      priceCents: 3500,
      depositRequired: false,
      active: true
    }
  })

  const facialService = await prisma.service.create({
    data: {
      tenantId: tenant.id,
      categoryId: facialCategory.id,
      name: 'Deep Cleansing Facial',
      durationMin: 75,
      priceCents: 4500,
      depositRequired: true,
      depositCents: 1500,
      active: true
    }
  })

  console.log('✅ Created services')

  // Create staff
  const adminStaff = await prisma.staff.create({
    data: {
      tenantId: tenant.id,
      userId: adminUser.id,
      name: 'SalonX Admin',
      role: 'Owner',
      commissionEnabled: true,
      commissionRate: 0.15,
      status: 'active',
      workHours: {
        monday: ['10:00-18:00'],
        tuesday: ['10:00-18:00'],
        wednesday: ['10:00-18:00'],
        thursday: ['10:00-18:00'],
        friday: ['10:00-18:00'],
        saturday: ['12:00-16:00']
      },
      breaks: {
        monday: ['13:30-14:00'],
        tuesday: ['13:30-14:00'],
        wednesday: ['13:30-14:00'],
        thursday: ['13:30-14:00'],
        friday: ['13:30-14:00']
      }
    }
  })

  const staffMember = await prisma.staff.create({
    data: {
      tenantId: tenant.id,
      userId: staffUser.id,
      name: 'Jane Smith',
      role: 'Staff',
      commissionEnabled: true,
      commissionRate: 0.10,
      status: 'active',
      workHours: {
        monday: ['09:00-17:00'],
        tuesday: ['09:00-17:00'],
        wednesday: ['09:00-17:00'],
        thursday: ['09:00-17:00'],
        friday: ['09:00-17:00']
      },
      breaks: {
        monday: ['12:00-13:00'],
        tuesday: ['12:00-13:00'],
        wednesday: ['12:00-13:00'],
        thursday: ['12:00-13:00'],
        friday: ['12:00-13:00']
      }
    }
  })

  console.log('✅ Created staff members')

  // Create service-staff assignments
  await prisma.serviceStaff.createMany({
    data: [
      { serviceId: haircutService.id, staffId: adminStaff.id },
      { serviceId: hairColorService.id, staffId: adminStaff.id },
      { serviceId: manicureService.id, staffId: staffMember.id },
      { serviceId: facialService.id, staffId: staffMember.id }
    ]
  })

  console.log('✅ Created service-staff assignments')

  // Create sample clients
  const client1 = await prisma.client.create({
    data: {
      tenantId: tenant.id,
      name: 'John Doe',
      email: 'john.doe@example.com',
      phone: '+8801999000000',
      loyaltyBalance: 150,
      notes: 'Prefers morning appointments, allergic to certain hair products'
    }
  })

  const client2 = await prisma.client.create({
    data: {
      tenantId: tenant.id,
      name: 'Sarah Ahmed',
      email: 'sarah.ahmed@example.com',
      phone: '+8801999000001',
      loyaltyBalance: 75,
      notes: 'Regular customer, loves nail art designs'
    }
  })

  const client3 = await prisma.client.create({
    data: {
      tenantId: tenant.id,
      name: 'Mike Johnson',
      email: 'mike.johnson@example.com',
      phone: '+8801999000002',
      loyaltyBalance: 200,
      notes: 'VIP client, prefers premium services'
    }
  })

  console.log('✅ Created sample clients')

  // Create sample appointments with reminder settings
  const appointment1 = await prisma.appointment.create({
    data: {
      tenantId: tenant.id,
      clientId: client1.id,
      serviceId: haircutService.id,
      staffId: adminStaff.id,
      startAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      endAt: new Date(Date.now() + 24 * 60 * 60 * 1000 + 60 * 60 * 1000), // Tomorrow + 1 hour
      status: 'scheduled',
      depositPaidCents: 1000,
      isParked: false,
      timerStatus: 'not_started',
      reminderChannel: 'both',
      clientReminderOptOut: false
    }
  })

  const appointment2 = await prisma.appointment.create({
    data: {
      tenantId: tenant.id,
      clientId: client2.id,
      serviceId: manicureService.id,
      staffId: staffMember.id,
      startAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // Day after tomorrow
      endAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 90 * 60 * 1000), // Day after tomorrow + 1.5 hours
      status: 'scheduled',
      depositPaidCents: 0,
      isParked: false,
      timerStatus: 'not_started',
      reminderChannel: 'sms',
      clientReminderOptOut: false
    }
  })

  const appointment3 = await prisma.appointment.create({
    data: {
      tenantId: tenant.id,
      clientId: client3.id,
      serviceId: hairColorService.id,
      staffId: adminStaff.id,
      startAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
      endAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000 + 180 * 60 * 1000), // 3 days + 3 hours
      status: 'scheduled',
      depositPaidCents: 3000,
      isParked: false,
      timerStatus: 'not_started',
      reminderChannel: 'email',
      clientReminderOptOut: false
    }
  })

  console.log('✅ Created sample appointments')

  // Create holds (parked appointments)
  const hold1 = await prisma.hold.create({
    data: {
      tenantId: tenant.id,
      serviceId: haircutService.id,
      staffId: adminStaff.id,
      startAt: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000), // 4 days from now
      endAt: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000), // 4 days + 1 hour
      reason: 'Client requested to hold slot while deciding on service',
      expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
      isActive: true
    }
  })

  const hold2 = await prisma.hold.create({
    data: {
      tenantId: tenant.id,
      serviceId: facialService.id,
      staffId: staffMember.id,
      startAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
      endAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000 + 75 * 60 * 1000), // 5 days + 75 minutes
      reason: 'Staff break time reservation',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes from now
      isActive: true
    }
  })

  console.log('✅ Created holds (parked appointments)')

  // Create waitlist entries
  const waitlist1 = await prisma.waitlist.create({
    data: {
      tenantId: tenant.id,
      clientId: client1.id,
      serviceId: hairColorService.id,
      staffId: adminStaff.id,
      preferredDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      preferredTimeSlots: ['10:00-12:00', '14:00-16:00'],
      notes: 'Flexible with timing, prefers morning slots',
      status: 'active',
      priority: 'normal'
    }
  })

  const waitlist2 = await prisma.waitlist.create({
    data: {
      tenantId: tenant.id,
      clientId: client2.id,
      serviceId: facialService.id,
      staffId: staffMember.id,
      preferredDate: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000), // 6 days from now
      preferredTimeSlots: ['15:00-17:00'],
      notes: 'Only available after 3 PM',
      status: 'active',
      priority: 'high'
    }
  })

  console.log('✅ Created waitlist entries')

  // Create orders and payments
  const order1 = await prisma.order.create({
    data: {
      tenantId: tenant.id,
      clientId: client1.id,
      staffId: adminStaff.id,
      totalCents: 2500,
      status: 'completed',
      paymentMethod: 'cash',
      notes: 'Haircut service completed'
    }
  })

  const order2 = await prisma.order.create({
    data: {
      tenantId: tenant.id,
      clientId: client2.id,
      staffId: staffMember.id,
      totalCents: 3500,
      status: 'completed',
      paymentMethod: 'stripe',
      notes: 'Manicure service completed'
    }
  })

  console.log('✅ Created orders')

  // Create order items
  await prisma.orderItem.createMany({
    data: [
      {
        tenantId: tenant.id,
        orderId: order1.id,
        serviceId: haircutService.id,
        quantity: 1,
        unitPriceCents: 2500,
        totalCents: 2500
      },
      {
        tenantId: tenant.id,
        orderId: order2.id,
        serviceId: manicureService.id,
        quantity: 1,
        unitPriceCents: 3500,
        totalCents: 3500
      }
    ]
  })

  console.log('✅ Created order items')

  // Create payments
  await prisma.payment.createMany({
    data: [
      {
        tenantId: tenant.id,
        orderId: order1.id,
        amountCents: 2500,
        method: 'cash',
        status: 'completed',
        processedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // 2 days ago
      },
      {
        tenantId: tenant.id,
        orderId: order2.id,
        amountCents: 3500,
        method: 'stripe',
        status: 'completed',
        stripePaymentIntentId: 'pi_stripe_payment_001',
        processedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) // 1 day ago
      }
    ]
  })

  console.log('✅ Created payments')

  // Create commissions
  await prisma.commission.createMany({
    data: [
      {
        tenantId: tenant.id,
        staffId: adminStaff.id,
        orderId: order1.id,
        amountCents: 375, // 15% of 2500
        rate: 0.15,
        status: 'paid',
        paidAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) // 1 day ago
      },
      {
        tenantId: tenant.id,
        staffId: staffMember.id,
        orderId: order2.id,
        amountCents: 350, // 10% of 3500
        rate: 0.10,
        status: 'pending'
      }
    ]
  })

  console.log('✅ Created commissions')

  // Create loyalty ledger entries
  await prisma.loyaltyLedger.createMany({
    data: [
      {
        tenantId: tenant.id,
        clientId: client1.id,
        type: 'earned',
        points: 25,
        amountCents: 2500,
        description: 'Points earned from haircut service',
        orderId: order1.id
      },
      {
        tenantId: tenant.id,
        clientId: client1.id,
        type: 'redeemed',
        points: -10,
        amountCents: 0,
        description: 'Points redeemed for discount'
      },
      {
        tenantId: tenant.id,
        clientId: client2.id,
        type: 'earned',
        points: 35,
        amountCents: 3500,
        description: 'Points earned from manicure service',
        orderId: order2.id
      }
    ]
  })

  console.log('✅ Created loyalty ledger entries')

  // Create subscription
  const subscription = await prisma.subscription.create({
    data: {
      tenantId: tenant.id,
      plan: 'premium',
      status: 'active',
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      trialEnd: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) // 14 days trial
    }
  })

  console.log('✅ Created subscription')

  // Create tenant reminder settings
  const reminderSettings = await prisma.tenantReminderSettings.create({
    data: {
      tenantId: tenant.id,
      remindersEnabled: true,
      allowSMS: true,
      allowEmail: true,
      sendOnCreate: true,
      send3DaysBefore: true,
      send1HourBefore: true,
      offset3DaysMin: 4320, // 3 days in minutes
      offset1HourMin: 60, // 1 hour in minutes
      tplOnCreate: "🎉 Appointment Confirmed!\n\nHi {{clientName}}, your appointment with {{staff}} for {{service}} is confirmed for {{date}} at {{time}}.\n\n✅ Confirm: {{confirmLink}}\n📅 Reschedule: {{rescheduleLink}}\n\nThank you for choosing {{tenantName}}!\nVisit: {{websiteLink}}\n\n{{tenantPhone}}",
      tpl3DaysBefore: "⏰ Appointment Reminder\n\nHi {{clientName}}, you have an appointment with {{staff}} for {{service}} in 3 days on {{date}} at {{time}}.\n\n✅ Confirm: {{confirmLink}}\n📅 Reschedule: {{rescheduleLink}}\n\n{{tenantName}}\n{{websiteLink}}",
      tpl1HourBefore: "🚀 Appointment in 1 Hour!\n\nHi {{clientName}}, your appointment with {{staff}} for {{service}} starts in 1 hour at {{time}}.\n\n✅ I'm Coming: {{confirmLink}}\n🗺️ Directions: {{directionsLink}}\n\nSee you soon at {{tenantName}}!\n{{tenantPhone}}"
    }
  })

  console.log('✅ Created tenant reminder settings')

  // Create forms
  const clientForm = await prisma.form.create({
    data: {
      tenantId: tenant.id,
      name: 'Client Information Form',
      type: 'client_intake',
      fields: [
        { name: 'allergies', type: 'text', required: true, label: 'Any allergies?' },
        { name: 'preferences', type: 'textarea', required: false, label: 'Service preferences' },
        { name: 'emergency_contact', type: 'text', required: true, label: 'Emergency contact' }
      ],
      isActive: true
    }
  })

  const feedbackForm = await prisma.form.create({
    data: {
      tenantId: tenant.id,
      name: 'Service Feedback Form',
      type: 'feedback',
      fields: [
        { name: 'rating', type: 'number', required: true, label: 'Overall rating (1-5)' },
        { name: 'comments', type: 'textarea', required: false, label: 'Additional comments' },
        { name: 'recommend', type: 'boolean', required: true, label: 'Would you recommend us?' }
      ],
      isActive: true
    }
  })

  console.log('✅ Created forms')

  // Create form submissions
  await prisma.formSubmission.createMany({
    data: [
      {
        tenantId: tenant.id,
        formId: clientForm.id,
        clientId: client1.id,
        data: {
          allergies: 'None known',
          preferences: 'Prefers morning appointments',
          emergency_contact: '+8801999000003'
        },
        submittedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) // 5 days ago
      },
      {
        tenantId: tenant.id,
        formId: feedbackForm.id,
        clientId: client2.id,
        data: {
          rating: 5,
          comments: 'Excellent service, very professional!',
          recommend: true
        },
        submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // 2 days ago
      }
    ]
  })

  console.log('✅ Created form submissions')

  // Create marketing campaigns
  const emailCampaign = await prisma.marketingCampaign.create({
    data: {
      tenantId: tenant.id,
      name: 'Summer Hair Care Promotion',
      channel: 'email',
      audienceFilter: {
        clientType: 'all',
        lastVisitDays: 30
      },
      content: {
        subject: 'Summer Hair Care Special - 20% Off!',
        body: 'Get ready for summer with our special hair care treatments. Book now and save 20%!',
        ctaText: 'Book Now',
        ctaLink: 'https://demo.salonx.com/book'
      },
      status: 'scheduled',
      scheduledAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      sentCount: 0,
      openCount: 0,
      clickCount: 0
    }
  })

  const smsCampaign = await prisma.marketingCampaign.create({
    data: {
      tenantId: tenant.id,
      name: 'Appointment Reminder Campaign',
      channel: 'sms',
      audienceFilter: {
        clientType: 'active',
        hasUpcomingAppointments: true
      },
      content: {
        message: 'Hi {{clientName}}! Your appointment with {{staff}} is tomorrow at {{time}}. Reply CONFIRM to confirm or RESCHEDULE to reschedule.',
        ctaText: 'CONFIRM',
        ctaLink: 'https://demo.salonx.com/confirm/{{appointmentId}}'
      },
      status: 'active',
      sentCount: 15,
      openCount: 12,
      clickCount: 8
    }
  })

  console.log('✅ Created marketing campaigns')

  // Create notifications
  await prisma.notification.createMany({
    data: [
      {
        tenantId: tenant.id,
        userId: adminUser.id,
        type: 'appointment_reminder',
        title: 'Appointment Reminder',
        message: 'You have an appointment with John Doe tomorrow at 10:00 AM',
        data: {
          appointmentId: appointment1.id,
          clientId: client1.id,
          serviceId: haircutService.id
        },
        read: false
      },
      {
        tenantId: tenant.id,
        userId: staffUser.id,
        type: 'new_booking',
        title: 'New Booking',
        message: 'Sarah Ahmed booked a manicure appointment for tomorrow',
        data: {
          appointmentId: appointment2.id,
          clientId: client2.id,
          serviceId: manicureService.id
        },
        read: true
      },
      {
        tenantId: tenant.id,
        userId: adminUser.id,
        type: 'payment_received',
        title: 'Payment Received',
        message: 'Payment of $25.00 received from John Doe',
        data: {
          paymentId: 'payment_001',
          orderId: order1.id,
          amount: 2500
        },
        read: false
      }
    ]
  })

  console.log('✅ Created notifications')

  // Create staff performance reports
  await prisma.staffPerformanceReport.createMany({
    data: [
      {
        tenantId: tenant.id,
        staffId: adminStaff.id,
        period: 'monthly',
        startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
        endDate: new Date(),
        totalAppointments: 25,
        completedAppointments: 23,
        cancelledAppointments: 2,
        totalRevenueCents: 62500, // $625
        averageRating: 4.8,
        totalHours: 160,
        commissionEarnedCents: 9375 // 15% of $625
      },
      {
        tenantId: tenant.id,
        staffId: staffMember.id,
        period: 'monthly',
        startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
        endDate: new Date(),
        totalAppointments: 18,
        completedAppointments: 17,
        cancelledAppointments: 1,
        totalRevenueCents: 59500, // $595
        averageRating: 4.9,
        totalHours: 120,
        commissionEarnedCents: 5950 // 10% of $595
      }
    ]
  })

  console.log('✅ Created staff performance reports')

  // Create uploads
  await prisma.upload.createMany({
    data: [
      {
        tenantId: tenant.id,
        key: 'uploads/client-photos/john-doe-before.jpg',
        mime: 'image/jpeg',
        size: 245760, // 240 KB
        originalName: 'john-doe-before.jpg',
        uploadedBy: adminUser.id
      },
      {
        tenantId: tenant.id,
        key: 'uploads/client-photos/john-doe-after.jpg',
        mime: 'image/jpeg',
        size: 312000, // 305 KB
        originalName: 'john-doe-after.jpg',
        uploadedBy: adminUser.id
      },
      {
        tenantId: tenant.id,
        key: 'uploads/marketing/summer-promo-banner.jpg',
        mime: 'image/jpeg',
        size: 512000, // 500 KB
        originalName: 'summer-promo-banner.jpg',
        uploadedBy: adminUser.id
      }
    ]
  })

  console.log('✅ Created uploads')

  // Create webhooks
  await prisma.webhook.createMany({
    data: [
      {
        tenantId: tenant.id,
        url: 'https://demo.salonx.com/webhooks/payments',
        events: ['payment.completed', 'payment.failed'],
        secret: 'whsec_demo_secret_123',
        active: true
      },
      {
        tenantId: tenant.id,
        url: 'https://demo.salonx.com/webhooks/appointments',
        events: ['appointment.created', 'appointment.cancelled', 'appointment.completed'],
        secret: 'whsec_demo_secret_456',
        active: true
      },
      {
        tenantId: tenant.id,
        url: 'https://demo.salonx.com/webhooks/clients',
        events: ['client.created', 'client.updated'],
        secret: 'whsec_demo_secret_789',
        active: false
      }
    ]
  })

  console.log('✅ Created webhooks')

  // Create webhook deliveries
  const webhook1 = await prisma.webhook.findFirst({ where: { tenantId: tenant.id } })
  const orderForWebhook = await prisma.order.findFirst({ where: { tenantId: tenant.id } })
  const appointmentForWebhook = await prisma.appointment.findFirst({ where: { tenantId: tenant.id } })
  const clientForWebhook = await prisma.client.findFirst({ where: { tenantId: tenant.id } })

  await prisma.webhookDelivery.createMany({
    data: [
      {
        tenantId: tenant.id,
        webhookId: webhook1?.id || '',
        event: 'payment.completed',
        payload: { 
          orderId: orderForWebhook?.id || '',
          amount: 2500, 
          status: 'completed',
          timestamp: new Date().toISOString()
        },
        responseStatus: 200,
        responseBody: 'OK',
        deliveredAt: new Date(),
        retryCount: 0
      },
      {
        tenantId: tenant.id,
        webhookId: webhook1?.id || '',
        event: 'appointment.created',
        payload: { 
          appointmentId: appointmentForWebhook?.id || '',
          clientId: clientForWebhook?.id || '',
          startAt: new Date().toISOString()
        },
        responseStatus: 200,
        responseBody: 'OK',
        deliveredAt: new Date(),
        retryCount: 0
      },
      {
        tenantId: tenant.id,
        webhookId: webhook1?.id || '',
        event: 'payment.failed',
        payload: { 
          orderId: orderForWebhook?.id || '',
          amount: 1500, 
          status: 'failed',
          error: 'Insufficient funds',
          timestamp: new Date().toISOString()
        },
        responseStatus: 500,
        responseBody: 'Internal Server Error',
        deliveredAt: new Date(),
        retryCount: 2
      }
    ]
  })

  console.log('✅ Created webhook deliveries')

  // Create integrations
  await prisma.integration.createMany({
    data: [
      {
        tenantId: tenant.id,
        type: 'stripe',
        externalAccountId: 'acct_demo_123456789',
        config: {
          publishableKey: 'pk_test_demo_123456789',
          webhookSecret: 'whsec_demo_123',
          connectedAt: new Date().toISOString()
        },
        active: true
      },
      {
        tenantId: tenant.id,
        type: 'twilio',
        externalAccountId: 'AC_demo_123456789',
        config: {
          accountSid: 'AC_demo_123456789',
          authToken: 'demo_auth_token_123',
          phoneNumber: '+1234567890',
          connectedAt: new Date().toISOString()
        },
        active: true
      },
      {
        tenantId: tenant.id,
        type: 'firebase',
        externalAccountId: 'salonx-demo-project',
        config: {
          projectId: 'salonx-demo-project',
          serviceAccountKey: 'demo_service_account_key',
          connectedAt: new Date().toISOString()
        },
        active: true
      },
      {
        tenantId: tenant.id,
        type: 'aws_s3',
        externalAccountId: 'salonx-demo-bucket',
        config: {
          bucketName: 'salonx-demo-bucket',
          region: 'us-east-1',
          accessKeyId: 'demo_access_key',
          connectedAt: new Date().toISOString()
        },
        active: true
      }
    ]
  })

  console.log('✅ Created integrations')

  // Create audit logs
  const serviceForAudit = await prisma.service.findFirst({ where: { tenantId: tenant.id } })
  const staffForAudit = await prisma.staff.findFirst({ where: { tenantId: tenant.id } })
  const paymentForAudit = await prisma.payment.findFirst({ where: { tenantId: tenant.id } })

  await prisma.auditLog.createMany({
    data: [
      {
        tenantId: tenant.id,
        actorUserId: adminUser.id,
        entityType: 'appointment',
        entityId: appointmentForWebhook?.id || '',
        action: 'created',
        changes: { 
          status: 'scheduled', 
          clientId: clientForWebhook?.id || '',
          serviceId: serviceForAudit?.id || ''
        },
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
      },
      {
        tenantId: tenant.id,
        actorUserId: adminUser.id,
        entityType: 'payment',
        entityId: paymentForAudit?.id || '',
        action: 'completed',
        changes: { 
          status: 'completed', 
          amountCents: 2500,
          method: 'stripe'
        },
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
      },
      {
        tenantId: tenant.id,
        actorUserId: adminUser.id,
        entityType: 'client',
        entityId: clientForWebhook?.id || '',
        action: 'updated',
        changes: { 
          loyaltyBalance: 150,
          notes: 'Updated client preferences'
        },
        ipAddress: '192.168.1.101',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      {
        tenantId: tenant.id,
        actorUserId: adminUser.id,
        entityType: 'service',
        entityId: serviceForAudit?.id || '',
        action: 'created',
        changes: { 
          name: 'Premium Haircut',
          priceCents: 2500,
          durationMin: 60
        },
        ipAddress: '192.168.1.102',
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15'
      },
      {
        tenantId: tenant.id,
        actorUserId: adminUser.id,
        entityType: 'staff',
        entityId: staffForAudit?.id || '',
        action: 'updated',
        changes: { 
          commissionRate: 0.15,
          status: 'active'
        },
        ipAddress: '192.168.1.103',
        userAgent: 'Mozilla/5.0 (Android 11; Mobile; rv:68.0) Gecko/68.0 Firefox/88.0'
      }
    ]
  })

  console.log('✅ Created audit logs')

  console.log('🎉 Comprehensive database seeding completed successfully!')
  console.log(`
📊 Complete Seeded Data Summary:
- 1 Tenant: ${tenant.name}
- 1 User: ${adminUser.email}
- 3 Service Categories (Hair, Nail, Facial)
- 3 Services (Haircut, Hair Color, Manicure)
- 1 Staff Member (Owner)
- 2 Sample Clients with loyalty points
- 2 Sample Appointments
- 2 Holds (Parked Appointments)
- 2 Waitlist Entries
- 2 Orders with Items
- 2 Payments (Stripe & Cash)
- 2 Commissions
- 3 Loyalty Ledger Entries
- 1 Subscription (Premium)
- 1 Reminder Settings
- 1 Form with Submission
- 2 Marketing Campaigns
- 3 Notifications
- 2 Staff Performance Reports
- 3 File Uploads
- 3 Webhooks with Deliveries
- 4 Integrations (Stripe, Twilio, Firebase, AWS S3)
- 5 Audit Logs
- 1 OTP Record
- 1 User Session
- 1 Device

🔑 Login Credentials:
- Email: admin@salonx.com
- Password: password123
- Role: Owner

📱 Demo Features Available:
✅ Appointment Management with Reminders
✅ Hold System (Parked Appointments)
✅ Waitlist Management
✅ Payment Processing (Stripe & Cash)
✅ Commission Tracking
✅ Loyalty Points System
✅ Marketing Campaigns
✅ Staff Performance Analytics
✅ File Uploads
✅ Form Submissions
✅ Webhook Integrations
✅ Audit Logging
✅ OTP Verification
✅ Device Management
✅ Cross-database Sync (PostgreSQL + MongoDB + Redis)
  `)
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })