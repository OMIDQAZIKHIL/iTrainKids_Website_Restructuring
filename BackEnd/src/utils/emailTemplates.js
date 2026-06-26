// Shared brand design tokens — update here to restyle all emails at once
const C = {
  primary : '#6366f1',
  dark    : '#0f172a',
  body    : '#475569',
  muted   : '#94a3b8',
  border  : '#e2e8f0',
  bg      : '#f8fafc',
};

// ── Primitives ─────────────────────────────────────────────────────────────────

const wrap = (body) => `
<div style="background:${C.bg};padding:40px 20px;font-family:Arial,sans-serif">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:40px;box-shadow:0 4px 24px rgba(0,0,0,.08)">
    <p style="color:${C.primary};font-weight:700;font-size:20px;margin:0 0 28px">iTrainKids</p>
    ${body}
    <hr style="border:none;border-top:1px solid ${C.border};margin:28px 0 20px"/>
    <p style="color:${C.muted};font-size:12px;margin:0">
      iTrainKids Malaysia &mdash;
      <a href="https://itrainkids.com" style="color:${C.primary};text-decoration:none">itrainkids.com</a>
    </p>
  </div>
</div>`;

const btn = (href, text) =>
  `<a href="${href}" style="display:inline-block;background:${C.primary};color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;margin:20px 0;font-size:15px">${text}</a>`;

const row = (label, value) =>
  value
    ? `<tr>
        <td style="padding:9px 14px;color:${C.body};font-weight:600;white-space:nowrap;width:42%;background:${C.bg};border-bottom:1px solid ${C.border}">${label}</td>
        <td style="padding:9px 14px;color:${C.dark};border-bottom:1px solid ${C.border}">${value}</td>
       </tr>`
    : '';

const table = (rows) =>
  `<table style="width:100%;border-collapse:collapse;border-radius:8px;overflow:hidden;margin:16px 0;border:1px solid ${C.border}">
     <tbody>${rows.join('')}</tbody>
   </table>`;

const blockquote = (label, text) =>
  text
    ? `<div style="background:${C.bg};border-left:4px solid ${C.primary};padding:14px 18px;border-radius:0 8px 8px 0;margin:16px 0">
         <p style="color:${C.body};font-weight:600;margin:0 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.5px">${label}</p>
         <p style="color:${C.dark};margin:0;white-space:pre-wrap;line-height:1.6">${text}</p>
       </div>`
    : '';

// ── Templates ──────────────────────────────────────────────────────────────────

/**
 * Admin password reset
 */
const passwordReset = (adminName, resetUrl) =>
  wrap(`
    <h2 style="color:${C.dark};margin:0 0 8px">Password Reset</h2>
    <p style="color:${C.body}">Hi ${adminName},</p>
    <p style="color:${C.body}">You requested a password reset for the iTrainKids Admin Panel.</p>
    ${btn(resetUrl, 'Reset Password')}
    <p style="color:${C.muted};font-size:13px">
      This link expires in <strong>1 hour</strong>.
      If you did not request this, you can safely ignore this email.
    </p>`);

/**
 * Admin notification — new contact form submission
 */
const contactNotification = ({ id, name, email, phone, course, message }) =>
  wrap(`
    <h2 style="color:${C.dark};margin:0 0 8px">New Contact Form Submission</h2>
    <p style="color:${C.body}">A visitor submitted the iTrainKids contact form.</p>
    ${table([
      row('Name',            name),
      row('Email',           `<a href="mailto:${email}" style="color:${C.primary}">${email}</a>`),
      row('Phone',           phone),
      row('Course Interest', course),
      row('Submission ID',   id),
    ])}
    ${blockquote('Message', message)}
    <p style="color:${C.muted};font-size:13px">Manage this submission in your admin dashboard.</p>`);

/**
 * New newsletter subscriber welcome
 */
const newsletterWelcome = (email) =>
  wrap(`
    <h2 style="color:${C.dark};margin:0 0 8px">Welcome to iTrainKids!</h2>
    <p style="color:${C.body}">Thanks for subscribing to the iTrainKids newsletter.</p>
    <p style="color:${C.body}">
      You&rsquo;ll be the first to know about new courses, upcoming events,
      training tips, and exclusive offers from iTrainKids.
    </p>
    <p style="color:${C.muted};font-size:13px">
      Didn&rsquo;t subscribe? You can safely ignore this email.
    </p>`);

/**
 * Admin notification — new franchise enquiry
 */
