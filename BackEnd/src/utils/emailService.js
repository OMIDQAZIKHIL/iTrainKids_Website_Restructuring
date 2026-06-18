const nodemailer = require('nodemailer');

const getTransporter = () => {
  if (!process.env.EMAIL_HOST) return null;
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT) || 587,
    secure: process.env.EMAIL_SECURE === 'true',
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
};

const sendPasswordResetEmail = async (email, resetToken, adminName) => {
  const resetUrl = `${process.env.ADMIN_URL || 'http://localhost:3000'}/admin/reset-password?token=${resetToken}`;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;background:#fff;border-radius:12px;padding:40px;box-shadow:0 4px 24px rgba(0,0,0,.08)">
      <h2 style="color:#0f172a;margin-bottom:4px">Password Reset</h2>
      <p style="color:#475569">Hi ${adminName},</p>
      <p style="color:#475569">You requested a password reset for the iTrainKids Admin Panel.</p>
      <a href="${resetUrl}" style="display:inline-block;background:#6366f1;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;margin:20px 0">Reset Password</a>
      <p style="color:#94a3b8;font-size:13px">This link expires in <strong>1 hour</strong>. If you did not request this, you can safely ignore this email.</p>
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0"/>
      <p style="color:#94a3b8;font-size:12px">iTrainKids Malaysia — Admin Panel</p>
    </div>`;

  const transporter = getTransporter();
  if (!transporter) {
    console.log('\n📧 [DEV] Password Reset Email');
    console.log(`   To:  ${email}`);
    console.log(`   URL: ${resetUrl}\n`);
    return;
  }

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || '"iTrainKids Admin" <noreply@itrainkids.com>',
    to: email,
    subject: 'Admin Password Reset — iTrainKids',
    html,
  });
};

module.exports = { sendPasswordResetEmail };
