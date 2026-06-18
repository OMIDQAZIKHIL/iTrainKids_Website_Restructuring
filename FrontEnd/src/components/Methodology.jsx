import React from 'react';
import './Methodology.css';

const PILLARS = [
  { icon: '🤲', title: 'Hands-On Learning', desc: 'Our hybrid learning settings eliminate barriers for all ages, helping children create their own digital masterpieces through doing.' },
  { icon: '🔭', title: 'STEM-Focused Curriculum', desc: 'Up-to-date, customised content that helps children learn by connecting new knowledge with familiar concepts they already know.' },
  { icon: '💡', title: 'Expert Instructors', desc: 'Interactive sessions with experienced trainers who build innovative, problem-solving mindsets in every child.' },
  { icon: '👥', title: 'Small Class Sizes', desc: 'Capped groups mean every student gets personal attention, stays engaged, and progresses faster than in large classrooms.' },
];

const FEATURES = [
  { val: '10K+', lbl: 'Happy students' },
  { val: '4.8★', lbl: 'Average rating' },
  { val: '54h', lbl: 'Per course' },
  { val: '3', lbl: 'Levels per course' },
];

export default function Methodology() {
  return (
    <section className="method" id="methodology">
      <div className="wrap method-inner">
        <div className="method-left">
          <div className="eyebrow">How We Teach</div>
          <h2 className="section-heading">
            Crafting Inspiration<br /><span className="accent">of Tomorrow</span>
          </h2>
          <p className="section-sub">
            We believe in not just talking about concepts — we show them. Every session is hands-on, structured, and built around the child.
          </p>
          <div style={{ marginTop: 32 }}>
            <a href="#contact" className="btn btn-primary">Join the Experience</a>
          </div>

          <div className="method-cards" style={{ marginTop: 32 }}>
            {PILLARS.map(p => (
              <div key={p.title} className="mc">
                <div className="mc-icon">{p.icon}</div>
                <div className="mc-body">
                  <div className="mc-title">{p.title}</div>
                  <div className="mc-desc">{p.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
