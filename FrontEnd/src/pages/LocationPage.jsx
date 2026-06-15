import React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, ExternalLink, MapPin, Clock, Phone, Mail, ChevronRight } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { getLocationPage } from '../data/locations';
import './Locations.css';

const STAT_META = [
  { key: 'address', label: 'Address', icon: MapPin, color: '#0a55c5' },
  { key: 'hours',   label: 'Hours',   icon: Clock,  color: '#01956a' },
  { key: 'phone',   label: 'Phone',   icon: Phone,  color: '#ff0062' },
  { key: 'email',   label: 'Email',   icon: Mail,   color: '#ffc700' },
];

function StatCard({ label, value, Icon, color }) {
  return (
    <div className="location-detail-stat" style={{ '--sc': color }}>
      <div className="lp-stat-icon"><Icon size={15} /></div>
      <div className="lp-stat-label">{label}</div>
      <div className="lp-stat-value">{value}</div>
    </div>
  );
}

export default function LocationPage() {
  const { slug } = useParams();
  const location = getLocationPage(slug);
  const actions = location?.ctas ?? [
    { label: 'Enroll Now', href: '/#contact', variant: 'primary' },
    { label: 'Contact Us', href: '/#contact', variant: 'secondary' },
  ];

  if (!location) {
    return <Navigate to="/locations" replace />;
  }

  if (slug === 'locations') {
    return <Navigate to="/locations" replace />;
  }

  return (
    <div className="location-shell">
      <Navbar />

      <main className="location-page location-page-detail">
        <section className="location-hero">
          <div className="wrap location-hero-grid detail-grid">
            <div className="location-hero-copy">
              <div className="eyebrow">{location.eyebrow}</div>
              <h1 className="location-title">{location.title}</h1>
              <p className="location-subtitle">{location.subtitle}</p>
              <p className="location-description">{location.description}</p>

              <div className="location-bullets">
                {location.heroBullets.map(item => (
                  <div key={item} className="location-bullet"><ChevronRight size={15} /> {item}</div>
                ))}
              </div>

              <div className="location-actions">
                {actions.map(button => (
                  <a
                    key={button.label}
                    href={button.href}
                    target={button.external ? '_blank' : undefined}
                    rel={button.external ? 'noopener noreferrer' : undefined}
                    className={`btn ${button.variant === 'primary' ? 'btn-primary' : 'btn-ghost'}`}
                  >
                    {button.label}
                    {button.variant === 'primary' ? <ArrowRight size={15} /> : <ExternalLink size={15} />}
                  </a>
                ))}
              </div>
            </div>

            <div className="location-hero-panel">
              {/* Modern branded header */}
              <div className="lp-panel-banner">
                <div className="lp-panel-banner-icon"><MapPin size={18} /></div>
                <div>
                  <div className="lp-panel-banner-title">{location.title}</div>
                  <div className="lp-panel-banner-sub">{location.eyebrow}</div>
                </div>
              </div>

              {/* Stat cards */}
              <div className="location-detail-stats">
                {STAT_META.map(({ key, label, icon: Icon, color }) => (
                  <StatCard
                    key={key}
                    label={label}
                    value={location[key]}
                    Icon={Icon}
                    color={color}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="location-detail-grid-section">
          <div className="wrap location-detail-grid">
            <div className="location-info-card">
              <div className="location-card-title">Location information</div>
              <div className="location-info-row" style={{ '--ir': '#0a55c5' }}>
                <MapPin size={16} />
                <div>
                  <div className="location-info-label">Address</div>
                  <div className="location-info-value">{location.address}</div>
                </div>
              </div>
              <div className="location-info-row" style={{ '--ir': '#01956a' }}>
                <Clock size={16} />
                <div>
                  <div className="location-info-label">Hours</div>
                  <div className="location-info-value">{location.hours}</div>
                </div>
              </div>
              <div className="location-info-row" style={{ '--ir': '#ff0062' }}>
                <Phone size={16} />
                <div>
                  <div className="location-info-label">Phone</div>
                  <a href={`tel:${location.phone.replace(/\s+/g, '')}`} className="location-info-link">{location.phone}</a>
                </div>
              </div>
              <div className="location-info-row" style={{ '--ir': '#ffc700' }}>
                <Mail size={16} />
                <div>
                  <div className="location-info-label">Email</div>
                  <a href={`mailto:${location.email}`} className="location-info-link">{location.email}</a>
                </div>
              </div>
              <div className="location-inline-actions">
                <a href={actions[0].href} className="btn btn-primary">
                  {actions[0].label}
                  <ArrowRight size={15} />
                </a>
                <a href={actions[1].href} className="btn btn-ghost" target={actions[1].external ? '_blank' : undefined} rel={actions[1].external ? 'noopener noreferrer' : undefined}>
                  {actions[1].label}
                </a>
              </div>
            </div>

            <div className="location-map-card detail-map-card">
              <iframe
                title={`${location.title} map`}
                src={`https://www.google.com/maps?q=${encodeURIComponent(location.mapQuery)}&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </section>

        {location.related?.length ? (
          <section className="location-related-section">
            <div className="wrap">
              <div className="location-section-head">
                <div>
                  <div className="eyebrow">Explore more</div>
                  <h2 className="section-heading">Related location pages</h2>
                </div>
                <Link to="/locations" className="section-back-link">Back to worldwide overview</Link>
              </div>
              <div className="location-related-grid">
                {location.related.map(item => (
                  <Link key={item.slug} to={item.slug === 'locations' ? '/locations' : `/locations/${item.slug}`} className="location-related-card">
                    <span>{item.label}</span>
                    <ArrowRight size={14} />
                  </Link>
                ))}
              </div>
            </div>
          </section>
        ) : null}
      </main>

      <Footer />
    </div>
  );
}
