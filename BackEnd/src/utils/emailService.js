const { Resend } = require('resend');
const T = require('./emailTemplates');

// Lazy-initialize the Resend client so missing keys only surface at send time
let _client = null;
const resendClient = () => {
  if (!_client) _client = new Resend(process.env.RESEND_API_KEY);
  return _client;
};

const getSender = () =>
  process.env.NODE_ENV === 'production'
    ? (process.env.EMAIL_FROM_PROD || '"iTrainKids" <noreply@itrainkids.com>')
    : (process.env.EMAIL_FROM_DEV  || 'iTrainKids <onboarding@resend.dev>');

const getAdminEmail = () => process.env.ADMIN_EMAIL || 'omid.qazikhil2020@gmail.com';

// ── Core send ──────────────────────────────────────────────────────────────────

/**
 * Base send function — all named helpers go through this.
 * @param {{ to: string|string[], subject: string, html: string, from?: string }} opts
 */
const sendEmail = async ({ to, subject, html, from }) => {
  const sender     = from || getSender();
  const recipients = Array.isArray(to) ? to : [to];

  if (!process.env.RESEND_API_KEY) {
    console.log('\n📧 [DEV] Email suppressed — set RESEND_API_KEY in .env to enable delivery');
    console.log(`   To:      ${recipients.join(', ')}`);
    console.log(`   Subject: ${subject}\n`);
    return { success: true, dev: true };
  }

  const { data, error } = await resendClient().emails.send({
    from: sender,
    to:   recipients,
    subject,
    html,
  });

  if (error) {
    console.error('❌ [Resend] Send failed:', error.message || error);
    throw new Error(error.message || 'Email delivery failed');
  }

  console.log(`✅ [Resend] Sent → ${data?.id}  to: ${recipients.join(', ')}`);
  return { success: true, id: data?.id };
};

// ── Named send functions ───────────────────────────────────────────────────────

/**
 * Admin password reset link.
 * Called by authController.forgotPassword().
 */
const sendPasswordResetEmail = (email, resetToken, adminName) => {
  const resetUrl = `${process.env.ADMIN_URL || 'http://localhost:3000'}/admin/reset-password?token=${resetToken}`;
  return sendEmail({
    to:      email,
    subject: 'Admin Password Reset — iTrainKids',
    html:    T.passwordReset(adminName, resetUrl),
  });
};

/**
 * Admin inbox notification when a contact form is submitted.
 * Called by contactController.submitContact().
 * @param {{ id, name, email, phone, course, message }} submission
 */
const sendContactNotification = (submission) =>
  sendEmail({
    to:      getAdminEmail(),
    subject: `New Contact Form Submission — ${submission.name}`,
    html:    T.contactNotification(submission),
  });

/**
 * Welcome email to a new newsletter subscriber.
 * Called by newsletterController.subscribe().
 */
const sendNewsletterWelcome = (email) =>
  sendEmail({
    to:      email,
    subject: 'Welcome to the iTrainKids Newsletter!',
    html:    T.newsletterWelcome(email),
  });

/**
 * Admin inbox notification when a franchise enquiry is submitted.
 * Called by franchiseController.submitFranchiseEnquiry().
 */
const sendFranchiseNotification = (enquiry) =>
  sendEmail({
    to:      getAdminEmail(),
    subject: `New Franchise Enquiry — ${enquiry.name}`,
    html:    T.franchiseNotification(enquiry),
  });

/**
 * Confirmation email to the user who submitted a franchise enquiry.
 * Called by franchiseController.submitFranchiseEnquiry().
 * @param {{ name: string, email: string }} opts
 */
const sendFranchiseConfirmation = ({ name, email }) =>
  sendEmail({
    to:      email,
    subject: 'We received your franchise enquiry — iTrainKids',
    html:    T.franchiseConfirmation({ name }),
  });

/**
 * Admin inbox notification when a career application is submitted.
 * @param {{ id, name, email, phone, position, message, resumeUrl }} application
 */
const sendCareerNotification = (application) =>
  sendEmail({
    to:      getAdminEmail(),
    subject: `New Career Application — ${application.position} (${application.name})`,
    html:    T.careerNotification(application),
  });

/**
 * Confirmation email to the job applicant.
 * @param {{ name: string, email: string, position: string }} opts
 */
const sendCareerConfirmation = ({ name, email, position }) =>
  sendEmail({
    to:      email,
    subject: 'We received your application — iTrainKids',
    html:    T.careerConfirmation({ name, position }),
  });

// ── Future features — ready to use when the features are built ─────────────────

/**
 * Enrollment confirmation sent to the student/parent.
 * Use when the enrollment feature is implemented.
 * @param {{ studentName, courseName, startDate, venue, email }} enrollment
 */
const sendEnrollmentConfirmation = (enrollment) =>
  sendEmail({
    to:      enrollment.email,
    subject: `Enrollment Confirmed — ${enrollment.courseName}`,
    html:    T.enrollmentConfirmation(enrollment),
  });

/**
 * Event registration confirmation sent to the attendee.
 * Use when event registration is implemented.
 * @param {{ attendeeName, attendeeEmail, eventName, eventDate, venue, ticketRef }} registration
 */
const sendEventRegistrationConfirmation = (registration) =>
  sendEmail({
    to:      registration.attendeeEmail,
    subject: `You're Registered — ${registration.eventName}`,
    html:    T.eventRegistrationConfirmation(registration),
  });

/**
 * Pre-event reminder sent to the attendee.
 * @param {{ attendeeName, attendeeEmail, eventName, eventDate, venue, ticketRef }} registration
 */
const sendEventReminder = (registration) =>
  sendEmail({
    to:      registration.attendeeEmail,
    subject: `Reminder: ${registration.eventName} is coming up!`,
    html:    T.eventReminder(registration),
  });

/**
 * Admin notification when a new event registration is received.
 * @param {{ attendeeName, attendeeEmail, eventName, eventDate, ticketRef }} registration
 */
const sendEventRegistrationAdminNotification = (registration) =>
  sendEmail({
    to:      getAdminEmail(),
    subject: `New Event Registration — ${registration.eventName}`,
    html:    T.eventRegistrationAdminNotification(registration),
  });

/**
 * Direct reply to a contact form submitter.
 * Called by admin contactsController.reply().
 * @param {{ to: string, name: string, subject: string, message: string }} opts
 */
const sendContactReply = ({ to, name, subject, message }) =>
  sendEmail({
    to,
    subject: subject || 'Re: Your Enquiry — iTrainKids',
    html:    T.contactReply({ name, subject, message }),
  });

module.exports = {
  sendEmail,
  sendPasswordResetEmail,
  sendContactNotification,
  sendContactReply,
  sendNewsletterWelcome,
  sendFranchiseNotification,
  sendFranchiseConfirmation,
  sendCareerNotification,
  sendCareerConfirmation,
  sendEnrollmentConfirmation,
  sendEventRegistrationConfirmation,
  sendEventReminder,
  sendEventRegistrationAdminNotification,
};
