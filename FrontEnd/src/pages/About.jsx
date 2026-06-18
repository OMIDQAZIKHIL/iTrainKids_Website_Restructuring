import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BookOpen, CheckCircle2, Globe,
  HeartHandshake, Rocket, ShieldCheck, Sparkles,
  Star, Target, Trophy, Users, Clock3, MessageCircle,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import './About.css';

const IMPACT = [
  { value: '10K+', label: 'Students Inspired',    color: '#0a55c5' },
  { value: '5+',   label: 'Countries Reached',    color: '#ff0062' },
  { value: '4.8★', label: 'Average Rating',        color: '#ffc700' },
  { value: '20+',  label: 'Hands-on Programmes',  color: '#01956a' },
];

const VALUES = [
  { icon: <Sparkles   size={20} />, color: '#0a55c5', title: 'Creative Confidence',  text: 'Every child gets room to build, test, and present ideas with pride.' },
  { icon: <ShieldCheck size={20}/>, color: '#ff0062', title: 'Safe Guidance',         text: 'Structured lessons and supportive trainers help learners progress with clarity.' },
  { icon: <Users      size={20} />, color: '#ffc700', title: 'Small-Group Support',   text: 'We keep sessions personal so students get feedback, attention, and momentum.' },
  { icon: <Rocket     size={20} />, color: '#01956a', title: 'Future-Ready Skills',   text: 'Coding, robotics, AI, and problem solving are woven into every path.' },
];

const JOURNEY = [
  { step: '01', title: 'Discover',  color: '#0a55c5', text: 'We understand the child\'s interests, age, and current comfort with tech.' },
  { step: '02', title: 'Build',     color: '#ff0062', text: 'Students learn through guided projects, experiments, and playful challenges.' },
  { step: '03', title: 'Compete',   color: '#ffc700', text: 'They apply skills in showcases, activities, and confidence-building competitions.' },
  { step: '04', title: 'Grow',      color: '#01956a', text: 'Learners leave with stronger logic, communication, and a maker mindset.' },
];

const STORY_POINTS = [
  { icon: <BookOpen      size={16} />, color: '#0a55c5', text: 'Curriculum built for young learners' },
  { icon: <HeartHandshake size={16}/>, color: '#ff0062', text: 'Supportive trainers who teach with patience' },
  { icon: <Globe         size={16} />, color: '#01956a', text: 'A growing community across multiple markets' },
];

