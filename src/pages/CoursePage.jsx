import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Star, Users, Clock, BookOpen, Award, Calendar,
  Globe, MessageCircle, ChevronRight, Check
} from 'lucide-react';
import { COURSE_DETAILS } from '../data/courseDetails';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import './CoursePage.css';

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return `${r},${g},${b}`;
}

export default function CoursePage() {
  const { slug } = useParams();
  const navigate  = useNavigate();
  const [tab, setTab] = useState(0);

  const course = COURSE_DETAILS.find(c => c.slug === slug);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  if (!course) {
    return (
      <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:16 }}>
        <div style={{ fontSize:48 }}>🔍</div>
        <h2 style={{ fontFamily:'var(--font-display)', color:'var(--text)' }}>Course not found</h2>
        <button className="btn btn-primary" onClick={() => navigate('/')}>Back to Home</button>
      </div>
    );
  }

  const rgb    = hexToRgb(course.color);
  const colorDim    = `rgba(${rgb},.12)`;
  const colorBorder = `rgba(${rgb},.3)`;

  const otherCourses = COURSE_DETAILS.filter(c => c.slug !== slug).slice(0, 4);

  return (
    <div className="cp" style={{ '--cp-color': course.color, '--cp-color-dim': colorDim, '--cp-color-border': colorBorder }}>
      <Navbar />

      {/* ── Hero ── */}
      <section className="cp-hero">
        <div className="cp-hero-bg" />
        <div className="cp-hero-grid" />
        <div className="wrap cp-hero-inner">
          {/* Left */}
          <div>
            <Link to="/" className="cp-back">
              <ArrowLeft size={15} /> Back to all courses
            </Link>

            <div className="cp-badge-row">
              <span className="cp-cat-badge">{course.category}</span>
              <span className="cp-age-badge">Ages {course.ageRange}</span>
              {course.contactOnly && (
                <span className="cp-age-badge" style={{ color:'var(--orange)', borderColor:'rgba(251,146,60,.3)' }}>Enquiry only</span>
              )}
            </div>

            <span className="cp-icon">{course.icon}</span>
            <h1 className="cp-title">{course.title}</h1>
            <p className="cp-subtitle">{course.subtitle}</p>

            <div className="cp-meta-row">
              <span className="cp-meta-chip hi"><Star size={13} fill="currentColor" style={{ color:'var(--gold)' }} /> {course.rating} ({course.reviews >= 1000 ? (course.reviews/1000).toFixed(0)+'k' : course.reviews} reviews)</span>
              <span className="cp-meta-chip"><Users size={13} /> {course.students.toLocaleString()} students</span>
              <span className="cp-meta-chip"><Clock size={13} /> {course.hours} hours</span>
              <span className="cp-meta-chip"><BookOpen size={13} /> {course.modules} modules</span>
              <span className="cp-meta-chip green"><Award size={13} /> Certificate included</span>
            </div>

            <div className="cp-actions">
              <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                <MessageCircle size={16} /> Enrol via WhatsApp
              </a>
              <Link to="/#contact" className="btn btn-ghost">
                Contact Form <ChevronRight size={15} />
              </Link>
            </div>
          </div>

          {/* Sidebar */}
          <div className="cp-sidebar">
            <div className="cp-sidebar-title">Course at a Glance</div>
            <div className="cp-sidebar-rows">
              {[
                { icon:<BookOpen size={14}/>, label:'Modules',    val:`${course.modules} levels` },
                { icon:<Clock size={14}/>,    label:'Duration',   val:`${course.hours} hours` },
                { icon:<Users size={14}/>,    label:'Students',   val:course.students.toLocaleString() },
                { icon:<Star  size={14}/>,    label:'Rating',     val:`${course.rating} / 5.0` },
                { icon:<Globe size={14}/>,    label:'Language',   val:course.language || 'English' },
              ].map(r => (
                <div key={r.label} className="cp-sidebar-row">
                  <span className="csr-label">{r.icon}{r.label}</span>
                  <span className="csr-val">{r.val}</span>
                </div>
              ))}
            </div>
            <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer"
              className="btn btn-primary cp-sidebar-cta">
              <MessageCircle size={15} /> Enrol Now
            </a>
            <Link to="/#contact" className="btn btn-ghost cp-sidebar-ghost">
              Ask a question
            </Link>
            <div className="cp-sidebar-cert">
              <Award size={15} /> Certificate awarded on completion
            </div>
          </div>
        </div>
      </section>

      {/* ── Body ── */}
      <div className="wrap cp-body">
        {/* Main column */}
        <div className="cp-main">

          {/* Overview */}
          <div className="cp-sec">
            <div className="cp-sec-h"><BookOpen size={17} /> Course Overview</div>
            <p className="cp-overview">{course.overview}</p>
          </div>

          {/* Levels */}
          {course.levels?.length > 0 && (
            <div className="cp-sec">
              <div className="cp-sec-h"><ChevronRight size={17} /> Course Levels</div>
              <div className="cp-level-tabs">
                {course.levels.map((l, i) => (
                  <button key={i} className={`cp-level-tab${tab === i ? ' on' : ''}`} onClick={() => setTab(i)}>
                    {l.name}
                  </button>
                ))}
              </div>
              <div className="cp-level-content">
                <div className="cp-level-accent" />
                <div className="cp-level-tag">{course.levels[tab].tagline}</div>
                <ul className="cp-level-ul">
                  {course.levels[tab].points.map((p, i) => (
                    <li key={i}>
                      <span className="cp-level-arrow">→</span>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Learning Outcomes */}
          {course.outcomes?.length > 0 && (
            <div className="cp-sec">
              <div className="cp-sec-h"><Check size={17} /> Learning Outcomes</div>
              <div className="cp-outcomes">
                {course.outcomes.map((o, i) => (
                  <div key={i} className="cp-outcome">
                    <div className="cp-outcome-num">{i + 1}</div>
                    <span>{o}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Intake Dates */}
          {course.intakeDates?.length > 0 && (
            <div className="cp-sec">
              <div className="cp-sec-h"><Calendar size={17} /> Class Schedule</div>
              <div className="cp-intake-grid">
                {course.intakeDates.map((d, i) => (
                  <div key={i} className="cp-intake-card">
                    <div className="cp-intake-day">{d.day}</div>
                    {d.times.map((t, j) => <div key={j} className="cp-intake-time">{t}</div>)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Testimonials */}
          {course.testimonials?.length > 0 && (
            <div className="cp-sec">
              <div className="cp-sec-h"><Star size={17} /> What Students & Parents Say</div>
              <div className="cp-reviews">
                {course.testimonials.map((t, i) => (
                  <div key={i} className="cp-review">
                    <div className="cp-review-stars">
                      {[...Array(5)].map((_, j) => (
                        <Star key={j} size={13} fill={j < Math.round(t.rating) ? 'currentColor' : 'none'} />
                      ))}
                      <span style={{ fontSize:12, fontWeight:700, marginLeft:4, color:'var(--text-2)' }}>{t.rating}</span>
                    </div>
                    <p className="cp-review-q">"{t.quote}"</p>
                    <div className="cp-review-who">
                      <div className="cp-av" style={{ background: course.color }}>{t.name[0]}</div>
                      <div>
                        <div className="cp-av-name">{t.name}</div>
                        <div className="cp-av-role">{t.role}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right aside */}
        <div className="cp-aside">
          {/* Languages */}
          {course.subtitles?.length > 0 && (
            <div className="cp-aside-card">
              <div className="cp-aside-h">Available Subtitles</div>
              <div className="cp-lang-list">
                {course.subtitles.map(s => <span key={s} className="cp-lang">{s}</span>)}
              </div>
            </div>
          )}

          {/* Other courses */}
          <div className="cp-aside-card">
            <div className="cp-aside-h">Explore Other Courses</div>
            <div className="cp-also">
              {otherCourses.map(c => (
                <Link key={c.slug} to={`/courses/${c.slug}`} className="cp-also-item">
                  <span className="cp-also-icon">{c.icon}</span>
                  <span style={{ flex:1 }}>{c.title}</span>
                  <ChevronRight size={13} style={{ color:'var(--text-3)', flexShrink:0 }} />
                </Link>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="cp-aside-card" style={{ background:'var(--violet-dim)', borderColor:'var(--violet-glow)' }}>
            <div style={{ fontSize:28, marginBottom:10 }}>🎓</div>
            <div style={{ fontFamily:'var(--font-display)', fontSize:15, fontWeight:800, color:'var(--text)', marginBottom:8 }}>
              Ready to enrol?
            </div>
            <p style={{ fontSize:13, color:'var(--text-2)', lineHeight:1.65, marginBottom:16 }}>
              Secure your child's spot today. Classes fill up fast — small group sizes guaranteed.
            </p>
            <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer"
              className="btn btn-primary" style={{ width:'100%', justifyContent:'center', fontSize:13, padding:'11px' }}>
              <MessageCircle size={14} /> Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>

      {/* Mobile sticky CTA */}
      <div className="cp-sticky-cta">
        <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="btn btn-primary">
          <MessageCircle size={15} /> Enrol Now
        </a>
        <Link to="/#contact" className="btn btn-ghost">Contact</Link>
      </div>

      <Footer />
    </div>
  );
}
