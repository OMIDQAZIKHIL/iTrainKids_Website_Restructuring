import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, ChevronRight, CheckCircle, Globe, Users, BookOpen,
  TrendingUp, Phone, Mail, MessageCircle, MapPin, Star, Award,
  Briefcase, LifeBuoy, Layers, Zap, AlertCircle, Send,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { franchiseApi } from '../services/api';
import './FranchisePage.css';

/* ── Static data ── */
const STATS = [
  { value: '10K+', label: 'Students Trained',    icon: <Users    size={20} />, color: '#0a55c5' },
  { value: '10+',  label: 'Locations Worldwide', icon: <Globe    size={20} />, color: '#ff0062' },
  { value: '5+',   label: 'Countries',            icon: <MapPin   size={20} />, color: '#ffc700' },
  { value: '10+',  label: 'STEM Programs',        icon: <BookOpen size={20} />, color: '#01956a' },
];

const WHY_ITEMS = [
  {
    icon: <TrendingUp size={24} />, color: '#0a55c5',
    title: 'Fast-Growing EdTech Market',
    desc: 'The global coding education market is projected to exceed USD 20 billion by 2030. iTrainKids puts you at the forefront of this explosive growth.',
  },
  {
    icon: <Award size={24} />, color: '#ff0062',
    title: 'Proven Brand & Curriculum',
    desc: 'Leverage a recognised brand trusted by 10,000+ students across 5+ countries, with a battle-tested, award-worthy curriculum already built for you.',
  },
  {
    icon: <Layers size={24} />, color: '#ffc700',
    title: 'Multiple Revenue Streams',
    desc: 'Tuition classes, school workshops, corporate STEM programmes, holiday camps — diversified income sources built into the franchise model.',
  },
  {
    icon: <LifeBuoy size={24} />, color: '#01956a',
    title: 'End-to-End Support',
    desc: 'From site setup to instructor training to ongoing marketing — our dedicated franchise team walks with you every step of the way.',
  },
];

const PACKAGE = [
  { icon: '📚', title: 'Full Curriculum Library',       desc: '10+ programmes with lesson plans, project files, and instructor guides — updated continuously.' },
  { icon: '🎓', title: 'Instructor Training Programme', desc: 'Comprehensive onboarding and certification training for all your educators before day one.' },
  { icon: '🖥️', title: 'Technology Platform Access',    desc: 'Branded learning management system, student portal, and class scheduling tools.' },
  { icon: '📣', title: 'Marketing & Branding Kit',      desc: 'Ready-to-use social templates, banners, flyers, and digital assets in our brand identity.' },
  { icon: '🤝', title: 'Dedicated Franchise Manager',   desc: 'A named point of contact from HQ to support you with operations, growth, and challenges.' },
  { icon: '🔄', title: 'Ongoing Updates & New Programs',desc: 'Access every new program launch and curriculum update at no extra cost for the life of your franchise.' },
];

const STEPS = [
  { n: '01', title: 'Submit Enquiry',        desc: 'Fill in the form below or WhatsApp us to express your interest. Our team responds within 48 hours.' },
  { n: '02', title: 'Franchise Briefing',    desc: 'A virtual or in-person session where we walk you through the full franchise model, numbers, and opportunity.' },
  { n: '03', title: 'Review the Offer',      desc: 'Download and review the iTrainKids Franchise Offer document — take your time, ask all the questions.' },
  { n: '04', title: 'Sign the Agreement',    desc: 'Once aligned, we formalise the partnership with a clear and transparent franchise agreement.' },
  { n: '05', title: 'Training & Setup',      desc: 'Attend full onboarding training, set up your centre, and get your instructors certified.' },
  { n: '06', title: 'Launch Your Centre!',   desc: 'Open your doors backed by a launch marketing campaign and full HQ support from day one.' },
];

const TESTIMONIALS = [
  {
    quote: 'Joining iTrainKids as a franchisee was the best business decision I have made. The support from HQ is unmatched and the demand from parents is real.',
    name: 'Hafizuddin Ramli', role: 'Franchisee — Johor Bahru', avatar: 'H',
  },
  {
    quote: 'The curriculum is already world-class — I did not need to build anything. I just focused on running the centre and growing the student base.',
    name: 'Lim Wei Xin', role: 'Franchisee — Kuala Lumpur', avatar: 'L',
  },
];