export default function AboutPage() {
  useEffect(() => { window.scrollTo(0, 0); }, []);

  return (
    <div className="ab-page">
      <Navbar />

      {/* ── Hero ── */}
      <section className="ab-hero">
        <div className="ab-hero-bg" aria-hidden="true">
          <div className="ab-hero-grid" />
          <div className="ab-glow ab-glow--tl" />
          <div className="ab-glow ab-glow--br" />
        </div>

        <div className="wrap ab-hero-inner">
          <div className="ab-hero-left fade-up">
            <Link to="/" className="ab-back-link">
              <ArrowRight size={14} style={{ transform: 'rotate(180deg)' }} /> Back to Home
            </Link>
            <div className="ab-eyebrow">About iTrainKids</div>
            <h1 className="ab-hero-title">
              Building Confident Creators Through{' '}
              <span className="ab-accent">STEAM, Coding &amp; Play</span>
            </h1>
            <p className="ab-hero-lead">
              iTrainKids helps children turn curiosity into real skills. We combine hands-on
              lessons, mentor-led guidance, and friendly competition so learners grow into
              thoughtful digital creators.
            </p>

            <div className="ab-hero-actions">
              <Link to="/contact" className="btn ab-btn-primary">
                Talk to Us <ArrowRight size={15} />
              </Link>
              <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="btn ab-btn-wa">
                <MessageCircle size={15} /> WhatsApp
              </a>
            </div>

            <div className="ab-trust">
              {['Hands-on learning', 'Small class sizes', 'Real-world outcomes'].map(t => (
                <span key={t} className="ab-trust-chip"><CheckCircle2 size={13} /> {t}</span>
              ))}
            </div>
          </div>

          <div className="ab-hero-right fade-up">
            <div className="ab-hero-card">
              <div className="ab-hero-card-badge">Learning in Action</div>
              <div className="ab-hero-chips">
                <span className="ab-chip ab-chip--blue">STEAM</span>
                <span className="ab-chip ab-chip--yellow">Coding</span>
                <span className="ab-chip ab-chip--pink">Compete</span>
              </div>
              <div className="ab-hero-card-center">
                <div className="ab-hero-card-icon"><Sparkles size={24} /></div>
                <p className="ab-hero-card-text">
                  A bright, structured learning journey that feels playful and purposeful.
                </p>
              </div>
            </div>

            <div className="ab-side-cards">
              <div className="ab-side-card ab-side-card--wide">
                <div className="ab-side-icon ab-side-icon--blue"><Trophy size={20} /></div>
                <div>
                  <div className="ab-side-title">Competition-ready learning</div>
                  <div className="ab-side-text">Students are guided to present, test, and improve their ideas with confidence.</div>
                </div>
              </div>
              <div className="ab-side-card">
                <div className="ab-side-icon ab-side-icon--pink"><Target size={20} /></div>
                <div>
                  <div className="ab-side-title">Structured pathways</div>
                  <div className="ab-side-text">Clear levels help children progress from beginner to advanced.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Impact stats ── */}
      <section className="ab-impact">
        <div className="wrap ab-impact-grid">
          {IMPACT.map(m => (
            <div key={m.label} className="ab-metric" style={{ '--mc': m.color }}>
              <div className="ab-metric-val">{m.value}</div>
              <div className="ab-metric-lbl">{m.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Our Story ── */}
      <section className="ab-story">
        <div className="wrap ab-story-grid">
          <div className="ab-story-left">
            <div className="ab-eyebrow">Our Story</div>
            <h2 className="ab-section-title">Learning that Feels Practical, Exciting &amp; Personal</h2>
            <p className="ab-section-sub">
              We design every class to help children understand technology by doing, not just watching.
              That means hands-on projects, gentle coaching, and enough challenge to keep them curious.
            </p>
            <div className="ab-story-points">
              {STORY_POINTS.map(p => (
                <div key={p.text} className="ab-story-point" style={{ '--sp': p.color }}>
                  <div className="ab-story-point-icon">{p.icon}</div>
                  <span>{p.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="ab-story-right">
            <div className="ab-story-badge"><Clock3 size={14} /> How we work</div>
            <blockquote className="ab-story-quote">
              Small groups, structured lessons, and hands-on projects help each child stay engaged
              long enough to understand the <em>why</em> behind the what.
            </blockquote>
            <div className="ab-mini-grid">
              {[
                { lbl: 'Focus',    val: 'Creative confidence' },
                { lbl: 'Format',   val: 'Guided project learning' },
                { lbl: 'Outcome',  val: 'Real skills & presentation ability' },
                { lbl: 'Support',  val: 'Friendly feedback every step' },
              ].map(r => (
                <div key={r.lbl} className="ab-mini-item">
                  <span className="ab-mini-lbl">{r.lbl}</span>
                  <strong className="ab-mini-val">{r.val}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Values ── */}
      <section className="ab-values">
        <div className="wrap">
          <div className="ab-section-header">
            <div>
              <div className="ab-eyebrow">What We Stand For</div>
              <h2 className="ab-section-title">Built Around Children, Designed for Growth</h2>
            </div>
            <p className="ab-section-sub ab-section-sub--right">
              These are the ideas that shape how we teach, support, and celebrate every learner.
            </p>
          </div>

          <div className="ab-values-grid">
            {VALUES.map(v => (
              <article key={v.title} className="ab-value-card" style={{ '--vc': v.color }}>
                <div className="ab-value-icon">{v.icon}</div>
                <h3 className="ab-value-title">{v.title}</h3>
                <p className="ab-value-text">{v.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Journey ── */}
      <section className="ab-journey">
        <div className="wrap">
          <div className="ab-section-header ab-section-header--center">
            <div className="ab-eyebrow">Our Process</div>
            <h2 className="ab-section-title">A Simple Path from Curiosity to Confidence</h2>
            <p className="ab-section-sub">
              Every student follows a learning journey that builds momentum, celebrates
              progress, and ends with something tangible.
            </p>
          </div>

          <div className="ab-journey-grid">
            {JOURNEY.map(j => (
              <article key={j.step} className="ab-journey-card" style={{ '--jc': j.color }}>
                <div className="ab-journey-num">{j.step}</div>
                <h3 className="ab-journey-title">{j.title}</h3>
                <p className="ab-journey-text">{j.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="ab-cta">
        <div className="ab-cta-bg" aria-hidden="true">
          <div className="ab-cta-glow" />
        </div>
        <div className="wrap ab-cta-inner">
          <div className="ab-cta-left">
            <div className="ab-eyebrow ab-eyebrow--light">Ready to Begin?</div>
            <h2 className="ab-cta-title">
              Let's Find the Right Programme for Your Child
            </h2>
            <p className="ab-cta-sub">
              Whether you want beginner coding, robotics, or a more advanced path —
              we'll help you choose the perfect fit.
            </p>
          </div>
          <div className="ab-cta-actions">
            <Link to="/contact" className="btn ab-btn-primary">
              Contact Us <ArrowRight size={15} />
            </Link>
            <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="btn ab-btn-outline">
              <MessageCircle size={15} /> WhatsApp
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
