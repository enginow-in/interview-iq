import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Create a transporter using standard SMTP (can be overridden in .env)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export const sendInterviewReportEmail = async (toEmail, userName, interviewDetails, reportLink) => {
  const mailOptions = {
    from: `"InterviewIQ" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `Your Interview Report for ${interviewDetails.role} is Ready!`,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; margin: auto;">
        <h2 style="color: #059669;">Hello ${userName},</h2>
        <p>Great job completing your mock interview for the <strong>${interviewDetails.role}</strong> role!</p>
        <p>Your performance has been evaluated by our AI, and your detailed feedback report is now ready.</p>
        
        <div style="margin: 20px 0; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px; background-color: #f9fafb;">
          <h3 style="margin-top: 0; color: #1f2937;">Interview Summary</h3>
          <p><strong>Overall Score:</strong> <span style="color: #059669; font-weight: bold;">${interviewDetails.finalScore}/10</span></p>
          <p><strong>Experience Level:</strong> ${interviewDetails.experience}</p>
          <p><strong>Interview Mode:</strong> ${interviewDetails.mode}</p>
        </div>

        <p>You can view your detailed performance breakdown, including question-by-question feedback, by clicking the link below:</p>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="${reportLink}" style="display: inline-block; padding: 12px 24px; background-color: #10b981; color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">View Full Report</a>
        </div>
        
        <p style="margin-top: 30px; font-size: 12px; color: #6b7280; text-align: center;">
          This is an automated email. If you wish to stop receiving these notifications, you can update your preferences in your account settings.
        </p>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Report email sent successfully:', info.messageId);
    return true;
  } catch (error) {
    console.error('Error sending report email:', error);
    return false;
  }
};
