const cron = require('node-cron');
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { sendEmail, templates } = require('./emailService');

/**
 * Runs every hour and checks for appointments happening in the next 24 hours.
 * Sends a reminder email + in-app notification to the patient if not already sent.
 */
const startReminderScheduler = (io) => {
  // Run every hour
  cron.schedule('0 * * * *', async () => {
    console.log('⏰ Running appointment reminder check...');

    try {
      const now = new Date();
      const in24hrs = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const in23hrs = new Date(now.getTime() + 23 * 60 * 60 * 1000);

      // Find accepted appointments in the next 23-24 hour window that haven't been reminded
      const appointments = await Appointment.find({
        status: 'accepted',
        appointmentDate: { $gte: in23hrs, $lte: in24hrs },
        reminderSent: false
      })
        .populate({ path: 'patient', populate: { path: 'user' } })
        .populate({ path: 'doctor', populate: { path: 'user' } });

      console.log(`📋 Found ${appointments.length} appointment(s) needing reminders`);

      for (const appointment of appointments) {
        try {
          const patientUser = appointment.patient?.user;
          const doctorUser = appointment.doctor?.user;

          if (!patientUser || !doctorUser) continue;

          const formattedDate = new Date(appointment.appointmentDate).toLocaleDateString('en-US', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
          });

          // Send reminder email to patient
          const emailTemplate = templates.appointmentReminder(
            patientUser.fullName,
            doctorUser.fullName,
            formattedDate,
            appointment.appointmentTime
          );
          await sendEmail({ email: patientUser.email, ...emailTemplate });

          // Send in-app notification to patient
          await Notification.createNotification({
            recipient: patientUser._id,
            recipientRole: 'patient',
            type: 'appointment-reminder',
            title: 'Appointment Reminder',
            message: `Reminder: You have an appointment with Dr. ${doctorUser.fullName} tomorrow at ${appointment.appointmentTime}`,
            relatedModel: 'Appointment',
            relatedId: appointment._id,
            link: `/dashboard/appointments/${appointment._id}`,
            priority: 'high'
          });

          // Emit socket notification
          if (io) {
            io.to(`user_${patientUser._id}`).emit('new-notification', {
              type: 'appointment-reminder',
              title: 'Appointment Reminder',
              message: `You have an appointment with Dr. ${doctorUser.fullName} tomorrow at ${appointment.appointmentTime}`
            });
          }

          // Mark reminder as sent
          appointment.reminderSent = true;
          appointment.reminderSentAt = new Date();
          await appointment.save();

          console.log(`✅ Reminder sent for appointment ${appointment._id} to ${patientUser.email}`);
        } catch (err) {
          console.error(`❌ Failed to send reminder for appointment ${appointment._id}:`, err.message);
        }
      }
    } catch (error) {
      console.error('❌ Reminder scheduler error:', error);
    }
  });

  console.log('✅ Appointment reminder scheduler started (runs every hour)');
};

module.exports = { startReminderScheduler };