const franchiseNotification = ({ id, name, email, phone, city, country, investment_budget, message }) =>
  wrap(`
    <h2 style="color:${C.dark};margin:0 0 8px">New Franchise Enquiry</h2>
    <p style="color:${C.body}">A new franchise enquiry was submitted via the iTrainKids website.</p>
    ${table([
      row('Name',              name),
      row('Email',             `<a href="mailto:${email}" style="color:${C.primary}">${email}</a>`),
      row('Phone',             phone),
      row('City',              city || '—'),
      row('Country',           country || '—'),
      row('Investment Budget', investment_budget || '—'),
      row('Submission ID',     id),
    ])}
    ${message ? blockquote('Additional Information', message) : ''}
    <p style="color:${C.muted};font-size:13px">Manage this enquiry in your admin dashboard.</p>`);

/**
 * Confirmation email sent to the franchise enquirer
 */
const franchiseConfirmation = ({ name }) =>
  wrap(`
    <h2 style="color:${C.dark};margin:0 0 8px">Thank You for Your Interest!</h2>
    <p style="color:${C.body}">Hi ${name},</p>
    <p style="color:${C.body}">
      We&rsquo;ve received your franchise enquiry and we&rsquo;re excited to connect with you!
      Our franchise team will review your submission and get back to you within
      <strong>2 business days</strong>.
    </p>
    <p style="color:${C.body}">Here&rsquo;s what happens next:</p>
    <ol style="color:${C.body};padding-left:20px;line-height:1.8">
      <li>Our team reviews your enquiry</li>
      <li>We send you the full <strong>iTrainKids Franchise Offer document</strong></li>
      <li>We schedule a personal briefing call at your convenience</li>
    </ol>
    <p style="color:${C.body}">
      In the meantime, feel free to reach us directly:
    </p>
    ${table([
      row('Email',    '<a href="mailto:info@itrainkids.com" style="color:' + C.primary + '">info@itrainkids.com</a>'),
      row('Phone',    '<a href="tel:+60327330337" style="color:' + C.primary + '">+603 2733 0337</a>'),
      row('WhatsApp', '<a href="https://wa.link/ijjlze" style="color:' + C.primary + '">Chat on WhatsApp</a>'),
    ])}
    <p style="color:${C.muted};font-size:13px">
      This is an automated confirmation. Please do not reply to this email directly —
      use the contact details above to reach our team.
    </p>`);

// ── Future feature stubs ───────────────────────────────────────────────────────
// These templates are ready for use when enrollment and event registration
// features are built out. Plug in the real data shape and they work immediately.

/**
 * Enrollment confirmation — sent to the student/parent
 * @param {{ studentName, courseName, startDate, venue, email }} enrollment
 */
const enrollmentConfirmation = ({ studentName, courseName, startDate, venue, email }) =>
  wrap(`
    <h2 style="color:${C.dark};margin:0 0 8px">Enrollment Confirmed</h2>
    <p style="color:${C.body}">Hi ${studentName},</p>
    <p style="color:${C.body}">
      Your enrollment in <strong>${courseName}</strong> has been confirmed.
      We&rsquo;re looking forward to having you!
    </p>
    ${table([
      row('Course',     courseName),
      row('Start Date', startDate),
      row('Venue',      venue),
      row('Email',      email),
    ])}
    <p style="color:${C.body}">
      If you have any questions before the course starts, feel free to reply to this email.
    </p>`);

/**
 * Event registration confirmation — sent to the attendee
 * @param {{ attendeeName, eventName, eventDate, venue, ticketRef, email }} registration
 */
const eventRegistrationConfirmation = ({ attendeeName, eventName, eventDate, venue, ticketRef }) =>
  wrap(`
    <h2 style="color:${C.dark};margin:0 0 8px">You&rsquo;re Registered!</h2>
    <p style="color:${C.body}">Hi ${attendeeName},</p>
    <p style="color:${C.body}">
      You&rsquo;ve successfully registered for <strong>${eventName}</strong>.
    </p>
    ${table([
      row('Event',     eventName),
      row('Date',      eventDate),
      row('Venue',     venue),
      row('Reference', ticketRef),
    ])}
    <p style="color:${C.body}">We can&rsquo;t wait to see you there!</p>`);

/**
 * Event reminder — sent to the attendee before the event
 * @param {{ attendeeName, eventName, eventDate, venue, ticketRef }} registration
 */
const eventReminder = ({ attendeeName, eventName, eventDate, venue, ticketRef }) =>
  wrap(`
    <h2 style="color:${C.dark};margin:0 0 8px">Event Reminder</h2>
    <p style="color:${C.body}">Hi ${attendeeName},</p>
    <p style="color:${C.body}">
      Just a reminder that <strong>${eventName}</strong> is coming up soon. See you there!
    </p>
    ${table([
      row('Event',     eventName),
      row('Date',      eventDate),
      row('Venue',     venue),
      row('Reference', ticketRef),
    ])}
    <p style="color:${C.body}">
      Questions? Reply to this email and we&rsquo;ll get back to you promptly.
    </p>`);

