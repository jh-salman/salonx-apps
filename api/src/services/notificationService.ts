import nodemailer from 'nodemailer'
import twilio from 'twilio'
import { PrismaClient } from '@prisma/client'
import { NotificationLog } from '../config/mongodb'

const prisma = new PrismaClient()

// Email transporter
const emailTransporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

// Twilio client (only initialize if credentials are provided)
const twilioClient = process.env.TWILIO_ACCOUNT_SID && 
                     process.env.TWILIO_AUTH_TOKEN && 
                     process.env.TWILIO_ACCOUNT_SID.startsWith('AC') &&
                     process.env.TWILIO_AUTH_TOKEN.length > 0
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null

export class NotificationService {
  // Send OTP via email
  static async sendOTP(email: string, otp: string, type: string, tenantId?: string) {
    try {
      const subject = `SalonX ${type.charAt(0).toUpperCase() + type.slice(1)} OTP`
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #f0741a;">SalonX Verification</h2>
          <p>Your verification code is:</p>
          <div style="background-color: #f8f9fa; padding: 20px; text-align: center; margin: 20px 0;">
            <h1 style="color: #f0741a; font-size: 32px; margin: 0; letter-spacing: 5px;">${otp}</h1>
          </div>
          <p>This code will expire in 5 minutes.</p>
          <p>If you didn't request this code, please ignore this email.</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">© 2024 SalonX. All rights reserved.</p>
        </div>
      `

      await emailTransporter.sendMail({
        from: process.env.SMTP_USER,
        to: email,
        subject,
        html
      })

      // Log notification
      await NotificationLog.create({
        tenantId: tenantId || 'system',
        type: 'email',
        recipient: email,
        content: { subject, type: 'otp', otp },
        status: 'sent',
        sentAt: new Date()
      })

      console.log(`✅ OTP sent to ${email}`)
    } catch (error: any) {
      console.error('❌ Failed to send OTP email:', error)

      // Log failed notification
      await NotificationLog.create({
        tenantId: tenantId || 'system',
        type: 'email',
        recipient: email,
        content: { subject: 'OTP', type: 'otp' },
        status: 'failed',
        error: error.message
      })

      throw error
    }
  }

  // Send OTP via SMS
  static async sendSMS(phone: string, otp: string, type: string) {
    if (!twilioClient) {
      throw new Error('Twilio not configured')
    }

    try {
      const message = `Your SalonX ${type} verification code is: ${otp}. This code expires in 5 minutes.`
      
      const result = await twilioClient.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: phone
      })

      // Log notification
      await NotificationLog.create({
        tenantId: 'system', // Add required tenantId field
        type: 'sms',
        recipient: phone,
        content: { message, type: 'otp', otp },
        status: 'sent',
        sentAt: new Date()
      })

      console.log(`✅ SMS sent to ${phone}: ${result.sid}`)
    } catch (error: any) {
      console.error('❌ Failed to send SMS:', error)

      // Log failed notification
      await NotificationLog.create({
        tenantId: 'system', // Add required tenantId field
        type: 'sms',
        recipient: phone,
        content: { message: 'OTP SMS', type: 'otp' },
        status: 'failed',
        error: error.message
      })

      throw error
    }
  }

  // Send appointment reminder
  static async sendAppointmentReminder(appointmentData: {
    email: string
    phone?: string
    clientName: string
    serviceName: string
    appointmentDate: Date
    staffName: string
    salonName: string
    reminderType: 'email' | 'sms' | 'both'
  }) {
    const { email, phone, clientName, serviceName, appointmentDate, staffName, salonName, reminderType } = appointmentData

    try {
      if (reminderType === 'email' || reminderType === 'both') {
        await this.sendAppointmentReminderEmail({
          email,
          clientName,
          serviceName,
          appointmentDate,
          staffName,
          salonName
        })
      }

      if ((reminderType === 'sms' || reminderType === 'both') && phone) {
        await this.sendAppointmentReminderSMS({
          phone,
          clientName,
          serviceName,
          appointmentDate,
          staffName,
          salonName
        })
      }
    } catch (error: any) {
      console.error('❌ Failed to send appointment reminder:', error)
      throw error
    }
  }

  // Send appointment reminder email
  private static async sendAppointmentReminderEmail(data: {
    email: string
    clientName: string
    serviceName: string
    appointmentDate: Date
    staffName: string
    salonName: string
  }) {
    const { email, clientName, serviceName, appointmentDate, staffName, salonName } = data

    try {
      const subject = `Appointment Reminder - ${salonName}`
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #f0741a;">Appointment Reminder</h2>
          <p>Hello ${clientName},</p>
          <p>This is a friendly reminder about your upcoming appointment:</p>
          
          <div style="background-color: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 8px;">
            <h3 style="margin: 0 0 10px 0; color: #333;">Appointment Details</h3>
            <p><strong>Service:</strong> ${serviceName}</p>
            <p><strong>Date & Time:</strong> ${appointmentDate.toLocaleString()}</p>
            <p><strong>Staff:</strong> ${staffName}</p>
            <p><strong>Salon:</strong> ${salonName}</p>
          </div>

          <p>We look forward to seeing you!</p>
          <p>If you need to reschedule, please contact us as soon as possible.</p>

          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">© 2024 ${salonName}. All rights reserved.</p>
        </div>
      `

      await emailTransporter.sendMail({
        from: process.env.SMTP_USER,
        to: email,
        subject,
        html
      })

      // Log notification
      await NotificationLog.create({
        type: 'email',
        recipient: email,
        content: { subject, type: 'appointment_reminder', salonName },
        status: 'sent',
        sentAt: new Date()
      })

      console.log(`✅ Appointment reminder sent to ${email}`)
    } catch (error: any) {
      console.error('❌ Failed to send appointment reminder email:', error)

      // Log failed notification
      await NotificationLog.create({
        type: 'email',
        recipient: email,
        content: { subject: 'Appointment Reminder', type: 'appointment_reminder' },
        status: 'failed',
        error: error.message
      })

      throw error
    }
  }

