import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, ChevronRight, CheckCircle, MapPin, Clock, Briefcase,
  Heart, Zap, Users, BookOpen, Coffee, Globe, Star, Mail, Phone,
  MessageCircle, Paperclip, X, AlertCircle,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { careersApi } from '../services/api';
import './CareersPage.css';

const PERKS = [
  { icon: <Heart size={22} />, color: '#ff0062', title: 'Mission-Driven Work', desc: 'Every day you help children build real skills for the future. Your work has direct, visible impact.' },
  { icon: <BookOpen size={22} />, color: '#0a55c5', title: 'Continuous Learning', desc: 'Access to all iTrainKids programmes, internal training, and external professional development budget.' },
  { icon: <Clock size={22} />, color: '#ffc700', title: 'Flexible Arrangements', desc: 'Hybrid and part-time options available for many roles. We respect your time and personal commitments.' },
  { icon: <Users size={22} />, color: '#01956a', title: 'Collaborative Culture', desc: 'A tight-knit team of educators and technologists who support one another and celebrate wins together.' },
  { icon: <Zap size={22} />, color: '#ff0062', title: 'Fast Growth', desc: 'A rapidly expanding brand across Malaysia and Southeast Asia — grow your career as the company grows.' },
  { icon: <Coffee size={22} />, color: '#0a55c5', title: 'Great Environment', desc: 'Modern workspace, team lunches, and an office culture built around positivity, creativity, and fun.' },
];

const JOBS = [
  {
    id: 1,
    title: 'STEAM Instructor',
    type: 'Full-time / Part-time',
    location: 'KL Trillion, Kuala Lumpur',
    department: 'Education',
    color: '#0a55c5',
    description: 'Deliver hands-on coding and STEAM programmes to children aged 7–17. You will plan lessons, mentor students, and inspire the next generation of innovators.',
    requirements: [
      'Passionate about technology and education',
      'Experience with coding (Scratch, Python, or similar)',
      'Strong communication skills with children and parents',
      'Diploma or Degree in any field (Education / CS preferred)',
    ],
  },
  {
    id: 2,
    title: 'Frontend Developer',
    type: 'Full-time',
    location: 'KL Trillion, Kuala Lumpur',
    department: 'Technology',
    color: '#ff0062',
    description: 'Build and maintain the iTrainKids web platform and student-facing tools using React. Work closely with the product and education teams to create delightful learning experiences.',
    requirements: [
      'Proficient in React, HTML, CSS, and JavaScript',
      'Eye for clean, responsive UI design',
      '1+ years of professional frontend experience',
      'Familiarity with REST APIs and Git',
    ],
  },
  {
    id: 3,
    title: 'Marketing Executive',
    type: 'Full-time',
    location: 'KL Trillion, Kuala Lumpur',
    department: 'Marketing',
    color: '#ffc700',
    description: 'Drive awareness and enrolment through digital and community channels. Own social media, content creation, paid ads, and partnership campaigns for iTrainKids Malaysia.',
    requirements: [
      'Degree in Marketing, Communications, or related field',
      'Hands-on experience with Meta Ads, Google Ads, or TikTok',
      'Strong copywriting and visual storytelling skills',
      'Data-driven mindset — comfortable with analytics dashboards',
    ],
  },
  {
    id: 4,
    title: 'Operations Coordinator',
    type: 'Full-time',
    location: 'KL Trillion, Kuala Lumpur',
    department: 'Operations',
    color: '#01956a',
    description: 'Keep day-to-day operations running smoothly across scheduling, student enrolment, centre logistics, and franchise coordination.',
    requirements: [
      'Strong organisational and multi-tasking abilities',
      'Excellent written and verbal communication in English and Bahasa Malaysia',
      'Experience with CRM tools or student management systems is a plus',
      'Proactive problem-solver who thrives in a fast-paced environment',
    ],
  },
];

const VALUES = [
  { icon: '🚀', title: 'Innovate Always', desc: 'We challenge the status quo in education every single day.' },
  { icon: '🤝', title: 'Together We Grow', desc: 'Every team member\'s growth is the company\'s growth.' },
  { icon: '💡', title: 'Lead with Curiosity', desc: 'We hire people who never stop asking "what if?"' },
  { icon: '🌍', title: 'Impact at Scale', desc: 'Our work reaches children across Malaysia and beyond.' },
];

