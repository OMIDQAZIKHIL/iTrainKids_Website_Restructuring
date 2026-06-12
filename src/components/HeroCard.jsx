import React from 'react';
import { Star, MapPin } from 'lucide-react';
import './Hero.css';

export default function HeroCard() {
  return (
    <div className="hero-card fade-up" style={{ animationDelay: '.2s' }}>
      <div className="hc-top">
        <div className="hc-stat">
          <div className="hc-stat-val violet">10K+</div>
          <div className="hc-stat-lbl">Happy students</div>
        </div>
        <div className="hc-stat">
          <div className="hc-stat-val lime" style={{ display:'flex', alignItems:'center', gap:4 }}>
            <Star size={18} fill="currentColor" style={{ color:'var(--gold)' }} />
            4.8
          </div>
          <div className="hc-stat-lbl">Average rating</div>
        </div>
        <div className="hc-stat">
          <div className="hc-stat-val orange">10+</div>
          <div className="hc-stat-lbl">Courses offered</div>
        </div>
        <div className="hc-stat">
          <div className="hc-stat-val cyan" style={{ display:'flex', alignItems:'center', gap:4 }}>
            <MapPin size={16} /> 5
          </div>
          <div className="hc-stat-lbl">Global locations</div>
        </div>
      </div>

      <div className="hc-divider" />

      <div className="hc-partners-lbl">Trusted by industry leaders</div>
      <div className="hc-partners">
        {['Petronas','MDEC','Microsoft','Grab','Axiata','MyDIGITAL'].map(p => (
          <div key={p} className="hc-partner">{p}</div>
        ))}
      </div>
    </div>
  );
}
