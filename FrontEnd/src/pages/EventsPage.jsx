import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, MessageCircle, ChevronRight } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import './EventsPage.css';

/* ── YouTube embed helper ── */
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

/* ── Section header ── */
function SectionHead({ eyebrow, title, sub, color }) {
  return (
    <div className="ev-sec-head" style={{ '--sh': color }}>
      <div className="ev-eyebrow">{eyebrow}</div>
      <h2 className="ev-sec-title">{title}</h2>
      {sub && <p className="ev-sec-sub">{sub}</p>}
    </div>
  );
}

export default function EventsPage() {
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

      {/* ══ SECTION 1 — Competitions / Hackathons ══ */}
      <section className="ev-section ev-section--light">
        <div className="wrap">
          <SectionHead
            eyebrow="Section 01"
            title="Competitions & Hackathons"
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
              <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer"
                className="btn ev-btn-dl">
                <Download size={16} /> Download Booklet
              </a>
              <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer"
                className="btn ev-btn-wa">
                <MessageCircle size={15} /> WhatsApp Us
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ══ SECTION 3 — Competition Preparation / Holiday Bootcamp ══ */}
      <section className="ev-section ev-section--dark-alt">
        <div className="wrap">
          <SectionHead
            eyebrow="Section 03"
            title="Competition Preparation & Holiday Bootcamp"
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

      {/* ══ SECTION 4 — Bootcamp & Free Trial (images) ══ */}
      <section className="ev-section ev-section--light">
        <div className="wrap">
          <SectionHead
            eyebrow="Section 04"
            title="Bootcamp & Free Trial"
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
                <div className="ev-img-overlay">
                  <span className="ev-img-tag">{item.tag}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="ev-bootcamp-cta">
            <p>Interested in our next bootcamp or free trial session?</p>
            <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer"
              className="btn ev-btn-yellow">
              <MessageCircle size={15} /> Register Your Interest
            </a>
          </div>
        </div>
      </section>

      {/* ══ SECTION 5 — Digital Maker Fair ══ */}
      <section className="ev-section ev-section--dark-alt">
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
      <section className="ev-section ev-section--light">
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
            <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer"
              className="btn ev-btn-green">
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
            <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer"
              className="btn ev-btn-wa">
              <MessageCircle size={15} /> WhatsApp
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
