import React, { useState } from 'react';
import { Send, AlertCircle, MessageCircle } from 'lucide-react';
import { contactApi } from '../services/api';
import { COURSES } from '../data/courses';
import './ContactForm.css';

const METHODS = [
  { cls: 'wa', icon: '💬', lbl: 'WhatsApp (Fastest)', val: 'Chat instantly', href: 'https://wa.link/ijjlze' },
  { cls: '',   icon: '📞', lbl: 'Call us',           val: '+603 2733 0337',        href: 'tel:+60327330337' },
  { cls: '',   icon: '✉️', lbl: 'Email',             val: 'info@itrainkids.com',   href: 'mailto:info@itrainkids.com' },
];

export default function ContactForm() {
  const [f, setF]     = useState({ name:'', email:'', phone:'', message:'', course:'' });
  const [st, setSt]   = useState('idle');
  const [err, setErr] = useState('');

  const upd = e => setF(p => ({ ...p, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setSt('loading');
    try {
      await contactApi.submit(f);
      setSt('success');
      setF({ name:'', email:'', phone:'', message:'', course:'' });
    } catch (er) { setErr(er.message); setSt('error'); }
  };

  return (
    <section className="contact" id="contact">
      <div className="wrap contact-inner">
        <div className="contact-left">
          <div className="eyebrow">Contact Us</div>
          <h2 className="section-heading">Get in Touch <span className="accent">With Us</span></h2>
          <p className="section-sub">
            Our team is ready to help you find the right course for your child.
            Reach us through any channel below.
          </p>

          <div className="cmethods">
            {METHODS.map(m => (
              <a key={m.lbl} href={m.href}
                target={m.cls === 'wa' ? '_blank' : undefined}
                rel="noopener noreferrer"
                className={`cmethod${m.cls ? ' ' + m.cls : ''}`}>
                <span className="cm-icon">{m.icon}</span>
                <div>
                  <div className="cm-lbl">{m.lbl}</div>
                  <div className="cm-val">{m.val}</div>
                </div>
              </a>
            ))}
          </div>

          <div className="socials">
            {[['Facebook','https://web.facebook.com/itrain.kids'],['Instagram','https://www.instagram.com/itrainkids_my/'],['TikTok','https://www.tiktok.com/@itrainkidsmalaysia'],['LinkedIn','https://my.linkedin.com/company/itrainkids']].map(([n,h]) => (
              <a key={n} href={h} target="_blank" rel="noopener noreferrer" className="social">{n}</a>
            ))}
          </div>
        </div>

        <div className="form-box">
          {st === 'success' ? (
            <div className="form-ok">
              <div className="form-ok-icon">🎉</div>
              <h3>Message Sent!</h3>
              <p>We'll get back to you within 24 hours.</p>
              <button className="btn btn-ghost" onClick={() => setSt('idle')}>Send another</button>
            </div>
          ) : (
            <form className="form" onSubmit={submit}>
              <div className="form-row">
                <div className="fg">
                  <label>Full Name *</label>
                  <input type="text" name="name" value={f.name} onChange={upd} placeholder="Your name" required />
                </div>
                <div className="fg">
                  <label>Email *</label>
                  <input type="email" name="email" value={f.email} onChange={upd} placeholder="you@email.com" required />
                </div>
              </div>
              <div className="form-row">
                <div className="fg">
                  <label>Phone</label>
                  <input type="tel" name="phone" value={f.phone} onChange={upd} placeholder="+60 12 345 6789" />
                </div>
                <div className="fg">
                  <label>Interested Course</label>
                  <select name="course" value={f.course} onChange={upd}>
                    <option value="">Select a course…</option>
                    {COURSES.map(c => <option key={c.id} value={c.title}>{c.title}</option>)}
                  </select>
                </div>
              </div>
              <div className="fg">
                <label>Message *</label>
                <textarea name="message" value={f.message} onChange={upd}
                  placeholder="Tell us about your child's age and learning interests…" rows={4} required />
              </div>
              {st === 'error' && (
                <div className="form-err"><AlertCircle size={15} /> {err}</div>
              )}
              <button type="submit" className="btn btn-primary form-submit" disabled={st === 'loading'}>
                {st === 'loading' ? <><span className="spinner" /> Sending…</> : <><Send size={15} /> Send Message</>}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
