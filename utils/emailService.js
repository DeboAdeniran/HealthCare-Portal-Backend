const nodemailer = require("nodemailer");

// Create reusable transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT),
    secure: process.env.EMAIL_PORT === "465",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

// Send email function
exports.sendEmail = async (options) => {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: `${process.env.EMAIL_FROM_NAME} <${process.env.EMAIL_FROM}>`,
      to: options.email,
      subject: options.subject,
      html: options.html || options.message,
      text: options.text,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent:", info.messageId);
    return info;
  } catch (error) {
    console.error("Email send error:", error);
    throw error;
  }
};

const baseStyle = `
  font-family: Arial, sans-serif;
  max-width: 600px;
  margin: 0 auto;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  overflow: hidden;
`;

const headerStyle = `
  background-color: #1a1a1a;
  padding: 24px;
  text-align: center;
`;

const bodyStyle = `
  padding: 24px;
  background-color: #ffffff;
  color: #333333;
`;

const footerStyle = `
  background-color: #f5f5f5;
  padding: 16px 24px;
  text-align: center;
  font-size: 12px;
  color: #888888;
`;

const btnStyle = `
  display: inline-block;
  background-color: #C5F82A;
  color: #000000;
  padding: 12px 28px;
  text-decoration: none;
  border-radius: 6px;
  font-weight: bold;
  margin: 16px 0;
`;

const detailBoxStyle = `
  background-color: #f9f9f9;
  border-left: 4px solid #C5F82A;
  padding: 12px 16px;
  margin: 16px 0;
  border-radius: 0 6px 6px 0;
`;