  // Send appointment reminder SMS
  private static async sendAppointmentReminderSMS(data: {
    phone: string
    clientName: string
    serviceName: string
    appointmentDate: Date
    staffName: string
    salonName: string
  }) {
    const { phone, clientName, serviceName, appointmentDate, staffName, salonName } = data

    if (!twilioClient) {
      throw new Error('Twilio not configured')
    }

    try {
      const message = `Hi ${clientName}! Reminder: ${serviceName} with ${staffName} at ${salonName} on ${appointmentDate.toLocaleString()}. See you soon!`
      
      const result = await twilioClient.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: phone
      })

      // Log notification
      await NotificationLog.create({
        type: 'sms',
        recipient: phone,
        content: { message, type: 'appointment_reminder', salonName },
        status: 'sent',
        sentAt: new Date()
      })

      console.log(`✅ Appointment reminder SMS sent to ${phone}: ${result.sid}`)
    } catch (error: any) {
      console.error('❌ Failed to send appointment reminder SMS:', error)

      // Log failed notification
      await NotificationLog.create({
        type: 'sms',
        recipient: phone,
        content: { message: 'Appointment Reminder', type: 'appointment_reminder' },
        status: 'failed',
        error: error.message
      })

      throw error
    }
  }

  // Send generic email
  static async sendEmail(to: string, subject: string, html: string) {
    try {
      await emailTransporter.sendMail({
        from: process.env.SMTP_USER,
        to,
        subject,
        html
      })

      // Log notification
      await NotificationLog.create({
        tenantId: 'system', // Add required tenantId field
        type: 'email',
        recipient: to,
        content: { subject, type: 'generic' },
        status: 'sent',
        sentAt: new Date()
      })

      console.log(`✅ Email sent to ${to}`)
    } catch (error: any) {
      console.error('❌ Failed to send email:', error)

      // Log failed notification
      await NotificationLog.create({
        tenantId: 'system', // Add required tenantId field
        type: 'email',
        recipient: to,
        content: { subject, type: 'generic' },
        status: 'failed',
        error: error.message
      })

      throw error
    }
  }

  // Send generic SMS
  static async sendSMS(phone: string, message: string) {
    if (!twilioClient) {
      throw new Error('Twilio not configured')
    }

    try {
      const result = await twilioClient.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: phone
      })

      // Log notification
      await NotificationLog.create({
        type: 'sms',
        recipient: phone,
        content: { message, type: 'generic' },
        status: 'sent',
        sentAt: new Date()
      })

      console.log(`✅ SMS sent to ${phone}: ${result.sid}`)
    } catch (error: any) {
      console.error('❌ Failed to send SMS:', error)

      // Log failed notification
      await NotificationLog.create({
        type: 'sms',
        recipient: phone,
        content: { message, type: 'generic' },
        status: 'failed',
        error: error.message
      })

      throw error
    }
  }

  // Send staff invitation email
  static async sendStaffInvitation(invitationData: {
    email: string
    firstName: string
    lastName: string
    role: string
    tenantName: string
    invitedBy: string
    message?: string
    acceptLink: string
    expiresAt: Date
  }) {
    try {
      const { email, firstName, lastName, role, tenantName, invitedBy, message, acceptLink, expiresAt } = invitationData

      const subject = `You're invited to join ${tenantName} on SalonX`

      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #f0741a;">You're Invited to Join ${tenantName}!</h2>
          <p>Hello ${firstName},</p>
          <p><strong>${invitedBy}</strong> has invited you to join <strong>${tenantName}</strong> as a <strong>${role}</strong> on SalonX.</p>

          ${message ? `
          <div style="background-color: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #f0741a;">
            <p style="margin: 0; font-style: italic;">"${message}"</p>
          </div>
          ` : ''}

          <div style="text-align: center; margin: 30px 0;">
            <a href="${acceptLink}" style="background-color: #f0741a; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
              Accept Invitation
            </a>
          </div>

          <p>This invitation will expire on <strong>${new Date(expiresAt).toLocaleDateString()}</strong>.</p>

          <p>If you don't want to join this salon, you can safely ignore this email.</p>

          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            This invitation was sent by ${invitedBy}<br>
            © 2024 SalonX. All rights reserved.
          </p>
        </div>
      `

      await emailTransporter.sendMail({
        from: process.env.SMTP_USER,
        to: email,
        subject,
        html
      })

      // Log notification
      await NotificationLog.create({
        tenantId: 'system', // Use system for staff invitations
        type: 'email',
        recipient: email,
        content: { subject, type: 'staff_invitation', tenantName, role },
        status: 'sent',
        sentAt: new Date()
      })

      console.log(`✅ Staff invitation sent to ${email}`)
    } catch (error: any) {
      console.error('❌ Failed to send staff invitation email:', error)

      // Log failed notification
      await NotificationLog.create({
        tenantId: 'system', // Use system for staff invitations
        type: 'email',
        recipient: invitationData.email,
        content: { subject: 'Staff Invitation', type: 'staff_invitation' },
        status: 'failed',
        error: error.message
      })

      throw error
    }
  }

  // Send staff welcome email
  static async sendStaffWelcome(userData: {
    email: string
    firstName: string
    lastName: string
    tenantName: string
    loginLink: string
  }) {
    try {
      const { email, firstName, lastName, tenantName, loginLink } = userData

      const subject = `Welcome to ${tenantName} on SalonX!`

      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #f0741a;">Welcome to ${tenantName}!</h2>
          <p>Hello ${firstName},</p>
          <p>Welcome to <strong>${tenantName}</strong> on SalonX! Your account has been successfully created.</p>

          <div style="background-color: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #f0741a;">
            <h3 style="margin: 0 0 10px 0; color: #333;">Getting Started</h3>
            <p style="margin: 0;">You can now log in to your account and start managing appointments, clients, and more.</p>
          </div>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${loginLink}" style="background-color: #f0741a; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
              Log In to SalonX
            </a>
          </div>

          <p>If you have any questions, feel free to reach out to your team lead or administrator.</p>

          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            © 2024 SalonX. All rights reserved.
          </p>
        </div>
      `

      await emailTransporter.sendMail({
        from: process.env.SMTP_USER,
        to: email,
        subject,
        html
      })

      // Log notification
      await NotificationLog.create({
        tenantId: 'system', // Use system for staff welcome emails
        type: 'email',
        recipient: email,
        content: { subject, type: 'staff_welcome', tenantName },
        status: 'sent',
        sentAt: new Date()
      })

      console.log(`✅ Staff welcome email sent to ${email}`)
    } catch (error: any) {
      console.error('❌ Failed to send staff welcome email:', error)

      // Log failed notification
      await NotificationLog.create({
        tenantId: 'system', // Use system for staff welcome emails
        type: 'email',
        recipient: userData.email,
        content: { subject: 'Staff Welcome', type: 'staff_welcome' },
        status: 'failed',
        error: error.message
      })

      throw error
    }
  }
}