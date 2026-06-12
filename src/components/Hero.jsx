import React from 'react';
import { Play, ArrowRight, Star, Users, BookOpen, MapPin } from 'lucide-react';
import './Hero.css';

const PILLS = [
  { dot: '#0a55c5', label: 'Coding & Programming' },
  { dot: '#01956a', label: 'STEAM Science' },
  { dot: '#ff0062', label: 'AI & Robotics' },
  { dot: '#ffc700', label: 'Digital Literacy' },
];

export default function Hero() {
  const heroStyle = {
    backgroundImage: `linear-gradient(90deg, rgba(7,17,42,1) 0%, rgba(7,17,42,0.95) 22%, rgba(7,17,42,0.7) 38%, rgba(7,17,42,0) 62%), url('/hero.jpeg')`,
    // first layer (gradient) stays centered-left, second layer (photo) shifted lower to reveal heads
    backgroundPosition: 'left center, right 45%',
    backgroundSize: 'cover, cover',
    backgroundRepeat: 'no-repeat',
  };

  return (
    <section className="hero" id="home" style={heroStyle}>
      <div className="hero-canvas">
        <div className="hero-orb orb-a" />
        <div className="hero-orb orb-b" />
        <div className="hero-orb orb-c" />
        <div className="hero-grid" />
      </div>

      <div className="wrap hero-body">
        {/* LEFT */}
        <div>

          <h1 className="hero-h1">
            <span className="hi hi-white">Learn.</span><br />
            <span className="hi hi-blue">Build.</span><br />
            <span className="hi hi-gold">Compete.</span>
          </h1>

          <p className="hero-p">
            Interactive coding &amp; STEAM classes that build problem-solving, critical thinking,
            and real-world skills — taught by expert instructors in small, hands-on sessions.
          </p>

          <div className="hero-actions">
            <a href="#contact" className="btn btn-primary">
              Start Learning Today <ArrowRight size={16} />
            </a>
            <a href="https://www.youtube.com/watch?v=CmYECLHNq9U"
              target="_blank" rel="noopener noreferrer" className="hero-play">
              <div className="play-ring">
                <Play size={14} fill="currentColor" />
              </div>
              Watch how it works
            </a>
          </div>

          <div className="hero-pills">
            {PILLS.map(p => (
              <div key={p.label} className="hero-pill">
                <div className="hero-pill-dot" style={{ background: p.dot }} />
                <span className="hero-pill-label" style={{ color: p.dot }}>{p.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* image applied via background */}
      </div>
    </section>
  );
}
