const nodemailer = require('nodemailer');
const twilio = require('twilio');

// Email configuration (optional)
let transporter = null;
const hasEmailCreds =
  !!process.env.EMAIL_HOST &&
  !!process.env.EMAIL_PORT &&
  !!process.env.EMAIL_USER &&
  !!process.env.EMAIL_PASS;

if (hasEmailCreds) {
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT),
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
} else {
  console.warn('[notifications] EMAIL_* env not set. Email sending is disabled in this environment.');
}

// SMS configuration (optional)
let twilioClient = null;
const hasTwilioCreds =
  !!process.env.TWILIO_ACCOUNT_SID &&
  !!process.env.TWILIO_AUTH_TOKEN &&
  !!process.env.TWILIO_PHONE_NUMBER;

if (hasTwilioCreds) {
  twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
} else {
  console.warn('[notifications] TWILIO_* env not set. SMS sending is disabled in this environment.');
}

// Email templates
const emailTemplates = {
  emailVerification: (data) => ({
    subject: 'Verify Your Email - SIH2025 Civic Platform',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">SIH2025 Civic Platform</h1>
        </div>
        <div style="padding: 30px; background: #f8f9fa;">
          <h2 style="color: #333;">Hello ${data.name}!</h2>
          <p style="color: #666; line-height: 1.6;">
            Welcome to the SIH2025 Civic Issue Reporting Platform! 
            To complete your registration, please verify your email address by clicking the button below.
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${data.verificationUrl}" 
               style="background: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
              Verify Email Address
            </a>
          </div>
          <p style="color: #666; font-size: 14px;">
            If the button doesn't work, copy and paste this link into your browser:<br>
            <a href="${data.verificationUrl}">${data.verificationUrl}</a>
          </p>
          <p style="color: #666; font-size: 14px;">
            This link will expire in 24 hours.
          </p>
        </div>
        <div style="background: #333; color: white; padding: 20px; text-align: center; font-size: 12px;">
          <p>© 2024 SIH2025 Civic Platform. All rights reserved.</p>
        </div>
      </div>
    `
  }),

  passwordReset: (data) => ({
    subject: 'Password Reset - SIH2025 Civic Platform',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">SIH2025 Civic Platform</h1>
        </div>
        <div style="padding: 30px; background: #f8f9fa;">
          <h2 style="color: #333;">Hello ${data.name}!</h2>
          <p style="color: #666; line-height: 1.6;">
            You requested a password reset for your SIH2025 Civic Platform account.
            Click the button below to reset your password.
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${data.resetUrl}" 
               style="background: #dc3545; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
              Reset Password
            </a>
          </div>
          <p style="color: #666; font-size: 14px;">
            If the button doesn't work, copy and paste this link into your browser:<br>
            <a href="${data.resetUrl}">${data.resetUrl}</a>
          </p>
          <p style="color: #666; font-size: 14px;">
            This link will expire in 10 minutes. If you didn't request this reset, please ignore this email.
          </p>
        </div>
        <div style="background: #333; color: white; padding: 20px; text-align: center; font-size: 12px;">
          <p>© 2024 SIH2025 Civic Platform. All rights reserved.</p>
        </div>
      </div>
    `
  }),

  issueUpdate: (data) => ({
    subject: `Issue Update: ${data.issueTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">SIH2025 Civic Platform</h1>
        </div>
        <div style="padding: 30px; background: #f8f9fa;">
          <h2 style="color: #333;">Issue Update</h2>
          <p style="color: #666; line-height: 1.6;">
            Hello ${data.userName}, your reported issue has been updated.
          </p>
          <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #333; margin-top: 0;">${data.issueTitle}</h3>
            <p style="color: #666; margin: 10px 0;"><strong>Status:</strong> ${data.status}</p>
            <p style="color: #666; margin: 10px 0;"><strong>Update:</strong> ${data.updateMessage}</p>
            <p style="color: #666; margin: 10px 0;"><strong>Updated by:</strong> ${data.updatedBy}</p>
          </div>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${data.issueUrl}" 
               style="background: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
              View Issue
            </a>
          </div>
        </div>
        <div style="background: #333; color: white; padding: 20px; text-align: center; font-size: 12px;">
          <p>© 2024 SIH2025 Civic Platform. All rights reserved.</p>
        </div>
      </div>
    `
  }),

  newIssue: (data) => ({
    subject: `New Issue Reported: ${data.issueTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">SIH2025 Civic Platform</h1>
        </div>
        <div style="padding: 30px; background: #f8f9fa;">
          <h2 style="color: #333;">New Issue Reported</h2>
          <p style="color: #666; line-height: 1.6;">
            A new civic issue has been reported in your department.
          </p>
          <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #333; margin-top: 0;">${data.issueTitle}</h3>
            <p style="color: #666; margin: 10px 0;"><strong>Category:</strong> ${data.category}</p>
            <p style="color: #666; margin: 10px 0;"><strong>Severity:</strong> ${data.severity}</p>
            <p style="color: #666; margin: 10px 0;"><strong>Location:</strong> ${data.location}</p>
            <p style="color: #666; margin: 10px 0;"><strong>Reporter:</strong> ${data.reporterName}</p>
          </div>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${data.issueUrl}" 
               style="background: #28a745; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
              View Issue
            </a>
          </div>
        </div>
        <div style="background: #333; color: white; padding: 20px; text-align: center; font-size: 12px;">
          <p>© 2024 SIH2025 Civic Platform. All rights reserved.</p>
        </div>
      </div>
    `
  })
};