/* ── Component ── */
export default function FranchisePage() {
  const [form, setForm] = useState({
    name: '', email: '', phone: '', city: '', investment_budget: '', message: '',
  });
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [errMsg, setErrMsg] = useState('');

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setStatus('loading');
    setErrMsg('');
    try {
      await franchiseApi.submit(form);
      setStatus('success');
      setForm({ name: '', email: '', phone: '', city: '', investment_budget: '', message: '' });
    } catch (err) {
      setErrMsg(err.message || 'Something went wrong. Please try again.');
      setStatus('error');
    }
  };

  return (
    <div className="fr">
      <Navbar />

      {/* ── Hero ── */}
      <section className="fr-hero">
        <div className="fr-hero-bg" aria-hidden="true">
          <div className="fr-hero-grid" />
          <div className="fr-hero-glow fr-hero-glow--l" />
          <div className="fr-hero-glow fr-hero-glow--r" />
        </div>

        <div className="wrap fr-hero-inner">
          {/* Left col */}
          <div className="fr-hero-left">
            <Link to="/" className="fr-back"><ArrowLeft size={15} /> Back to Home</Link>

            <div className="fr-hero-badge">
              <span className="fr-hero-badge-dot" /> Now Accepting Franchise Applications
            </div>

            <h1 className="fr-hero-title">
              Own an <span className="fr-accent">iTrainKids</span><br />Franchise
            </h1>
            <p className="fr-hero-tagline">
              Join a fast-growing EdTech brand trusted by 10,000+ students across 5 countries.
              Build a profitable centre. Change children's futures.
            </p>

            <div className="fr-hero-actions">
              <a href="#enquire" className="btn fr-btn-primary">
                Download Franchise Offer <ChevronRight size={16} />
              </a>
              <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="btn fr-btn-wa">
                <MessageCircle size={15} /> WhatsApp Us
              </a>
            </div>

            <div className="fr-stats">
              {STATS.map(s => (
                <div key={s.label} className="fr-stat" style={{ '--fs': s.color }}>
                  <div className="fr-stat-icon">{s.icon}</div>
                  <div className="fr-stat-val">{s.value}</div>
                  <div className="fr-stat-lbl">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right col — franchise image */}
          <div className="fr-hero-right">
            <div className="fr-hero-img-wrap">
              <img
                src="https://images.unsplash.com/photo-1584697964190-7383cbee8277?auto=format&fit=crop&w=800&q=80"
                alt="iTrainKids Franchise Centre"
                className="fr-hero-img"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── Why iTrainKids ── */}
      <section className="fr-section">
        <div className="wrap">
          <div className="fr-section-header">
            <div className="fr-eyebrow">The Opportunity</div>
            <h2 className="fr-section-title">Why Franchise with <span className="fr-accent">iTrainKids?</span></h2>
            <p className="fr-section-sub">
              EdTech is the fastest-growing education segment globally. iTrainKids gives you a
              proven playbook, a recognised brand, and a full support system to win your local market.
            </p>
          </div>

          <div className="fr-why-grid">
            {WHY_ITEMS.map((w, i) => (
              <div key={i} className="fr-why-card" style={{ '--why-color': w.color }}>
                <div className="fr-why-icon">{w.icon}</div>
                <h3 className="fr-why-title">{w.title}</h3>
                <p className="fr-why-desc">{w.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── What You Get ── */}
      <section className="fr-section fr-package-section">
        <div className="wrap">
          <div className="fr-section-header">
            <div className="fr-eyebrow">Franchise Package</div>
            <h2 className="fr-section-title">Everything You Need to <span className="fr-accent">Launch & Grow</span></h2>
            <p className="fr-section-sub">
              We hand you the keys. Curriculum, training, tech, marketing, and ongoing support —
              all included in your franchise package from day one.
            </p>
          </div>

          <div className="fr-package-grid">
            {PACKAGE.map((p, i) => (
              <div key={i} className="fr-package-card">
                <span className="fr-package-icon">{p.icon}</span>
                <div>
                  <div className="fr-package-title">{p.title}</div>
                  <div className="fr-package-desc">{p.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className="fr-section fr-steps-section">
        <div className="wrap">
          <div className="fr-section-header">
            <div className="fr-eyebrow">The Process</div>
            <h2 className="fr-section-title">Your Path from <span className="fr-accent">Enquiry to Launch</span></h2>
            <p className="fr-section-sub">
              Six clear steps from your first message to opening day. No guesswork — just a structured journey.
            </p>
          </div>

          <div className="fr-steps">
            {STEPS.map((s, i) => (
              <div key={i} className="fr-step">
                <div className="fr-step-num">{s.n}</div>
                <div className="fr-step-body">
                  <div className="fr-step-title">{s.title}</div>
                  <div className="fr-step-desc">{s.desc}</div>
                </div>
                {i < STEPS.length - 1 && <div className="fr-step-line" aria-hidden="true" />}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="fr-section">
        <div className="wrap">
          <div className="fr-section-header">
            <div className="fr-eyebrow">Franchisee Stories</div>
            <h2 className="fr-section-title">Hear from Our <span className="fr-accent">Partners</span></h2>
          </div>
          <div className="fr-testi-grid">
            {TESTIMONIALS.map((t, i) => (
              <div key={i} className="fr-testi-card">
                <div className="fr-testi-stars">
                  {[...Array(5)].map((_, s) => <Star key={s} size={14} fill="currentColor" />)}
                </div>
                <p className="fr-testi-quote">"{t.quote}"</p>
                <div className="fr-testi-who">
                  <div className="fr-testi-avatar">{t.avatar}</div>
                  <div>
                    <div className="fr-testi-name">{t.name}</div>
                    <div className="fr-testi-role">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Enquiry / CTA ── */}
      <section className="fr-enquire-section" id="enquire">
        <div className="fr-enquire-bg" aria-hidden="true">
          <div className="fr-enquire-glow" />
        </div>
        <div className="wrap fr-enquire-inner">

          {/* Left — text */}
          <div className="fr-enquire-text">
            <div className="fr-eyebrow fr-eyebrow--light">Get Started</div>
            <h2 className="fr-enquire-title">
              Download the iTrainKids<br /><span className="fr-accent-light">Franchise Offer</span>
            </h2>
            <p className="fr-enquire-sub">
              Fill in the form and our franchise team will send you the full offer document and reach
              out to arrange a personal briefing — no commitment required.
            </p>

            <div className="fr-enquire-contacts">
              <a href="mailto:info@itrainkids.com" className="fr-contact-row">
                <Mail size={16} /> info@itrainkids.com
              </a>
              <a href="tel:+60327330337" className="fr-contact-row">
                <Phone size={16} /> +603 2733 0337
              </a>
              <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="fr-contact-row">
                <MessageCircle size={16} /> WhatsApp Us
              </a>
              <div className="fr-contact-row fr-contact-addr">
                <MapPin size={16} />
                <span>C-L19-08, KL Trillion, 338 Jalan Tun Razak,<br />50400 Kuala Lumpur</span>
              </div>
            </div>
          </div>

          {/* Right — form */}
          <div className="fr-form-wrap">
            {status === 'success' ? (
              <div className="fr-form-success">
                <CheckCircle size={40} className="fr-success-icon" />
                <h3>Thank You!</h3>
                <p>
                  We've received your enquiry and will send you the franchise offer document
                  within 48 hours. Check your inbox for a confirmation email.
                </p>
                <button className="btn fr-btn-ghost" onClick={() => setStatus('idle')}>
                  Submit another enquiry
                </button>
              </div>
            ) : (
              <form className="fr-form" onSubmit={handleSubmit}>
                <h3 className="fr-form-title">Request Franchise Info Pack</h3>
                <p className="fr-form-sub">Our team responds within 48 hours.</p>

                <div className="fr-field">
                  <label className="fr-label">Full Name <span className="fr-req">*</span></label>
                  <input
                    className="fr-input" name="name" type="text"
                    placeholder="Your full name"
                    value={form.name} onChange={handleChange} required
                  />
                </div>
                <div className="fr-field">
                  <label className="fr-label">Email Address <span className="fr-req">*</span></label>
                  <input
                    className="fr-input" name="email" type="email"
                    placeholder="your@email.com"
                    value={form.email} onChange={handleChange} required
                  />
                </div>
                <div className="fr-field">
                  <label className="fr-label">Phone / WhatsApp <span className="fr-req">*</span></label>
                  <input
                    className="fr-input" name="phone" type="tel"
                    placeholder="+60 12 345 6789"
                    value={form.phone} onChange={handleChange} required
                  />
                </div>
                <div className="fr-field">
                  <label className="fr-label">Preferred City / Location</label>
                  <input
                    className="fr-input" name="city" type="text"
                    placeholder="e.g. Kuala Lumpur, Penang, Johor Bahru"
                    value={form.city} onChange={handleChange}
                  />
                </div>
                <div className="fr-field">
                  <label className="fr-label">Investment Budget (approx.)</label>
                  <select className="fr-input" name="investment_budget" value={form.investment_budget} onChange={handleChange}>
                    <option value="">Select a range…</option>
                    <option value="Under MYR 50,000">Under MYR 50,000</option>
                    <option value="MYR 50,000 – 100,000">MYR 50,000 – 100,000</option>
                    <option value="MYR 100,000 – 200,000">MYR 100,000 – 200,000</option>
                    <option value="MYR 200,000 – 500,000">MYR 200,000 – 500,000</option>
                    <option value="Above MYR 500,000">Above MYR 500,000</option>
                    <option value="Open to discuss">Open to discuss</option>
                  </select>
                </div>
                <div className="fr-field">
                  <label className="fr-label">Message / Additional Information</label>
                  <textarea
                    className="fr-input fr-textarea" name="message"
                    placeholder="Tell us about your business background, motivation, or any questions you have…"
                    value={form.message} onChange={handleChange}
                    rows={4}
                  />
                </div>

                {status === 'error' && (
                  <div className="fr-error-box">
                    <AlertCircle size={14} /> {errMsg}
                  </div>
                )}

                <button type="submit" className="btn fr-btn-submit" disabled={status === 'loading'}>
                  {status === 'loading'
                    ? <><span className="fr-spinner" /> Sending…</>
                    : <>Send Enquiry <ChevronRight size={16} /></>}
                </button>
                <p className="fr-form-note">No spam. No commitment. Just a friendly conversation.</p>
              </form>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