export default function CareersPage() {
  const [openJob, setOpenJob]   = useState(null);
  const [form, setForm]         = useState({ name: '', email: '', phone: '', position: '', message: '' });
  const [resume, setResume]     = useState(null);
  const [loading, setLoading]   = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError]       = useState('');
  const fileRef = useRef(null);

  const handleChange = e => {
    setError('');
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleFile = e => {
    const f = e.target.files[0];
    if (!f) return;
    const allowedTypes = ['application/pdf', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(f.type))
      return setError('Please upload a PDF or Word document (.pdf, .doc, .docx)');
    if (f.size > 10 * 1024 * 1024)
      return setError('File must be under 10 MB');
    setResume(f);
    setError('');
  };

  const removeFile = () => {
    setResume(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await careersApi.submit({ ...form, resume: resume || undefined });
      setSubmitted(true);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cr">
      <Navbar />

      {/* ── Hero ── */}
      <section className="cr-hero">
        <div className="cr-hero-bg" aria-hidden="true">
          <div className="cr-hero-grid" />
          <div className="cr-hero-glow cr-hero-glow--l" />
          <div className="cr-hero-glow cr-hero-glow--r" />
        </div>

        <div className="wrap cr-hero-inner">
          <Link to="/" className="cr-back"><ArrowLeft size={15} /> Back to Home</Link>

          <div className="cr-hero-badge">
            <span className="cr-hero-badge-dot" /> We're Hiring — Join the Mission
          </div>

          <h1 className="cr-hero-title">
            Build the Future of<br />
            <span className="cr-accent">Children's Education</span>
          </h1>

          <p className="cr-hero-sub">
            iTrainKids is on a mission to empower every child with the skills of tomorrow —
            coding, creativity, and critical thinking. Join a team that turns that mission into
            reality, one class at a time.
          </p>

          <div className="cr-hero-actions">
            <a href="#openings" className="btn cr-btn-primary">
              View Open Roles <ChevronRight size={16} />
            </a>
            <a href="#apply" className="btn cr-btn-ghost">
              Submit Application
            </a>
          </div>

          <div className="cr-hero-stats">
            {[
              { val: '10K+', lbl: 'Students Impacted' },
              { val: '10+',  lbl: 'Locations' },
              { val: '5+',   lbl: 'Countries' },
              { val: '4.9★', lbl: 'Team Rating' },
            ].map(s => (
              <div key={s.lbl} className="cr-stat">
                <div className="cr-stat-val">{s.val}</div>
                <div className="cr-stat-lbl">{s.lbl}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Our Values ── */}
      <section className="cr-section">
        <div className="wrap">
          <div className="cr-section-header">
            <div className="cr-eyebrow">Our Culture</div>
            <h2 className="cr-section-title">What Drives <span className="cr-accent">iTrainKids</span></h2>
            <p className="cr-section-sub">
              We're a team united by a belief that every child deserves access to world-class
              technology education. These values guide every decision we make.
            </p>
          </div>
          <div className="cr-values-grid">
            {VALUES.map((v, i) => (
              <div key={i} className="cr-value-card">
                <div className="cr-value-icon">{v.icon}</div>
                <h3 className="cr-value-title">{v.title}</h3>
                <p className="cr-value-desc">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Perks & Benefits ── */}
      <section className="cr-section cr-perks-section">
        <div className="wrap">
          <div className="cr-section-header">
            <div className="cr-eyebrow">Why Work Here</div>
            <h2 className="cr-section-title">Perks & <span className="cr-accent">Benefits</span></h2>
            <p className="cr-section-sub">
              We take care of our team so our team can take care of our students.
            </p>
          </div>
          <div className="cr-perks-grid">
            {PERKS.map((p, i) => (
              <div key={i} className="cr-perk-card" style={{ '--pc': p.color }}>
                <div className="cr-perk-icon">{p.icon}</div>
                <h3 className="cr-perk-title">{p.title}</h3>
                <p className="cr-perk-desc">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Open Positions ── */}
      <section className="cr-section" id="openings">
        <div className="wrap">
          <div className="cr-section-header">
            <div className="cr-eyebrow">Join the Team</div>
            <h2 className="cr-section-title">Open <span className="cr-accent">Positions</span></h2>
            <p className="cr-section-sub">
              Don't see your role? We're always open to exceptional people — send us your CV anyway.
            </p>
          </div>

          <div className="cr-jobs">
            {JOBS.map(job => (
              <div key={job.id} className="cr-job-card" style={{ '--jc': job.color }}>
                <div className="cr-job-header">
                  <div className="cr-job-meta">
                    <span className="cr-job-dept" style={{ background: job.color + '22', color: job.color }}>
                      {job.department}
                    </span>
                    <h3 className="cr-job-title">{job.title}</h3>
                    <div className="cr-job-tags">
                      <span className="cr-job-tag"><Clock size={12} /> {job.type}</span>
                      <span className="cr-job-tag"><MapPin size={12} /> {job.location}</span>
                    </div>
                  </div>
                  <button
                    className="cr-job-toggle"
                    onClick={() => setOpenJob(openJob === job.id ? null : job.id)}
                    aria-expanded={openJob === job.id}
                  >
                    {openJob === job.id ? 'Hide Details' : 'View Details'}
                    <ChevronRight size={15} className={`cr-chevron ${openJob === job.id ? 'open' : ''}`} />
                  </button>
                </div>

                {openJob === job.id && (
                  <div className="cr-job-body">
                    <p className="cr-job-desc">{job.description}</p>
                    <div className="cr-job-reqs">
                      <h4>What We're Looking For</h4>
                      <ul>
                        {job.requirements.map((r, i) => (
                          <li key={i}><CheckCircle size={14} /> {r}</li>
                        ))}
                      </ul>
                    </div>
                    <a href="#apply" className="btn cr-btn-apply" onClick={() => setForm(f => ({ ...f, position: job.title }))}>
                      Apply for This Role <ChevronRight size={15} />
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Application Form ── */}
      <section className="cr-apply-section" id="apply">
        <div className="cr-apply-bg" aria-hidden="true">
          <div className="cr-apply-glow" />
        </div>
        <div className="wrap cr-apply-inner">

          <div className="cr-apply-text">
            <div className="cr-eyebrow cr-eyebrow--light">Get Started</div>
            <h2 className="cr-apply-title">
              Ready to Make<br /><span className="cr-accent-light">an Impact?</span>
            </h2>
            <p className="cr-apply-sub">
              Fill in the form and our team will review your application and get back to
              you within 5 business days. We read every submission.
            </p>

            <div className="cr-apply-contacts">
              <a href="mailto:info@itrainkids.com" className="cr-contact-row">
                <Mail size={16} /> info@itrainkids.com
              </a>
              <a href="tel:+60327330337" className="cr-contact-row">
                <Phone size={16} /> +603 2733 0337
              </a>
              <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="cr-contact-row">
                <MessageCircle size={16} /> WhatsApp Us
              </a>
              <div className="cr-contact-row cr-contact-addr">
                <MapPin size={16} />
                <span>C-L19-08, KL Trillion, 338 Jalan Tun Razak,<br />50400 Kuala Lumpur</span>
              </div>
            </div>
          </div>

          <div className="cr-form-wrap">
            {submitted ? (
              <div className="cr-form-success">
                <CheckCircle size={44} className="cr-success-icon" />
                <h3>Application Received!</h3>
                <p>
                  Thank you for your interest in joining iTrainKids. Our HR team will review
                  your application and reach out within 5 business days.
                </p>
                <button className="cr-ghost-btn" onClick={() => setSubmitted(false)}>
                  Submit another application
                </button>
              </div>
            ) : (
              <form className="cr-form" onSubmit={handleSubmit}>
                <h3 className="cr-form-title">Submit Your Application</h3>
                <p className="cr-form-sub">Our HR team responds within 5 business days.</p>

                <div className="cr-field">
                  <label className="cr-label">Full Name <span className="cr-req">*</span></label>
                  <input className="cr-input" name="name" type="text"
                    placeholder="Your full name"
                    value={form.name} onChange={handleChange} required />
                </div>

                <div className="cr-field">
                  <label className="cr-label">Email Address <span className="cr-req">*</span></label>
                  <input className="cr-input" name="email" type="email"
                    placeholder="your@email.com"
                    value={form.email} onChange={handleChange} required />
                </div>

                <div className="cr-field">
                  <label className="cr-label">Phone / WhatsApp</label>
                  <input className="cr-input" name="phone" type="tel"
                    placeholder="+60 12 345 6789"
                    value={form.phone} onChange={handleChange} />
                </div>

                <div className="cr-field">
                  <label className="cr-label">Position Applying For <span className="cr-req">*</span></label>
                  <select className="cr-input cr-select" name="position"
                    value={form.position} onChange={handleChange} required>
                    <option value="">Select a position…</option>
                    {JOBS.map(j => <option key={j.id} value={j.title}>{j.title}</option>)}
                    <option value="General Application">General Application</option>
                  </select>
                </div>

                <div className="cr-field">
                  <label className="cr-label">Cover Letter / Message</label>
                  <textarea className="cr-input cr-textarea" name="message"
                    placeholder="Share a bit about your experience, why you'd love to join iTrainKids, and any relevant skills…"
                    rows={4}
                    value={form.message} onChange={handleChange} />
                </div>

                <div className="cr-field">
                  <label className="cr-label">CV / Resume <span className="cr-optional">(optional)</span></label>
                  {resume ? (
                    <div className="cr-file-chosen">
                      <Paperclip size={14} />
                      <span className="cr-file-name">{resume.name}</span>
                      <span className="cr-file-size">({(resume.size / 1024).toFixed(0)} KB)</span>
                      <button type="button" className="cr-file-remove" onClick={removeFile} aria-label="Remove file">
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <button type="button" className="cr-file-btn" onClick={() => fileRef.current?.click()}>
                      <Paperclip size={15} /> Attach CV / Resume
                    </button>
                  )}
                  <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" className="cr-file-hidden"
                    onChange={handleFile} />
                  <p className="cr-file-hint">PDF or Word, max 10 MB</p>
                </div>

                {error && (
                  <div className="cr-form-error">
                    <AlertCircle size={15} /> {error}
                  </div>
                )}

                <button type="submit" className="cr-btn-submit" disabled={loading}>
                  {loading
                    ? <><span className="cr-spinner" /> Sending…</>
                    : <>Send Application <ChevronRight size={16} /></>}
                </button>
                <p className="cr-form-note">No spam. Every application is personally reviewed.</p>
              </form>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