/**
 * Admin notification — new event registration (sent to admin inbox)
 * @param {{ attendeeName, attendeeEmail, eventName, eventDate, ticketRef }} registration
 */
const eventRegistrationAdminNotification = ({ attendeeName, attendeeEmail, eventName, eventDate, ticketRef }) =>
  wrap(`
    <h2 style="color:${C.dark};margin:0 0 8px">New Event Registration</h2>
    <p style="color:${C.body}">A new attendee registered for an iTrainKids event.</p>
    ${table([
      row('Attendee', attendeeName),
      row('Email',    `<a href="mailto:${attendeeEmail}" style="color:${C.primary}">${attendeeEmail}</a>`),
      row('Event',    eventName),
      row('Date',     eventDate),
      row('Reference', ticketRef),
    ])}
    <p style="color:${C.muted};font-size:13px">Manage registrations in your admin dashboard.</p>`);

/**
 * Reply to a contact form submitter — sent directly to their email
 * @param {{ name, subject, message }} opts
 */
const contactReply = ({ name, subject, message }) =>
  wrap(`
    <h2 style="color:${C.dark};margin:0 0 8px">${subject || 'Re: Your Enquiry'}</h2>
    <p style="color:${C.body}">Hi ${name},</p>
    <p style="color:${C.body}">
      Thank you for reaching out to iTrainKids. Here is our response to your enquiry:
    </p>
    ${blockquote('Our Response', message)}
    <p style="color:${C.body}">
      If you have any further questions, please don&rsquo;t hesitate to get in touch.
      We&rsquo;re happy to help!
    </p>
    <p style="color:${C.muted};font-size:13px">
      This is a reply to your enquiry submitted via iTrainKids.com.
    </p>`);

/**
 * Admin notification — new career application
 * @param {{ id, name, email, phone, position, message, resumeUrl }} application
 */
const careerNotification = ({ name, email, phone, position, message, resumeUrl }) =>
  wrap(`
    <h2 style="color:${C.dark};margin:0 0 8px">New Career Application</h2>
    <p style="color:${C.body}">A new job application has been submitted via the iTrainKids website.</p>
    ${table([
      row('Name',     name),
      row('Email',    `<a href="mailto:${email}" style="color:${C.primary}">${email}</a>`),
      row('Phone',    phone  || '—'),
      row('Position', position),
      row('Resume',   resumeUrl ? `<a href="${process.env.BACKEND_URL || 'http://localhost:5000'}${resumeUrl}" style="color:${C.primary}">Download CV</a>` : 'Not provided'),
    ])}
    ${blockquote('Cover Letter / Message', message)}
    <p style="color:${C.muted};font-size:13px">
      Review this application in the <a href="${process.env.ADMIN_URL || 'http://localhost:3000'}/admin/careers" style="color:${C.primary}">Admin Dashboard → Career Applications</a>.
    </p>`);

/**
 * Confirmation email to the job applicant
 * @param {{ name: string, position: string }} opts
 */
const careerConfirmation = ({ name, position }) =>
  wrap(`
    <h2 style="color:${C.dark};margin:0 0 8px">Application Received!</h2>
    <p style="color:${C.body}">Hi ${name},</p>
    <p style="color:${C.body}">
      Thank you for applying to join the iTrainKids team. We&rsquo;ve received your application
      for <strong>${position}</strong> and our HR team will review it carefully.
    </p>
    <p style="color:${C.body}">
      We aim to respond to all applications within <strong>5 business days</strong>.
      If your profile matches what we&rsquo;re looking for, we&rsquo;ll reach out to arrange next steps.
    </p>
    <div style="background:#f0f7ff;border-left:4px solid ${C.primary};padding:14px 18px;border-radius:0 8px 8px 0;margin:20px 0">
      <p style="color:${C.dark};font-weight:700;margin:0 0 4px">What happens next?</p>
      <ol style="color:${C.body};margin:0;padding-left:18px;line-height:2">
        <li>Our HR team reviews your application</li>
        <li>Shortlisted candidates are contacted for an interview</li>
        <li>Final interview and offer stage</li>
      </ol>
    </div>
    <p style="color:${C.body}">
      In the meantime, feel free to explore what we do at
      <a href="https://itrainkids.com" style="color:${C.primary}">itrainkids.com</a>.
    </p>
    <p style="color:${C.muted};font-size:13px">
      Questions? Email us at
      <a href="mailto:info@itrainkids.com" style="color:${C.primary}">info@itrainkids.com</a>
    </p>`);

module.exports = {
  passwordReset,
  contactNotification,
  contactReply,
  newsletterWelcome,
  franchiseNotification,
  franchiseConfirmation,
  careerNotification,
  careerConfirmation,
  enrollmentConfirmation,
  eventRegistrationConfirmation,
  eventReminder,
  eventRegistrationAdminNotification,
};
