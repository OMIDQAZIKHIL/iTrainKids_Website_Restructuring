import React, { useState, useEffect } from 'react';
import { X, Star, Users, Clock, BookOpen, Award, Calendar, ChevronRight, MessageCircle } from 'lucide-react';
import './CourseModal.css';

export default function CourseModal({ course: c, onClose }) {
  const [tab, setTab] = useState(0);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const fn = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', fn);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', fn); };
  }, [onClose]);

  return (
    <div className="mo" onClick={onClose}>
      <div className="mo-panel" onClick={e => e.stopPropagation()}>
        <button className="mo-close" onClick={onClose}><X size={17} /></button>

        {/* Hero */}
        <div className="mo-hero" style={{ '--mo-color': c.color }}>
          <div className="mo-hero-glow" />
          <div className="mo-top">
            <div className="mo-icon-wrap">{c.icon}</div>
            <div>
              <div className="mo-cat">{c.category}</div>
              <div className="mo-title">{c.title}</div>
              <div className="mo-subtitle">{c.subtitle}</div>
            </div>
          </div>
          <div className="mo-chips">
            <span className="mo-chip hi">Ages {c.ageRange}</span>
            <span className="mo-chip star"><Star size={12} fill="currentColor" /> {c.rating}</span>
            <span className="mo-chip"><Users size={12} /> {c.students?.toLocaleString()}</span>
            <span className="mo-chip"><Clock size={12} /> {c.hours}h</span>
            <span className="mo-chip"><BookOpen size={12} /> {c.modules} modules</span>
            <span className="mo-chip green"><Award size={12} /> Certified</span>
          </div>
        </div>

        <div className="mo-body">
          {/* Intake */}
          {c.intakeDates?.length > 0 && (
            <div className="mo-sec">
              <div className="mo-sec-h"><Calendar size={15} /> Intake Schedule</div>
              <div className="mo-intake">
                {c.intakeDates.map((d, i) => (
                  <div key={i} className="mo-intake-day">
                    <div className="mo-intake-day-name">{d.day}</div>
                    {d.times.map((t, j) => <div key={j} className="mo-intake-time">{t}</div>)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Levels */}
          {c.levels && (
            <div className="mo-sec">
              <div className="mo-sec-h"><ChevronRight size={15} /> Course Levels</div>
              <div className="mo-tabs">
                {c.levels.map((l, i) => (
                  <button key={i} className={`mo-tab${tab === i ? ' on' : ''}`} onClick={() => setTab(i)}>
                    {l.name}
                  </button>
                ))}
              </div>
              <div className="mo-level">
                <div className="mo-level-tag">{c.levels[tab].tagline}</div>
                <ul>
                  {c.levels[tab].points.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              </div>
            </div>
          )}

          {/* Reviews */}
          {c.testimonials && (
            <div className="mo-sec">
              <div className="mo-sec-h"><Star size={15} /> Student Reviews</div>
              <div className="mo-reviews">
                {c.testimonials.map((t, i) => (
                  <div key={i} className="mo-review">
                    <div className="mo-review-stars">
                      {[...Array(5)].map((_, j) => (
                        <Star key={j} size={11} fill={j < Math.round(t.rating) ? 'currentColor' : 'none'} />
                      ))}
                      <span style={{ color:'var(--text-3)', marginLeft:4, fontWeight:600 }}>{t.rating}</span>
                    </div>
                    <p className="mo-review-q">"{t.quote}"</p>
                    <div className="mo-review-who">
                      <div className="mo-av">{t.name[0]}</div>
                      <div>
                        <div className="mo-av-name">{t.name}</div>
                        <div className="mo-av-role">{t.role}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mo-cert">
            <Award size={18} />
            <span>Certification awarded on completion</span>
            <span className="mo-cert-langs">English · Bahasa Malaysia · 中文 · Tiếng Việt + more</span>
          </div>

          <div className="mo-actions">
            <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer"
              className="btn btn-primary">
              <MessageCircle size={15} /> Enrol via WhatsApp
            </a>
            <a href="#contact" className="btn btn-ghost" onClick={onClose}>
              Contact Form
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
