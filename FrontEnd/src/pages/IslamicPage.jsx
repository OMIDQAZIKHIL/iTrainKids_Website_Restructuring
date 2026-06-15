import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Star, ChevronRight, BookOpen, Users, Globe, Phone, MessageCircle, Sparkles } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import {
  ISLAMIC_COURSES,
  ISLAMIC_PILLARS,
  ISLAMIC_METHODOLOGY,
  ISLAMIC_TESTIMONIALS,
  ISLAMIC_SAMPLE_PROJECTS,
  ISLAMIC_STATS,
} from '../data/islamic';
import './IslamicPage.css';

export default function IslamicPage() {
  const [activeCourse, setActiveCourse] = useState(0);
  const [activeLevel,  setActiveLevel]  = useState(0);

  const course = ISLAMIC_COURSES[activeCourse];
  const level  = course.levels[activeLevel];

  const handleCourse = i => { setActiveCourse(i); setActiveLevel(0); };

  return (
    <div className="isl">
      <Navbar />

      {/* ── Hero ── */}
      <section className="isl-hero">
        <div className="isl-hero-bg" aria-hidden="true">
          <div className="isl-hero-pattern" />
          <div className="isl-hero-glow isl-hero-glow--tl" />
          <div className="isl-hero-glow isl-hero-glow--br" />
          <span className="isl-crescent" aria-hidden="true">☽</span>
        </div>

        <div className="wrap isl-hero-inner">
          <Link to="/" className="isl-back">
            <ArrowLeft size={15} /> Back to Home
          </Link>

          <div className="isl-hero-badge">
            <span className="isl-hero-badge-dot" /> New Program
          </div>

          <h1 className="isl-hero-title">
            iTrainKids <span className="isl-accent">Islamic</span>
          </h1>

          <p className="isl-hero-tagline">
            Explore Your Child's Potential as Successful Muslim Innovators
          </p>
          <p className="isl-hero-desc">
            We provide an engaging learning programme for children to learn programming and develop
            problem-solving skills with an emphasis on Islamic values and knowledge — conducted by
            experienced instructors who care.
          </p>

          <div className="isl-hero-actions">
            <a href="#contact" className="btn isl-btn-primary">
              Register Now <ChevronRight size={16} />
            </a>
            <a href="#programs" className="btn isl-btn-ghost">
              View Programs
            </a>
          </div>

          <div className="isl-hero-stats">
            {ISLAMIC_STATS.map(s => (
              <div key={s.label} className="isl-stat">
                <span className="isl-stat-val">{s.value}</span>
                <span className="isl-stat-lbl">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Why / Pillars ── */}
      <section className="isl-section isl-pillars-section">
        <div className="wrap">
          <div className="isl-section-header">
            <div className="isl-eyebrow">Why iTrainKids Islamic</div>
            <h2 className="isl-section-title">
              Faith, Code &amp; <span className="isl-accent">Future Skills</span>
            </h2>
            <p className="isl-section-sub">
              Through our courses, children understand and apply Islamic practices via projects
              with Islamic elements — featuring inspirational Prophet stories, the Daily Charity
              Challenge, and Qibla-direction logic through coding.
            </p>
          </div>

          <div className="isl-pillars-grid">
            {ISLAMIC_PILLARS.map((p, i) => (
              <div key={i} className="isl-pillar" style={{ '--pillar-color': p.color }}>
                <div className="isl-pillar-icon">{p.icon}</div>
                <h3 className="isl-pillar-title">{p.title}</h3>
                <p className="isl-pillar-desc">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Methodology ── */}
      <section className="isl-section isl-method-section">
        <div className="wrap">
          <div className="isl-section-header">
            <div className="isl-eyebrow">How We Teach</div>
            <h2 className="isl-section-title">
              Our Learning <span className="isl-accent">Methodology</span>
            </h2>
            <p className="isl-section-sub">
              We believe concepts need to be shown, not just told. With small class sizes,
              hands-on activities, and an experiential approach, kids stay engaged and learn faster.
            </p>
          </div>

          <div className="isl-method-steps">
            {ISLAMIC_METHODOLOGY.map((m, i) => (
              <React.Fragment key={m.step}>
                <div className="isl-method-step" style={{ '--method-color': m.color }}>
                  <div className="isl-method-icon">{m.icon}</div>
                  <h3 className="isl-method-title">{m.title}</h3>
                  <p className="isl-method-desc">{m.desc}</p>
                </div>
                {i < ISLAMIC_METHODOLOGY.length - 1 && (
                  <div className="isl-method-arrow" aria-hidden="true">
                    <ChevronRight size={20} />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* ── Sample Projects ── */}
      <section className="isl-section isl-projects-section">
        <div className="wrap">
          <div className="isl-section-header">
            <div className="isl-eyebrow">What They Build</div>
            <h2 className="isl-section-title">
              Real <span className="isl-accent">Islamic Projects</span>
            </h2>
            <p className="isl-section-sub">
              Students graduate with real digital creations they are proud to share — apps,
              games, and websites built around Islamic themes and values.
            </p>
          </div>

          <div className="isl-projects-grid">
            {ISLAMIC_SAMPLE_PROJECTS.map((p, i) => (
              <div key={i} className="isl-project-card">
                <span className="isl-project-icon">{p.icon}</span>
                <h3 className="isl-project-title">{p.title}</h3>
                <p className="isl-project-desc">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Programs / Curriculum ── */}
      <section className="isl-section isl-programs-section" id="programs">
        <div className="wrap">
          <div className="isl-section-header">
            <div className="isl-eyebrow">Curriculum</div>
            <h2 className="isl-section-title">
              Our Islamic <span className="isl-accent">Programs</span>
            </h2>
            <p className="isl-section-sub">
              Four technology tracks, each with three skill levels — every week a new
              Islamic-themed project to build, explore, and present.
            </p>
          </div>

          {/* Course selector */}
          <div className="isl-course-tabs">
            {ISLAMIC_COURSES.map((c, i) => (
              <button
                key={c.id}
                className={`isl-course-tab${activeCourse === i ? ' active' : ''}`}
                onClick={() => handleCourse(i)}
              >
                <span className="isl-course-tab-icon">{c.icon}</span>
                <span className="isl-course-tab-label">{c.title}</span>
              </button>
            ))}
          </div>

          {/* Course detail panel */}
          <div className="isl-course-panel" style={{ '--course-color': course.color }}>
            <div className="isl-course-panel-header">
              <div>
                <div className="isl-course-panel-badge">{course.icon} {course.title}</div>
                <p className="isl-course-panel-sub">{course.subtitle}</p>
              </div>
              <div className="isl-course-meta-row">
                <span className="isl-course-chip"><BookOpen size={13} /> 12 Weeks</span>
                <span className="isl-course-chip"><Users size={13} /> Ages 6–17</span>
                <span className="isl-course-chip"><Star size={13} /> 3 Levels</span>
              </div>
            </div>

            {/* Level tabs */}
            <div className="isl-level-tabs">
              {course.levels.map((l, i) => (
                <button
                  key={l.name}
                  className={`isl-level-tab${activeLevel === i ? ' active' : ''}`}
                  onClick={() => setActiveLevel(i)}
                >
                  {l.name}
                </button>
              ))}
            </div>

            {/* Week list */}
            <div className="isl-weeks">
              {level.weeks.map(w => (
                <div key={w.n} className="isl-week">
                  <div className="isl-week-num">W{w.n}</div>
                  <div className="isl-week-body">
                    <div className="isl-week-title">{w.title}</div>
                    <div className="isl-week-desc">{w.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="isl-section isl-testi-section">
        <div className="wrap">
          <div className="isl-section-header">
            <div className="isl-eyebrow">Testimonials</div>
            <h2 className="isl-section-title">
              Words from Our <span className="isl-accent">Star Coders</span>
            </h2>
            <p className="isl-section-sub">
              Read what our amazing students and their parents say about the iTrainKids Islamic programme.
            </p>
          </div>

          <div className="isl-testi-grid">
            {ISLAMIC_TESTIMONIALS.map((t, i) => (
              <div key={i} className="isl-testi-card">
                <div className="isl-testi-stars">
                  {[...Array(5)].map((_, s) => <Star key={s} size={14} fill="currentColor" />)}
                </div>
                <p className="isl-testi-quote">"{t.quote}"</p>
                <div className="isl-testi-who">
                  <div className="isl-testi-avatar">
                    {t.name.charAt(0)}
                  </div>
                  <div>
                    <div className="isl-testi-name">{t.name}</div>
                    <div className="isl-testi-role">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="isl-cta-section" id="contact">
        <div className="isl-cta-bg" aria-hidden="true">
          <span className="isl-cta-crescent">☽</span>
        </div>
        <div className="wrap isl-cta-inner">
          <div className="isl-cta-text">
            <div className="isl-eyebrow isl-eyebrow--light">Enrol Today</div>
            <h2 className="isl-cta-title">
              Invest in the Best for Your Child — Empower the Future Generation
            </h2>
            <p className="isl-cta-sub">
              Join hundreds of young Muslim innovators learning to code, create, and contribute
              through the lens of Islamic values.
            </p>
          </div>
          <div className="isl-cta-actions">
            <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="btn isl-btn-wa">
              <MessageCircle size={17} /> Chat on WhatsApp
            </a>
            <a href="tel:+60327330337" className="btn isl-btn-outline">
              <Phone size={16} /> +603 2733 0337
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
