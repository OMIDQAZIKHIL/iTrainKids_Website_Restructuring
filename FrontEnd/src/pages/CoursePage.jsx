import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Star, Users, Clock, BookOpen, Award, Calendar,
  Globe, MessageCircle, ChevronRight, Check, Zap,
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

/* Section header icon colours cycle through brand colors */
const SEC_COLORS = ['#0a55c5','#ff0062','#ffc700','#01956a','#ffc700'];

/* Outcome number classes cycle through 4 colors */
const ONUM = ['cp-onum-0','cp-onum-1','cp-onum-2','cp-onum-3'];

/* Sidebar stat icon colours */
const SB_COLORS = ['csr-blue','csr-pink','csr-yellow','csr-yellow','csr-green'];

export default function CoursePage() {
  const { slug }      = useParams();
  const navigate      = useNavigate();
  const [tab, setTab] = useState(0);

  const course = COURSE_DETAILS.find(c => c.slug === slug);
  useEffect(() => { window.scrollTo(0, 0); setTab(0); }, [slug]);

  if (!course) {
    return (
      <div className="cp-not-found">
        <div className="cp-nf-icon">🔍</div>
        <h2>Course not found</h2>
        <button className="btn btn-primary" onClick={() => navigate('/')}>Back to Home</button>
      </div>
    );
  }

  const rgb      = hexToRgb(course.color);
  const colorDim = `rgba(${rgb},.18)`;
  const colorBdr = `rgba(${rgb},.32)`;
  const colorGlw = `rgba(${rgb},.28)`;

  const otherCourses = COURSE_DETAILS.filter(c => c.slug !== slug).slice(0, 4);

  return (
    <div className="cp" style={{
      '--cpc':       course.color,
      '--cpc-dim':   colorDim,
      '--cpc-border':colorBdr,
      '--cpc-glow':  colorGlw,
    }}>
      <Navbar />

      {/* ── Hero ── */}
      <section className="cp-hero">
        <div className="cp-hero-bg" aria-hidden="true">
          <div className="cp-hero-grid" />
          <div className="cp-hero-glow" />
        </div>

        <div className="wrap cp-hero-inner">
          <div className="cp-hero-left">
            <Link to="/" className="cp-back"><ArrowLeft size={14} /> All Courses</Link>

            <div className="cp-badge-row">
              <span className="cp-cat-badge">{course.category}</span>
              <span className="cp-age-badge">Ages {course.ageRange}</span>
              {course.contactOnly && <span className="cp-enq-badge">Enquiry only</span>}
            </div>

            <div className="cp-icon-wrap">{course.icon}</div>
            <h1 className="cp-title">{course.title}</h1>
            <p className="cp-subtitle">{course.subtitle}</p>

            <div className="cp-meta-row">
              <span className="cp-chip cp-chip--yellow">
                <Star size={12} fill="currentColor" />
                {course.rating} ({course.reviews >= 1000 ? (course.reviews/1000).toFixed(0)+'k' : course.reviews} reviews)
              </span>
              <span className="cp-chip cp-chip--pink"><Users size={12} /> {course.students.toLocaleString()} students</span>
              <span className="cp-chip cp-chip--blue"><Clock size={12} /> {course.hours} hours</span>
              <span className="cp-chip cp-chip--default"><BookOpen size={12} /> {course.modules} modules</span>
              <span className="cp-chip cp-chip--green"><Award size={12} /> Certificate</span>
            </div>

            <div className="cp-hero-actions">
              <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="cp-btn-enrol">
                <MessageCircle size={15} /> Enrol via WhatsApp
              </a>
              <Link to="/contact" className="cp-btn-ghost">
                Contact Form <ChevronRight size={14} />
              </Link>
            </div>
          </div>

          {/* Sidebar */}
          <div className="cp-sidebar">
            <div className="cp-sidebar-head">
              <span className="cp-sidebar-icon">{course.icon}</span>
              <div className="cp-sidebar-headtext">Course at a Glance</div>
            </div>
            <div className="cp-sidebar-rows">
              {[
                { icon:<BookOpen size={14}/>, label:'Modules',  val:`${course.modules} levels`, cls: SB_COLORS[0] },
                { icon:<Clock    size={14}/>, label:'Duration', val:`${course.hours} hours`,     cls: SB_COLORS[1] },
                { icon:<Users    size={14}/>, label:'Students', val:course.students.toLocaleString(), cls: SB_COLORS[2] },
                { icon:<Star     size={14}/>, label:'Rating',   val:`${course.rating} / 5.0`,    cls: SB_COLORS[3] },
                { icon:<Globe    size={14}/>, label:'Language', val:course.language || 'English', cls: SB_COLORS[4] },
              ].map(r => (
                <div key={r.label} className="cp-sidebar-row">
                  <span className={`csr-label ${r.cls}`}>{r.icon} {r.label}</span>
                  <span className="csr-val">{r.val}</span>
                </div>
              ))}
            </div>
            <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="cp-sidebar-cta">
              <MessageCircle size={15} /> Enrol Now
            </a>
            <Link to="/contact" className="cp-sidebar-ask">Ask a Question</Link>
            <div className="cp-sidebar-cert"><Award size={14} /> Certificate on completion</div>
          </div>
        </div>
      </section>

      {/* ── Body ── */}
      <div className="wrap cp-body">
        <div className="cp-main">

          {/* Overview */}
          <div className="cp-sec">
            <div className="cp-sec-h" style={{ '--sh': SEC_COLORS[0] }}>
              <BookOpen size={16} style={{ color: SEC_COLORS[0] }} /> Course Overview
            </div>
            <p className="cp-overview">{course.overview}</p>
          </div>

          {/* Levels */}
          {course.levels?.length > 0 && (
            <div className="cp-sec">
              <div className="cp-sec-h" style={{ '--sh': SEC_COLORS[1] }}>
                <Zap size={16} style={{ color: SEC_COLORS[1] }} /> Course Levels
              </div>
              <div className="cp-level-tabs">
                {course.levels.map((l, i) => (
                  <button key={i}
                    className={`cp-level-tab${tab === i ? ' on' : ''}`}
                    onClick={() => setTab(i)}>
                    {l.name}
                  </button>
                ))}
              </div>
              <div className="cp-level-content">
                <div className={`cp-level-bar-${tab}`} />
                <div className="cp-level-tag">{course.levels[tab].tagline}</div>
                <ul className="cp-level-ul">
                  {course.levels[tab].points.map((p, i) => (
                    <li key={i}>
                      <span className={`cp-level-dot cp-dot-${tab}`} />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Outcomes */}
          {course.outcomes?.length > 0 && (
            <div className="cp-sec">
              <div className="cp-sec-h" style={{ '--sh': SEC_COLORS[2] }}>
                <Check size={16} style={{ color: SEC_COLORS[2] }} /> Learning Outcomes
              </div>
              <div className="cp-outcomes">
                {course.outcomes.map((o, i) => (
                  <div key={i} className="cp-outcome">
                    <div className={`cp-outcome-num ${ONUM[i % 4]}`}>{i + 1}</div>
                    <span>{o}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Schedule */}
          {course.intakeDates?.length > 0 && (
            <div className="cp-sec">
              <div className="cp-sec-h" style={{ '--sh': SEC_COLORS[3] }}>
                <Calendar size={16} style={{ color: SEC_COLORS[3] }} /> Class Schedule
              </div>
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

          {/* Reviews */}
          {course.testimonials?.length > 0 && (
            <div className="cp-sec">
              <div className="cp-sec-h" style={{ '--sh': SEC_COLORS[4] }}>
                <Star size={16} style={{ color: SEC_COLORS[4] }} /> What Students &amp; Parents Say
              </div>
              <div className="cp-reviews">
                {course.testimonials.map((t, i) => (
                  <div key={i} className="cp-review">
                    <div className="cp-review-stars">
                      {[...Array(5)].map((_,j) => (
                        <Star key={j} size={13} fill={j < Math.round(t.rating) ? 'currentColor' : 'none'} />
                      ))}
                      <span className="cp-review-score">{t.rating}</span>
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

        {/* Aside */}
        <div className="cp-aside">
          {course.subtitles?.length > 0 && (
            <div className="cp-aside-card">
              <div className="cp-aside-h">Available Languages</div>
              <div className="cp-lang-list">
                {course.subtitles.map(s => <span key={s} className="cp-lang">{s}</span>)}
              </div>
            </div>
          )}

          <div className="cp-aside-card">
            <div className="cp-aside-h">More Courses</div>
            <div className="cp-also">
              {otherCourses.map(c => (
                <Link key={c.slug} to={`/courses/${c.slug}`} className="cp-also-item">
                  <span className="cp-also-icon">{c.icon}</span>
                  <span>{c.title}</span>
                  <ChevronRight size={13} />
                </Link>
              ))}
            </div>
          </div>

          <div className="cp-enrol-card">
            <div className="cp-enrol-emoji">🎓</div>
            <div className="cp-enrol-title">Ready to Enrol?</div>
            <p className="cp-enrol-text">Small group sizes guaranteed. Spots fill fast!</p>
            <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="cp-enrol-btn">
              <MessageCircle size={14} /> Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>

      <div className="cp-sticky-cta">
        <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer"
          className="btn btn-primary" style={{ flex:1, justifyContent:'center', background:'#01956a', borderColor:'#01956a' }}>
          <MessageCircle size={15} /> Enrol Now
        </a>
        <Link to="/contact" className="btn btn-ghost" style={{ flex:1, justifyContent:'center' }}>Contact</Link>
      </div>

      <Footer />
    </div>
  );
}
