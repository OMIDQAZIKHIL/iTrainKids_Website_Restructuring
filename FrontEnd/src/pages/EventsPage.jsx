import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Download, MessageCircle, ChevronRight,
  Calendar, MapPin, Clock, Users, ExternalLink, ChevronDown,
  Loader, AlertCircle, Paperclip, FileText,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import './EventsPage.css';

const API_BASE = (process.env.REACT_APP_API_URL || 'http://localhost:5000/api')
  .replace(/\/api\/?$/, '');

/* ── Helpers ─────────────────────────────────────────────────── */
function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (isNaN(d)) return '';
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
function formatTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':');
  const hr = parseInt(h, 10);
  return `${hr > 12 ? hr - 12 : hr || 12}:${m} ${hr >= 12 ? 'PM' : 'AM'}`;
}
function stripHtml(html) {
  if (!html) return '';
  return html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

/* ── YouTube embed ───────────────────────────────────────────── */
function YTVideo({ id, title }) {
  return (
    <div className="ev-video-wrap">
      <iframe
        src={`https://www.youtube.com/embed/${id}`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}

/* ── Section header ──────────────────────────────────────────── */
function SectionHead({ eyebrow, title, sub, color }) {
  return (
    <div className="ev-sec-head" style={{ '--sh': color }}>
      <div className="ev-eyebrow">{eyebrow}</div>
      <h2 className="ev-sec-title">{title}</h2>
      {sub && <p className="ev-sec-sub">{sub}</p>}
    </div>
  );
}

/* ── Attachment item ─────────────────────────────────────────── */
function AttachmentItem({ att }) {
  const isImage = att.file_type === 'image';
  const isPdf   = att.file_type === 'pdf';
  const bytes   = att.file_size_bytes || 0;
  const sizeStr = bytes > 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : bytes > 1024
      ? `${(bytes / 1024).toFixed(0)} KB`
      : bytes > 0 ? `${bytes} B` : '';

  return (
    <a
      href={`${API_BASE}${att.file_url}`}
      target="_blank"
      rel="noopener noreferrer"
      className={`cmsev-attach-item cmsev-attach-${att.file_type || 'document'}`}
      title={att.original_name}
    >
      {isImage ? (
        <img
          src={`${API_BASE}${att.file_url}`}
          alt={att.original_name}
          className="cmsev-attach-preview"
          loading="lazy"
        />
      ) : (
        <div className="cmsev-attach-icon">
          {isPdf ? <FileText size={20} /> : <Paperclip size={20} />}
        </div>
      )}
      <div className="cmsev-attach-info">
        <span className="cmsev-attach-name">{att.original_name}</span>
        {sizeStr && <span className="cmsev-attach-size">{sizeStr}</span>}
      </div>
      <Download size={13} className="cmsev-attach-dl" />
    </a>
  );
}

/* ── CMS Event card ──────────────────────────────────────────── */
function EventCard({ event }) {
  const [expanded, setExpanded] = useState(false);
  const excerpt = stripHtml(event.description).slice(0, 180);
  const hasMore = stripHtml(event.description).length > 180;
  const fullText = stripHtml(event.description);

  return (
    <div className={`cmsev-card${event.featured ? ' featured' : ''}`}>
      {/* Banner */}
      <div className="cmsev-banner">
        {event.banner ? (
          <img src={`${API_BASE}${event.banner}`} alt={event.title} loading="lazy" />
        ) : (
          <div className="cmsev-banner-placeholder">
            <Calendar size={36} />
          </div>
        )}
        {event.featured && <span className="cmsev-featured-tag">⭐ Featured</span>}
      </div>

      {/* Body */}
      <div className="cmsev-body">
        <h3 className="cmsev-title">{event.title}</h3>

        <div className="cmsev-meta">
          <div className="cmsev-meta-item">
            <Calendar size={14} />
            <span>{formatDate(event.date)}</span>
          </div>
          {(event.time || event.endTime) && (
            <div className="cmsev-meta-item">
              <Clock size={14} />
              <span>
                {formatTime(event.time)}{event.endTime ? ` – ${formatTime(event.endTime)}` : ''}
              </span>
            </div>
          )}
          {event.venue && (
            <div className="cmsev-meta-item">
              <MapPin size={14} />
              <span>{event.venue}</span>
            </div>
          )}
          {event.capacity > 0 && (
            <div className="cmsev-meta-item">
              <Users size={14} />
              <span>{event.registered ?? 0} / {event.capacity} spots</span>
            </div>
          )}
        </div>

        {/* Description */}
        {event.description && (
          <div className="cmsev-desc">
            <p>{expanded ? fullText : excerpt}{!expanded && hasMore ? '…' : ''}</p>
            {hasMore && (
              <button className="cmsev-expand" onClick={() => setExpanded(v => !v)}>
                {expanded ? 'Show less' : 'Read more'} <ChevronDown size={13} style={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
              </button>
            )}
          </div>
        )}

        {/* Gallery thumbnails */}
        {event.gallery?.length > 0 && (
          <div className="cmsev-gallery">
            {event.gallery.slice(0, 6).map((url, i) => (
              <a
                key={i}
                href={`${API_BASE}${url}`}
                target="_blank"
                rel="noopener noreferrer"
                className="cmsev-gallery-thumb"
              >
                <img src={`${API_BASE}${url}`} alt={`Photo ${i + 1}`} loading="lazy" />
                {i === 5 && event.gallery.length > 6 && (
                  <div className="cmsev-gallery-more">+{event.gallery.length - 6}</div>
                )}
              </a>
            ))}
          </div>
        )}

        {/* Attachments */}
        {event.attachments?.length > 0 && (
          <div className="cmsev-attachments">
            <div className="cmsev-attach-header">
              <Paperclip size={13} />
              <span>Attachments ({event.attachments.length})</span>
            </div>
            <div className="cmsev-attach-list">
              {event.attachments.map((att, i) => (
                <AttachmentItem key={att.id || i} att={att} />
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="cmsev-actions">
          {event.registrationLink ? (
            <a
              href={event.registrationLink}
              target="_blank"
              rel="noopener noreferrer"
              className="cmsev-reg-btn"
            >
              Register Now <ExternalLink size={13} />
            </a>
          ) : (
            <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="cmsev-reg-btn">
              <MessageCircle size={14} /> Enquire on WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════ */
export default function EventsPage() {
  const [cmsEvents, setCmsEvents] = useState([]);
  const [loadingCms, setLoadingCms] = useState(true);
  const [cmsError,  setCmsError]  = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
    fetch(`${API_BASE}/api/events`)
      .then(r => r.json())
      .then(d => { if (d.success) setCmsEvents(d.data || []); })
      .catch(() => setCmsError('Could not load upcoming events.'))
      .finally(() => setLoadingCms(false));
  }, []);

  return (
    <div className="ev-page">
      <Navbar />

      {/* ── Hero ── */}
      <section className="ev-hero">
        <div className="ev-hero-bg" aria-hidden="true">
          <div className="ev-hero-grid" />
          <div className="ev-glow ev-glow--tl" />
          <div className="ev-glow ev-glow--br" />
        </div>
        <div className="wrap ev-hero-inner">
          <Link to="/" className="ev-back"><ArrowLeft size={14} /> Back to Home</Link>
          <div className="ev-hero-badge"><span className="ev-badge-dot" /> Events &amp; Highlights</div>
          <h1 className="ev-hero-title">
            Where <span className="ev-accent">iTrainKids</span><br />Comes Alive
          </h1>
          <p className="ev-hero-sub">
            From national competitions and hackathons to corporate wellbeing programmes and digital maker fairs —
            see everything iTrainKids is doing in the community.
          </p>
          <div className="ev-hero-pills">
            {['Competitions','Bootcamps','Digital Maker Fair','Corporate','CSR'].map(t => (
              <span key={t} className="ev-pill">{t}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ══ UPCOMING EVENTS (Dynamic CMS) ═══════════════════════ */}
      <section className="ev-section ev-section--light ev-upcoming-section">
        <div className="wrap">
          <SectionHead
            eyebrow="Live from Admin"
            title="Upcoming Events &amp; Programmes"
            sub="Book your spot at our latest events — updated in real time by our team."
            color="#0a55c5"
          />

          {loadingCms ? (
            <div className="cmsev-loading">
              <Loader size={28} className="cmsev-spin" />
              <p>Loading events…</p>
            </div>
          ) : cmsError ? (
            <div className="cmsev-error">
              <AlertCircle size={18} /> {cmsError}
            </div>
          ) : cmsEvents.length === 0 ? (
            <div className="cmsev-empty">
              <Calendar size={44} />
              <p>No upcoming events at the moment. Check back soon!</p>
              <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="btn ev-btn-blue" style={{ marginTop: 16 }}>
                <MessageCircle size={14} /> Get Notified on WhatsApp
              </a>
            </div>
          ) : (
            <div className="cmsev-grid">
              {cmsEvents.map(ev => <EventCard key={ev.id} event={ev} />)}
            </div>
          )}
        </div>
      </section>

      {/* ══ SECTION 1 — Competitions / Hackathons ══ */}
      <section className="ev-section ev-section--dark-alt">
        <div className="wrap">
          <SectionHead
            eyebrow="Section 01"
            title="Competitions &amp; Hackathons"
            sub="Watch our young coders compete, create, and innovate on the national and international stage."
            color="#0a55c5"
          />
          <div className="ev-video-grid">
            <YTVideo id="FzQgP5t1w0k" title="iTrainKids Competition 1" />
            <YTVideo id="r6sOsrW82es" title="iTrainKids Competition 2" />
            <YTVideo id="Uqor_Ue4nro" title="iTrainKids Competition 3" />
          </div>
        </div>
      </section>

      {/* ══ SECTION 2 — Sign Up / Partner CTA ══ */}
      <section className="ev-section ev-section--cta ev-cta-blue">
        <div className="wrap">
          <div className="ev-cta-card">
            <div className="ev-cta-card-left">
              <div className="ev-cta-icon">🏆</div>
              <div>
                <h3 className="ev-cta-title">Sign Up or Partner with Us</h3>
                <p className="ev-cta-text">
                  To sign up or partner with us for the competition, please download the
                  iTrainKids Competition Booklet for full details on how to participate.
                </p>
              </div>
            </div>
            <div className="ev-cta-actions">
              <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="btn ev-btn-dl">
                <Download size={16} /> Download Booklet
              </a>
              <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="btn ev-btn-wa">
                <MessageCircle size={15} /> WhatsApp Us
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ══ SECTION 3 — Competition Preparation / Holiday Bootcamp ══ */}
      <section className="ev-section ev-section--light">
        <div className="wrap">
          <SectionHead
            eyebrow="Section 03"
            title="Competition Preparation &amp; Holiday Bootcamp"
            sub="Intensive preparation sessions to sharpen skills and build confidence before the big day."
            color="#ff0062"
          />
          <div className="ev-video-grid">
            <YTVideo id="CmYECLHNq9U" title="Bootcamp Preparation 1" />
            <YTVideo id="kB2r9_mauAY" title="Bootcamp Preparation 2" />
            <YTVideo id="RwwC40ioVX4" title="Bootcamp Preparation 3" />
          </div>
        </div>
      </section>

      {/* ══ SECTION 4 — Bootcamp & Free Trial ══ */}
      <section className="ev-section ev-section--dark-alt">
        <div className="wrap">
          <SectionHead
            eyebrow="Section 04"
            title="Bootcamp &amp; Free Trial"
            sub="Hands-on bootcamps and free trial sessions where children get a taste of real iTrainKids learning."
            color="#ffc700"
          />
          <div className="ev-img-grid">
            {[
              { file: 'bootcamp3.jpg', tag: 'Holiday Bootcamp' },
              { file: 'bootcamp3.jpg', tag: 'Free Trial Session' },
              { file: 'bootcamp3.jpg', tag: 'Weekend Workshop' },
            ].map((item, i) => (
              <div key={i} className="ev-img-card">
                <img src={`/${item.file}`} alt={`iTrainKids ${item.tag}`} />
                <div className="ev-img-overlay"><span className="ev-img-tag">{item.tag}</span></div>
              </div>
            ))}
          </div>
          <div className="ev-bootcamp-cta">
            <p>Interested in our next bootcamp or free trial session?</p>
            <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="btn ev-btn-yellow">
              <MessageCircle size={15} /> Register Your Interest
            </a>
          </div>
        </div>
      </section>

      {/* ══ SECTION 5 — Digital Maker Fair ══ */}
      <section className="ev-section ev-section--light">
        <div className="wrap">
          <SectionHead
            eyebrow="Section 05"
            title="Digital Maker Fair"
            sub="Showcasing the incredible creations from our young digital makers — apps, robots, games, and more."
            color="#01956a"
          />
          <div className="ev-video-grid">
            <YTVideo id="OwrisDAe4xE" title="Digital Maker Fair 1" />
            <YTVideo id="mhYNEoYFkiU" title="Digital Maker Fair 2" />
            <YTVideo id="NpUXelBVtMk" title="Digital Maker Fair 3" />
          </div>
        </div>
      </section>

      {/* ══ SECTION 6 — Corporate Employee Wellbeing ══ */}
      <section className="ev-section ev-section--dark-alt">
        <div className="wrap">
          <SectionHead
            eyebrow="Section 06"
            title="Corporate Employee Wellbeing"
            sub="iTrainKids brings coding workshops to the workplace — engaging employees and their families through fun STEAM activities."
            color="#0a55c5"
          />
          <div className="ev-video-grid">
            <YTVideo id="t01HNZTqW7k" title="Corporate Wellbeing 1" />
            <YTVideo id="UzTHTtme7rk" title="Corporate Wellbeing 2" />
            <YTVideo id="8bIn4txiNtQ" title="Corporate Wellbeing 3" />
          </div>
          <div className="ev-corp-cta">
            <div className="ev-corp-cta-text">
              <h3>Partner with Us for Your Next Corporate Event</h3>
              <p>We tailor STEAM and coding workshops for corporate teams, family days, and CSR programmes.</p>
            </div>
            <Link to="/contact" className="btn ev-btn-blue">
              Get in Touch <ChevronRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* ══ SECTION 7 — CSR / #SenangCode ══ */}
      <section className="ev-section ev-section--csr">
        <div className="wrap ev-csr-inner">
          <div className="ev-csr-left">
            <SectionHead
              eyebrow="Section 07 · CSR"
              title="Corporate Social Responsibility"
              color="#01956a"
            />
            <div className="ev-csr-hashtag">#SenangCode</div>
            <p className="ev-csr-desc">
              <strong>#SenangCode</strong> with Malaysia National Library aims to empower
              <strong> 10,000 Malaysian children</strong> yearly with coding skills — bringing
              free digital education to communities across the country.
            </p>
            <div className="ev-csr-badges">
              <span className="ev-csr-badge ev-csr-badge--green">10,000 Children / Year</span>
              <span className="ev-csr-badge ev-csr-badge--blue">National Library Malaysia</span>
              <span className="ev-csr-badge ev-csr-badge--pink">Free Coding Education</span>
            </div>
            <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="btn ev-btn-green">
              <MessageCircle size={15} /> Partner with Us
            </a>
          </div>
          <div className="ev-csr-right">
            <YTVideo id="PIyuyZhENL8" title="#SenangCode CSR" />
          </div>
        </div>
      </section>

      {/* ══ Bottom CTA ══ */}
      <section className="ev-bottom-cta">
        <div className="ev-bottom-cta-bg" aria-hidden="true" />
        <div className="wrap ev-bottom-inner">
          <div>
            <div className="ev-eyebrow ev-eyebrow--light">Get Involved</div>
            <h2 className="ev-bottom-title">Ready to Be Part of Something Bigger?</h2>
            <p className="ev-bottom-sub">
              Whether you're a parent, school, or corporation — there's a place for you in the iTrainKids community.
            </p>
          </div>
          <div className="ev-bottom-actions">
            <Link to="/contact" className="btn ev-btn-yellow">
              Contact Us <ChevronRight size={15} />
            </Link>
            <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="btn ev-btn-wa">
              <MessageCircle size={15} /> WhatsApp
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