// Email templates
exports.templates = {
  // Welcome email
  welcome: (name) => ({
    subject: "Welcome to Healthcare Portal 🎉",
    html: `
      <div style="${baseStyle}">
        <div style="${headerStyle}">
          <h1 style="color: #C5F82A; margin: 0;">Healthcare Portal</h1>
        </div>
        <div style="${bodyStyle}">
          <h2>Welcome, ${name}! 👋</h2>
          <p>Thank you for registering with Healthcare Portal. We're excited to have you on board!</p>
          <p>You can now access your dashboard and start connecting with healthcare professionals.</p>
          <div style="${detailBoxStyle}">
            <strong>What you can do:</strong>
            <ul style="margin: 8px 0; padding-left: 20px;">
              <li>Book appointments with doctors</li>
              <li>Track your health progress</li>
              <li>Manage prescriptions and medical records</li>
              <li>Chat securely with your doctor</li>
            </ul>
          </div>
          <a href="${process.env.CLIENT_URL}/dashboard" style="${btnStyle}">Go to Dashboard</a>
        </div>
        <div style="${footerStyle}">
          <p>Healthcare Portal &copy; ${new Date().getFullYear()}. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  // Email verification
  verifyEmail: (name, verificationUrl) => ({
    subject: "Verify Your Email Address",
    html: `
      <div style="${baseStyle}">
        <div style="${headerStyle}">
          <h1 style="color: #C5F82A; margin: 0;">Healthcare Portal</h1>
        </div>
        <div style="${bodyStyle}">
          <h2>Verify Your Email</h2>
          <p>Hi ${name},</p>
          <p>Please verify your email address to activate your account. This link expires in <strong>24 hours</strong>.</p>
          <div style="text-align: center;">
            <a href="${verificationUrl}" style="${btnStyle}">Verify Email</a>
          </div>
          <p style="color: #888; font-size: 13px;">If you didn't create an account, please ignore this email.</p>
        </div>
        <div style="${footerStyle}">
          <p>Healthcare Portal &copy; ${new Date().getFullYear()}. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  // Password reset
  passwordReset: (name, resetUrl) => ({
    subject: "Password Reset Request",
    html: `
      <div style="${baseStyle}">
        <div style="${headerStyle}">
          <h1 style="color: #C5F82A; margin: 0;">Healthcare Portal</h1>
        </div>
        <div style="${bodyStyle}">
          <h2>Reset Your Password</h2>
          <p>Hi ${name},</p>
          <p>You requested to reset your password. Click the button below to reset it. This link expires in <strong>1 hour</strong>.</p>
          <div style="text-align: center;">
            <a href="${resetUrl}" style="${btnStyle}">Reset Password</a>
          </div>
          <p style="color: #888; font-size: 13px;">If you didn't request this, please ignore this email. Your password will remain unchanged.</p>
        </div>
        <div style="${footerStyle}">
          <p>Healthcare Portal &copy; ${new Date().getFullYear()}. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  // Appointment request notification (to doctor)
  appointmentRequest: (
    doctorName,
    patientName,
    appointmentDate,
    appointmentTime,
  ) => ({
    subject: `New Appointment Request from ${patientName}`,
    html: `
      <div style="${baseStyle}">
        <div style="${headerStyle}">
          <h1 style="color: #C5F82A; margin: 0;">Healthcare Portal</h1>
        </div>
        <div style="${bodyStyle}">
          <h2>New Appointment Request 📅</h2>
          <p>Hi Dr. ${doctorName},</p>
          <p>You have received a new appointment request from <strong>${patientName}</strong>.</p>
          <div style="${detailBoxStyle}">
            <strong>Appointment Details:</strong><br/>
            📅 Date: ${appointmentDate}<br/>
            🕐 Time: ${appointmentTime}
          </div>
          <p>Please log in to your dashboard to accept or reject this request.</p>
          <a href="${process.env.CLIENT_URL}/dashboard/appointments" style="${btnStyle}">View Request</a>
        </div>
        <div style="${footerStyle}">
          <p>Healthcare Portal &copy; ${new Date().getFullYear()}. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  // Appointment accepted (to patient)
  appointmentAccepted: (
    patientName,
    doctorName,
    appointmentDate,
    appointmentTime,
  ) => ({
    subject: "Your Appointment Has Been Confirmed ✅",
    html: `
      <div style="${baseStyle}">
        <div style="${headerStyle}">
          <h1 style="color: #C5F82A; margin: 0;">Healthcare Portal</h1>
        </div>
        <div style="${bodyStyle}">
          <h2>Appointment Confirmed! ✅</h2>
          <p>Hi ${patientName},</p>
          <p>Great news! Your appointment with <strong>Dr. ${doctorName}</strong> has been confirmed.</p>
          <div style="${detailBoxStyle}">
            <strong>Appointment Details:</strong><br/>
            👨‍⚕️ Doctor: Dr. ${doctorName}<br/>
            📅 Date: ${appointmentDate}<br/>
            🕐 Time: ${appointmentTime}
          </div>
          <p>Please make sure to arrive on time. You can view your appointment details in your dashboard.</p>
          <a href="${process.env.CLIENT_URL}/dashboard/appointments" style="${btnStyle}">View Appointment</a>
        </div>
        <div style="${footerStyle}">
          <p>Healthcare Portal &copy; ${new Date().getFullYear()}. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  // Appointment rejected (to patient)
  appointmentRejected: (
    patientName,
    doctorName,
    appointmentDate,
    appointmentTime,
    reason,
  ) => ({
    subject: "Appointment Request Update",
    html: `
      <div style="${baseStyle}">
        <div style="${headerStyle}">
          <h1 style="color: #C5F82A; margin: 0;">Healthcare Portal</h1>
        </div>
        <div style="${bodyStyle}">
          <h2>Appointment Request Declined</h2>
          <p>Hi ${patientName},</p>
          <p>Unfortunately, Dr. <strong>${doctorName}</strong> was unable to accept your appointment request.</p>
          <div style="${detailBoxStyle}">
            <strong>Appointment Details:</strong><br/>
            📅 Date: ${appointmentDate}<br/>
            🕐 Time: ${appointmentTime}<br/>
            ${reason ? `❗ Reason: ${reason}` : ""}
          </div>
          <p>You can book another appointment with a different time or another doctor.</p>
          <a href="${process.env.CLIENT_URL}/dashboard/doctors" style="${btnStyle}">Find Another Doctor</a>
        </div>
        <div style="${footerStyle}">
          <p>Healthcare Portal &copy; ${new Date().getFullYear()}. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  // Appointment cancelled
  appointmentCancelled: (
    recipientName,
    cancelledByName,
    appointmentDate,
    appointmentTime,
    reason,
  ) => ({
    subject: "Appointment Cancelled",
    html: `
      <div style="${baseStyle}">
        <div style="${headerStyle}">
          <h1 style="color: #C5F82A; margin: 0;">Healthcare Portal</h1>
        </div>
        <div style="${bodyStyle}">
          <h2>Appointment Cancelled ❌</h2>
          <p>Hi ${recipientName},</p>
          <p>Your appointment has been cancelled by <strong>${cancelledByName}</strong>.</p>
          <div style="${detailBoxStyle}">
            <strong>Cancelled Appointment:</strong><br/>
            📅 Date: ${appointmentDate}<br/>
            🕐 Time: ${appointmentTime}<br/>
            ${reason ? `❗ Reason: ${reason}` : ""}
          </div>
          <p>You can reschedule a new appointment from your dashboard.</p>
          <a href="${process.env.CLIENT_URL}/dashboard/appointments" style="${btnStyle}">View Appointments</a>
        </div>
        <div style="${footerStyle}">
          <p>Healthcare Portal &copy; ${new Date().getFullYear()}. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  // Appointment reminder (sent 24hrs before)
  appointmentReminder: (
    name,
    doctorName,
    appointmentDate,
    appointmentTime,
  ) => ({
    subject: `Reminder: Appointment Tomorrow with Dr. ${doctorName}`,
    html: `
      <div style="${baseStyle}">
        <div style="${headerStyle}">
          <h1 style="color: #C5F82A; margin: 0;">Healthcare Portal</h1>
        </div>
        <div style="${bodyStyle}">
          <h2>Appointment Reminder ⏰</h2>
          <p>Hi ${name},</p>
          <p>This is a friendly reminder that you have an upcoming appointment <strong>tomorrow</strong>.</p>
          <div style="${detailBoxStyle}">
            <strong>Appointment Details:</strong><br/>
            👨‍⚕️ Doctor: Dr. ${doctorName}<br/>
            📅 Date: ${appointmentDate}<br/>
            🕐 Time: ${appointmentTime}
          </div>
          <p>Please make sure to be prepared and arrive on time.</p>
          <a href="${process.env.CLIENT_URL}/dashboard/appointments" style="${btnStyle}">View Appointment</a>
        </div>
        <div style="${footerStyle}">
          <p>Healthcare Portal &copy; ${new Date().getFullYear()}. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  // New prescription notification
  newPrescription: (patientName, doctorName, medication) => ({
    subject: `New Prescription from Dr. ${doctorName}`,
    html: `
      <div style="${baseStyle}">
        <div style="${headerStyle}">
          <h1 style="color: #C5F82A; margin: 0;">Healthcare Portal</h1>
        </div>
        <div style="${bodyStyle}">
          <h2>New Prescription 💊</h2>
          <p>Hi ${patientName},</p>
          <p>Dr. <strong>${doctorName}</strong> has issued a new prescription for you.</p>
          <div style="${detailBoxStyle}">
            <strong>Medication:</strong> ${medication}
          </div>
          <p>Please log in to your dashboard to view the complete prescription details including dosage and instructions.</p>
          <a href="${process.env.CLIENT_URL}/dashboard/prescriptions" style="${btnStyle}">View Prescription</a>
        </div>
        <div style="${footerStyle}">
          <p>Healthcare Portal &copy; ${new Date().getFullYear()}. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  // New medical note
  newMedicalNote: (patientName, doctorName, noteTitle) => ({
    subject: `New Medical Note from Dr. ${doctorName}`,
    html: `
      <div style="${baseStyle}">
        <div style="${headerStyle}">
          <h1 style="color: #C5F82A; margin: 0;">Healthcare Portal</h1>
        </div>
        <div style="${bodyStyle}">
          <h2>New Medical Note 📋</h2>
          <p>Hi ${patientName},</p>
          <p>Dr. <strong>${doctorName}</strong> has added a new medical note to your profile.</p>
          <div style="${detailBoxStyle}">
            <strong>Note Title:</strong> ${noteTitle}
          </div>
          <p>Log in to view the full details.</p>
          <a href="${process.env.CLIENT_URL}/dashboard/medical-notes" style="${btnStyle}">View Note</a>
        </div>
        <div style="${footerStyle}">
          <p>Healthcare Portal &copy; ${new Date().getFullYear()}. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  // New lifestyle plan
  newLifestylePlan: (patientName, doctorName, planTitle) => ({
    subject: `New Lifestyle Plan from Dr. ${doctorName}`,
    html: `
      <div style="${baseStyle}">
        <div style="${headerStyle}">
          <h1 style="color: #C5F82A; margin: 0;">Healthcare Portal</h1>
        </div>
        <div style="${bodyStyle}">
          <h2>New Lifestyle Plan 🏃</h2>
          <p>Hi ${patientName},</p>
          <p>Dr. <strong>${doctorName}</strong> has created a new lifestyle plan for you.</p>
          <div style="${detailBoxStyle}">
            <strong>Plan:</strong> ${planTitle}
          </div>
          <p>Log in to view your personalized plan details.</p>
          <a href="${process.env.CLIENT_URL}/dashboard/lifestyle-plans" style="${btnStyle}">View Plan</a>
        </div>
        <div style="${footerStyle}">
          <p>Healthcare Portal &copy; ${new Date().getFullYear()}. All rights reserved.</p>
        </div>
      </div>
    `,
  }),
};
