import React from 'react';
import { MapPin, Clock, Phone, Mail, ExternalLink } from 'lucide-react';
import { LOCATIONS } from '../data/courses';
import './Locations.css';

const FLAG = {
  'KL Trillion': '🇲🇾', 'Bukit Jalil': '🇲🇾',
  'Mount Austin, JB': '🇲🇾', 'Vietnam': '🇻🇳', 'Bhutan': '🇧🇹',
};

export default function Locations() {
  return (
    <section className="locations" id="locations">
      <div className="wrap">
        <div style={{ marginBottom: 40 }}>
          <div className="eyebrow">Our Locations</div>
          <h2 className="section-heading">Find Us <span className="accent">Near You</span></h2>
          <p className="section-sub">
            Centres across Malaysia and internationally. Find your nearest iTrainKids campus.
          </p>
        </div>

        <div className="loc-grid">
          {LOCATIONS.map((loc, i) => (
            <div key={i} className={`loc-card${i === 0 ? ' primary' : ''}`}>
              <div className="loc-flag">{FLAG[loc.name] || '🌏'}</div>
              <div className="loc-name">iTrainKids @ {loc.name}</div>
              <div className="loc-row"><MapPin size={13} /><span>{loc.address}</span></div>
              <div className="loc-row"><Clock size={13} /><span>{loc.hours}</span></div>
              <div className="loc-row"><Phone size={13} /><a href={`tel:${loc.phone}`}>{loc.phone}</a></div>
              <div className="loc-row"><Mail size={13} /><a href={`mailto:${loc.email}`}>{loc.email}</a></div>
              <a href={loc.mapUrl} target="_blank" rel="noopener noreferrer" className="loc-map">
                <MapPin size={12} /> View on Map <ExternalLink size={11} />
              </a>
            </div>
          ))}
        </div>

        <div className="hotline">
          <div className="hotline-left">
            <span className="hotline-emoji">📞</span>
            <div>
              <div className="hotline-num">+603 2733 0337</div>
              <div className="hotline-sub">Customer Service — Ready to Help</div>
            </div>
          </div>
          <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="btn btn-primary">
            Chat on WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}