// Send email
const sendEmail = async ({ email, subject, template, data }) => {
  try {
    if (!transporter) {
      console.log('[notifications] Email disabled. Would send email to:', email, 'subject:', subject);
      return { disabled: true };
    }
    const emailContent = emailTemplates[template](data);
    
    const mailOptions = {
      from: `"SIH2025 Civic Platform" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: subject || emailContent.subject,
      html: emailContent.html
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', result.messageId);
    return result;
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
};

// Send SMS
const sendSMS = async ({ phone, message }) => {
  try {
    if (!twilioClient) {
      console.log('[notifications] SMS disabled. Would send SMS to:', phone, 'message:', message);
      return { disabled: true };
    }
    const result = await twilioClient.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: `+91${phone}` // Assuming Indian phone numbers
    });

    console.log('SMS sent successfully:', result.sid);
    return result;
  } catch (error) {
    console.error('SMS sending failed:', error);
    throw error;
  }
};

// Send notification (email + SMS)
const sendNotification = async ({ type, issueId, department, severity, userId, message }) => {
  try {
    // This would typically fetch user preferences and send accordingly
    // For now, we'll implement basic notification logic
    
    if (type === 'new_issue') {
      // Notify department staff about new issues
      console.log(`New issue notification: ${issueId} for ${department}`);
    } else if (type === 'issue_update') {
      // Notify issue reporter about updates
      console.log(`Issue update notification: ${issueId}`);
    } else if (type === 'iot_alert') {
      // Notify about IoT alerts
      console.log(`IoT alert notification: ${issueId}`);
    }

    return { success: true };
  } catch (error) {
    console.error('Notification sending failed:', error);
    throw error;
  }
};

// Send push notification (for mobile apps)
const sendPushNotification = async ({ userId, title, body, data }) => {
  try {
    // This would integrate with Firebase Cloud Messaging or similar
    console.log(`Push notification to user ${userId}: ${title}`);
    return { success: true };
  } catch (error) {
    console.error('Push notification failed:', error);
    throw error;
  }
};

// Send bulk notifications
const sendBulkNotifications = async (notifications) => {
  try {
    const results = await Promise.allSettled(
      notifications.map(notification => sendNotification(notification))
    );

    const successful = results.filter(result => result.status === 'fulfilled').length;
    const failed = results.filter(result => result.status === 'rejected').length;

    console.log(`Bulk notifications: ${successful} successful, ${failed} failed`);
    
    return {
      successful,
      failed,
      total: notifications.length
    };
  } catch (error) {
    console.error('Bulk notification failed:', error);
    throw error;
  }
};

module.exports = {
  sendEmail,
  sendSMS,
  sendNotification,
  sendPushNotification,
  sendBulkNotifications
};
