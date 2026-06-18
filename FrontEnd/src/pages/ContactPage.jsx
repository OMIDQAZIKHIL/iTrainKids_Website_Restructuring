import React, { useState } from 'react';
import {
  Send, CheckCircle, AlertCircle,
  MessageCircle, Phone, Mail, MapPin, Clock,
  Users, Star, Globe,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { contactApi } from '../services/api';
import { COURSES } from '../data/courses';
import './ContactPage.css';

const QUICK_ACTIONS = [
  { icon: <MessageCircle size={22} />, color: '#01956a', label: 'WhatsApp',  sub: 'Fastest reply',       href: 'https://wa.link/ijjlze',              external: true },
  { icon: <Phone         size={22} />, color: '#0a55c5', label: 'Call Us',   sub: '+603 2733 0337',      href: 'tel:+60327330337' },
  { icon: <Mail          size={22} />, color: '#ff0062', label: 'Email',     sub: 'info@itrainkids.com', href: 'mailto:info@itrainkids.com' },
  { icon: <MapPin        size={22} />, color: '#ffc700', label: 'Visit Us',  sub: 'KL Trillion, KL',     href: 'https://maps.google.com/?q=KL+Trillion+338+Jalan+Tun+Razak+Kuala+Lumpur', external: true },
];

const TRUST = [
  { icon: <Users size={16} />, value: '10,000+', label: 'Happy Students' },
  { icon: <Clock size={16} />, value: '< 24h',   label: 'Response Time'  },
  { icon: <Star  size={16} />, value: '4.8 ★',   label: 'Avg. Rating'    },
  { icon: <Globe size={16} />, value: '5+',       label: 'Countries'      },
];

const SOCIALS = [
  { label: 'Facebook',  href: 'https://web.facebook.com/itrain.kids',      icon: '📘' },
  { label: 'Instagram', href: 'https://www.instagram.com/itrainkids_my/',   icon: '📷' },
  { label: 'TikTok',    href: 'https://www.tiktok.com/@itrainkidsmalaysia', icon: '🎵' },
  { label: 'LinkedIn',  href: 'https://my.linkedin.com/company/itrainkids', icon: '💼' },
];

export default function ContactPage() {
  const [f,   setF]   = useState({ name: '', email: '', phone: '', course: '', message: '' });
  const [st,  setSt]  = useState('idle');
  const [err, setErr] = useState('');

  const upd    = e => setF(p => ({ ...p, [e.target.name]: e.target.value }));
  const submit = async e => {
    e.preventDefault(); setSt('loading');
    try {
      await contactApi.submit(f);
      setSt('success');
      setF({ name: '', email: '', phone: '', course: '', message: '' });
    } catch (er) { setErr(er.message); setSt('error'); }
  };

  return (
    <div className="cp-page">
      <Navbar />

      {/* ── Hero ── */}
      <section className="cp-hero">
        <div className="cp-hero-bg" aria-hidden="true">
          <div className="cp-hero-grid" />
          <div className="cp-glow cp-glow--tl" />
          <div className="cp-glow cp-glow--br" />
        </div>

        <div className="cp-hero-content">
          <div className="cp-hero-badge">
            <span className="cp-badge-dot" /> We reply within 24 hours
          </div>
          <h1 className="cp-hero-title">Get in <span className="cp-accent">Touch</span></h1>
          <p className="cp-hero-sub">
            Enrol your child, ask about programmes, or explore a partnership —
            our team is ready and happy to help.
          </p>
          <div className="cp-actions">
            {QUICK_ACTIONS.map(a => (
              <a key={a.label} href={a.href}
                target={a.external ? '_blank' : undefined}
                rel={a.external ? 'noopener noreferrer' : undefined}
                className="cp-action" style={{ '--ca': a.color }}>
                <div className="cp-action-icon">{a.icon}</div>
                <div className="cp-action-label">{a.label}</div>
                <div className="cp-action-sub">{a.sub}</div>
              </a>
            ))}
          </div>
        </div>

        <div className="cp-trust-strip">
          <div className="cp-trust-inner">
            {TRUST.map(t => (
              <div key={t.label} className="cp-trust-item">
                <span className="cp-trust-icon">{t.icon}</span>
                <span className="cp-trust-val">{t.value}</span>
                <span className="cp-trust-lbl">{t.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Body ── */}
      <section className="cp-body">
        <div className="cp-body-inner">

          {/* Left */}
          <div className="cp-left">
            <div className="cp-eyebrow">Contact Details</div>
            <h2 className="cp-left-title">We're Always Here</h2>
            <p className="cp-left-sub">
              Reach us through any channel and we'll get back to you promptly.
            </p>

            <div className="cp-detail-list">
              {[
                { cd:'#01956a', icon:<MessageCircle size={17}/>, top:'WhatsApp', badge:true,  val:'+6017-870 5113',                   href:'https://wa.link/ijjlze', external:true },
                { cd:'#0a55c5', icon:<Phone         size={17}/>, top:'Phone',    badge:false, val:'+603 2733 0337',                   href:'tel:+60327330337' },
                { cd:'#ff0062', icon:<Mail          size={17}/>, top:'Email',    badge:false, val:'info@itrainkids.com',              href:'mailto:info@itrainkids.com' },
                { cd:'#ffc700', icon:<Clock         size={17}/>, top:'Office Hours', badge:false, val:'Mon – Sat, 9:00 AM – 6:00 PM', href:null },
                { cd:'#0a55c5', icon:<MapPin        size={17}/>, top:'Headquarters', badge:false, val:'C-L19-8, KL Trillion, 338 Jalan Tun Razak, 50400 KL', href:null },
              ].map(d => (
                <div key={d.top} className="cp-detail" style={{ '--cd': d.cd }}>
                  <div className="cp-detail-icon">{d.icon}</div>
                  <div className="cp-detail-body">
                    <div className="cp-detail-top">
                      {d.top}
                      {d.badge && <span className="cp-fastest">Fastest</span>}
                    </div>
                    {d.href
                      ? <a href={d.href} target={d.external ? '_blank' : undefined}
                          rel={d.external ? 'noopener noreferrer' : undefined}
                          className="cp-detail-val cp-detail-link">{d.val}</a>
                      : <div className="cp-detail-val">{d.val}</div>
                    }
                  </div>
                </div>
              ))}
            </div>

            <div className="cp-socials-block">
              <div className="cp-socials-label">Follow us</div>
              <div className="cp-socials">
                {SOCIALS.map(s => (
                  <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="cp-social">
                    <span>{s.icon}</span><span>{s.label}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Right — form */}
          <div className="cp-form-card">
            {st === 'success' ? (
              <div className="cp-success">
                <div className="cp-success-icon"><CheckCircle size={52} /></div>
                <h3>Message Sent!</h3>
                <p>Our team will be in touch within 24 hours.</p>
                <button className="cp-ghost-btn" onClick={() => setSt('idle')}>Send another</button>
              </div>
            ) : (
              <>
                <div className="cp-form-header">
                  <h3 className="cp-form-title">Send Us a Message</h3>
                  <p className="cp-form-subtitle">Fill in the form and we'll respond shortly.</p>
                </div>
                <form className="cp-form" onSubmit={submit} noValidate>
                  <div className="cp-row">
                    <div className="cp-field">
                      <label className="cp-label">Full Name <span className="cp-req">*</span></label>
                      <input className="cp-input" type="text" name="name"
                        value={f.name} onChange={upd} placeholder="Your full name" required />
                    </div>
                    <div className="cp-field">
                      <label className="cp-label">Email <span className="cp-req">*</span></label>
                      <input className="cp-input" type="email" name="email"
                        value={f.email} onChange={upd} placeholder="you@email.com" required />
                    </div>
                  </div>
                  <div className="cp-row">
                    <div className="cp-field">
                      <label className="cp-label">Phone / WhatsApp</label>
                      <input className="cp-input" type="tel" name="phone"
                        value={f.phone} onChange={upd} placeholder="+60 12 345 6789" />
                    </div>
                    <div className="cp-field">
                      <label className="cp-label">Programme</label>
                      <select className="cp-input" name="course" value={f.course} onChange={upd}>
                        <option value="">Select a programme…</option>
                        {COURSES.map(c => <option key={c.id} value={c.title}>{c.title}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="cp-field">
                    <label className="cp-label">Message <span className="cp-req">*</span></label>
                    <textarea className="cp-input cp-textarea" name="message"
                      value={f.message} onChange={upd} rows={5} required
                      placeholder="Tell us about your child's age and learning interests…" />
                  </div>
                  {st === 'error' && (
                    <div className="cp-error-box"><AlertCircle size={14} /> {err}</div>
                  )}
                  <button type="submit" className="cp-submit-btn" disabled={st === 'loading'}>
                    {st === 'loading' ? <><span className="cp-spinner" /> Sending…</> : <><Send size={15} /> Send Message</>}
                  </button>
                  <p className="cp-form-note">Your details are never shared with third parties.</p>
                </form>
              </>
            )}
          </div>

        </div>
      </section>

      {/* ── Map ── */}
      <section className="cp-map-section">
        <div className="cp-map-inner">
          <div className="cp-map-header">
            <div className="cp-eyebrow">Find Us</div>
            <h2 className="cp-map-title">Our Headquarters</h2>
            <p className="cp-map-sub">C-L19-8, KL Trillion, 338 Jalan Tun Razak, 50400 Kuala Lumpur</p>
          </div>
          <div className="cp-map-frame">
            <iframe title="iTrainKids HQ"
              src="https://www.google.com/maps?q=KL+Trillion+338+Jalan+Tun+Razak+Kuala+Lumpur&output=embed"
              loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
