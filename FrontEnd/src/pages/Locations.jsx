import React from 'react';
import { ArrowRight, Globe2, ChevronRight } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { WORLDWIDE_OVERVIEW } from '../data/locations';
import './Locations.css';

function Stat({ value, label }) {
  return (
    <div className="location-stat">
      <div className="location-stat-value">{value}</div>
      <div className="location-stat-label">{label}</div>
    </div>
  );
}

export default function LocationsPage() {
  return (
    <div className="location-shell">
      <Navbar />

      <main className="location-page location-page-index">
        <section className="location-hero location-hero-wide">
          <div className="wrap location-hero-grid">
            <div className="location-hero-copy">
              <div className="eyebrow">{WORLDWIDE_OVERVIEW.eyebrow}</div>
              <h1 className="location-title">{WORLDWIDE_OVERVIEW.title}</h1>
              <p className="location-subtitle">{WORLDWIDE_OVERVIEW.subtitle}</p>
              <p className="location-description">{WORLDWIDE_OVERVIEW.description}</p>

              <div className="location-bullets">
                {WORLDWIDE_OVERVIEW.heroBullets.map(item => (
                  <div key={item} className="location-bullet"><ChevronRight size={15} /> {item}</div>
                ))}
              </div>

              <div className="location-actions">
                {WORLDWIDE_OVERVIEW.ctas.map(button => (
                  <a
                    key={button.label}
                    href={button.href}
                    target={button.external ? '_blank' : undefined}
                    rel={button.external ? 'noopener noreferrer' : undefined}
                    className={`btn ${button.variant === 'primary' ? 'btn-primary' : 'btn-ghost'}`}
                  >
                    {button.label}
                    {button.variant === 'primary' ? <ArrowRight size={15} /> : null}
                  </a>
                ))}
              </div>
            </div>

            <div className="location-hero-panel">
              <div className="lp-panel-banner">
                <div className="lp-panel-banner-icon"><Globe2 size={18} /></div>
                <div>
                  <div className="lp-panel-banner-title">iTrainKids Worldwide</div>
                  <div className="lp-panel-banner-sub">Global Network</div>
                </div>
              </div>
              <div className="location-stat-grid">
                {WORLDWIDE_OVERVIEW.stats.map(stat => <Stat key={stat.label} value={stat.value} label={stat.label} />)}
              </div>
            </div>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
}
