import React from 'react';
import { MapPin, Clock, Phone, Mail, ExternalLink, MessageCircle } from 'lucide-react';
import { LOCATIONS } from '../data/courses';
import './Locations.css';

const COUNTRY_META = {
  'KL Trillion':      { flag: '🇲🇾', country: 'Malaysia', accent: '#0a55c5' },
  'Bukit Jalil':      { flag: '🇲🇾', country: 'Malaysia', accent: '#0a55c5' },
  'Mount Austin, JB': { flag: '🇲🇾', country: 'Malaysia', accent: '#0a55c5' },
  'Vietnam':          { flag: '🇻🇳', country: 'Vietnam',  accent: '#da251d' },
  'Bhutan':           { flag: '🇧🇹', country: 'Bhutan',   accent: '#FF8000' },
};

const MALAYSIA_NAMES      = ['KL Trillion', 'Bukit Jalil', 'Mount Austin, JB'];
const INTERNATIONAL_NAMES = ['Vietnam', 'Bhutan'];

export default function Locations() {
  const myLocations   = LOCATIONS.filter(l => MALAYSIA_NAMES.includes(l.name));
  const intlLocations = LOCATIONS.filter(l => INTERNATIONAL_NAMES.includes(l.name));

  return (
    <section className="locations" id="locations">
      <div className="wrap">

        <div className="loc-header">
          <div className="eyebrow">Our Locations</div>
          <h2 className="section-heading">Find Us <span className="accent">Near You</span></h2>
          <p className="section-sub">
            Centres across Malaysia and internationally — find your nearest iTrainKids campus.
          </p>
        </div>

        <div className="loc-region">
          <div className="loc-region-label">
            <span className="loc-region-flag">🇲🇾</span>
            <span>Malaysia</span>
            <span className="loc-region-count">{myLocations.length} locations</span>
          </div>
          <div className="loc-grid">
            {myLocations.map((loc, i) => (
              <LocationCard key={loc.name} loc={loc} meta={COUNTRY_META[loc.name]} featured={i === 0} />
            ))}
          </div>
        </div>

        <div className="loc-region">
          <div className="loc-region-label">
            <span className="loc-region-flag">🌏</span>
            <span>International</span>
            <span className="loc-region-count">{intlLocations.length} locations</span>
          </div>
          <div className="loc-grid loc-grid--intl">
            {intlLocations.map(loc => (
              <LocationCard key={loc.name} loc={loc} meta={COUNTRY_META[loc.name]} />
            ))}
          </div>
        </div>

        <div className="hotline">
          <div className="hotline-left">
            <div className="hotline-icon">📞</div>
            <div>
              <div className="hotline-eyebrow">Customer Hotline</div>
              <div className="hotline-num">+603 2733 0337</div>
              <div className="hotline-sub">Mon – Sat &nbsp;·&nbsp; 9:00 AM – 6:00 PM</div>
            </div>
          </div>
          <div className="hotline-actions">
            <a href="tel:+60327330337" className="btn btn-ghost btn-call">
              <Phone size={15} /> Call Now
            </a>
            <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              <MessageCircle size={15} /> Chat on WhatsApp
            </a>
          </div>
        </div>

      </div>
    </section>
  );
}

function LocationCard({ loc, meta, featured }) {
  return (
    <div
      className={`loc-card${featured ? ' loc-card--featured' : ''}`}
      style={{ '--card-accent': meta?.accent || 'var(--violet-soft)' }}
    >
      <div className="loc-card-header">
        <span className="loc-card-flag">{meta?.flag || '🌏'}</span>
        <span className="loc-card-country">{meta?.country || 'International'}</span>
      </div>

      <div className="loc-name">iTrainKids @ {loc.name}</div>

      <div className="loc-rows">
        <div className="loc-row"><MapPin size={13} /><span>{loc.address}</span></div>
        <div className="loc-row"><Clock size={13} /><span>{loc.hours}</span></div>
        <div className="loc-row"><Phone size={13} /><a href={`tel:${loc.phone}`}>{loc.phone}</a></div>
        <div className="loc-row"><Mail size={13} /><a href={`mailto:${loc.email}`}>{loc.email}</a></div>
      </div>

      <a href={loc.mapUrl} target="_blank" rel="noopener noreferrer" className="loc-map-btn">
        <MapPin size={12} /> View on Map <ExternalLink size={11} />
      </a>
    </div>
  );
}
