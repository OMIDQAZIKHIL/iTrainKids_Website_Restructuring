import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Users, Clock, BookOpen, ChevronRight, MessageCircle, Award } from 'lucide-react';
import { COURSES, CATEGORIES } from '../data/courses';
import './Courses.css';
import HeroCard from './HeroCard';

export default function Courses() {
  const [cat, setCat] = useState('All');

  const list = cat === 'All' ? COURSES : COURSES.filter(c => c.category === cat);

  return (
    <section className="courses" id="programs">
      <div className="wrap">
        <div className="courses-head">
          <div className="courses-head-text">
            <div className="eyebrow">Our Programs</div>
            <h2 className="section-heading">
              10+ <span className="accent">Highlighted</span> Courses
            </h2>
            <p className="section-sub">
              From Game &amp; App Development to Digital Literacy — kids level up at their own pace.
            </p>
          </div>
          <Link to="/contact" className="btn btn-ghost" style={{ flexShrink: 0 }}>
            Get in Touch <ChevronRight size={15} />
          </Link>
        </div>

        <div className="filters">
          {CATEGORIES.map(c => (
            <button key={c} className={`filter${cat === c ? ' on' : ''}`} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>

        <div className="grid">
          {list.map((c, i) => (
            <Link
              key={c.id}
              to={`/courses/${c.slug}`}
              className="ccard"
              style={{ '--cc-color': c.color, animationDelay: `${i * 0.04}s` }}
            >
              <div className="cc-top">
                <span className="cc-icon">{c.icon}</span>
                <span className="cc-cat">{c.category}</span>
              </div>
              <div className="cc-title">{c.title}</div>
              <div className="cc-sub">{c.subtitle}</div>
              <div className="cc-chips">
                <span className="cc-chip"><Users size={11} /> {c.students.toLocaleString()}</span>
                <span className="cc-chip"><Clock size={11} /> {c.hours}h</span>
                <span className="cc-chip"><BookOpen size={11} /> {c.modules} modules</span>
              </div>
              <div className="cc-age">Ages {c.ageRange}</div>
              <div className="cc-footer">
                <div className="cc-rating">
                  <Star size={12} fill="currentColor" />
                  {c.rating.toFixed(1)}
                  <span className="cc-rating-count">
                    ({c.reviews >= 1000 ? (c.reviews / 1000).toFixed(0) + 'k' : c.reviews})
                  </span>
                </div>
                <div className="cc-cert"><Award size={12} /> Certified</div>
              </div>
              <div className="cc-btn cc-btn-view">
                {c.contactOnly ? 'Learn More' : 'View Course'} <ChevronRight size={13} />
              </div>
            </Link>
          ))}
        </div>

        <div className="courses-stack">
          <HeroCard />

          <div className="courses-cta">
            <div className="courses-cta-h">And more courses coming soon!</div>
            <div className="courses-cta-p">
              We teach learners to create solutions that impact the world — using coding and STEAM as the foundation.
            </div>
            <Link to="/contact" className="btn btn-primary">Get in Touch <ChevronRight size={15} /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
