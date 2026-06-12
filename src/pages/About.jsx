import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Clock3, Globe, HeartHandshake, Rocket, ShieldCheck, Sparkles, Star, Target, Trophy, Users } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import './About.css';

const IMPACT = [
  { value: '10K+', label: 'Students inspired' },
  { value: '5', label: 'Countries reached' },
  { value: '4.8★', label: 'Parent rating' },
  { value: '20+', label: 'Hands-on programmes' },
];

const VALUES = [
  { icon: <Sparkles size={18} />, title: 'Creative confidence', text: 'Every child gets room to build, test, and present ideas with pride.' },
  { icon: <ShieldCheck size={18} />, title: 'Safe guidance', text: 'Structured lessons and supportive trainers help learners progress with clarity.' },
  { icon: <Users size={18} />, title: 'Small-group support', text: 'We keep sessions personal so students get feedback, attention, and momentum.' },
  { icon: <Rocket size={18} />, title: 'Future-ready skills', text: 'Coding, robotics, AI, and problem solving are woven into every path.' },
];

const JOURNEY = [
  { step: '01', title: 'Discover', text: 'We understand the child’s interests, age, and current comfort with tech.' },
  { step: '02', title: 'Build', text: 'Students learn through guided projects, experiments, and playful challenges.' },
  { step: '03', title: 'Compete', text: 'They apply skills in showcases, activities, and confidence-building competitions.' },
  { step: '04', title: 'Grow', text: 'Learners leave with stronger logic, communication, and a maker mindset.' },
];

function Metric({ value, label }) {
  return (
    <div className="about-metric">
      <div className="about-metric-value">{value}</div>
      <div className="about-metric-label">{label}</div>
    </div>
  );
}

export default function AboutPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="about-page">
      <Navbar />

      <main className="about-main">
        <section className="about-hero">
          <div className="wrap about-hero-grid">
            <div className="about-hero-copy fade-up">
              <div className="eyebrow">About iTrainKids</div>
              <h1 className="about-title">
                Building confident creators through <span className="accent">STEAM, coding, and play</span>
              </h1>
              <p className="about-lead">
                iTrainKids helps children turn curiosity into real skills. We combine hands-on lessons,
                mentor-led guidance, and friendly competition so learners grow into thoughtful digital creators.
              </p>

              <div className="about-actions">
                <Link to="/#programs" className="btn btn-primary">
                  Explore programs <ArrowRight size={15} />
                </Link>
                <Link to="/#contact" className="btn btn-ghost">
                  Talk to us
                </Link>
              </div>

              <div className="about-trust">
                <div className="about-trust-item"><CheckCircle2 size={15} /> Hands-on learning</div>
                <div className="about-trust-item"><CheckCircle2 size={15} /> Small class sizes</div>
                <div className="about-trust-item"><CheckCircle2 size={15} /> Real-world outcomes</div>
              </div>
            </div>

            <div className="about-hero-visual fade-up">
              <div className="about-visual-card">
                <div className="about-visual-orb orb-1" />
                <div className="about-visual-orb orb-2" />
                <div className="about-visual-orb orb-3" />
                <div className="about-visual-badge">Learning in action</div>
                <div className="about-visual-stack">
                  <div className="about-visual-chip chip-blue">STEAM</div>
                  <div className="about-visual-chip chip-gold">Coding</div>
                  <div className="about-visual-chip chip-pink">Compete</div>
                </div>
                <div className="about-visual-center">
                  <div className="about-visual-icon"><Sparkles size={22} /></div>
                  <div className="about-visual-text">A bright, structured learning journey that feels playful and purposeful.</div>
                </div>
              </div>

              <div className="about-hero-side">
                <div className="about-side-card strong">
                  <div className="about-side-icon"><Trophy size={20} /></div>
                  <div>
                    <div className="about-side-title">Competition-ready learning</div>
                    <div className="about-side-text">Students are guided to present, test, and improve their ideas with confidence.</div>
                  </div>
                </div>

                <div className="about-side-card">
                  <div className="about-side-icon blue"><Target size={20} /></div>
                  <div>
                    <div className="about-side-title">Structured pathways</div>
                    <div className="about-side-text">Clear levels help children progress from beginner curiosity to advanced projects.</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="about-impact">
          <div className="wrap about-impact-grid">
            {IMPACT.map(item => <Metric key={item.label} value={item.value} label={item.label} />)}
          </div>
        </section>

        <section className="about-story">
          <div className="wrap about-story-grid">
            <div className="about-story-panel">
              <div className="eyebrow">Our Story</div>
              <h2 className="section-heading">Learning that feels practical, exciting, and personal</h2>
              <p className="section-sub">
                We design every class to help children understand technology by doing, not just watching.
                That means hands-on projects, gentle coaching, and enough challenge to keep them curious.
              </p>
              <div className="about-story-points">
                <div className="about-point"><BookOpen size={16} /> Curriculum built for young learners</div>
                <div className="about-point"><HeartHandshake size={16} /> Supportive trainers who teach with patience</div>
                <div className="about-point"><Globe size={16} /> A growing community across multiple markets</div>
              </div>
            </div>

            <div className="about-story-panel accent-panel">
              <div className="about-story-badge"><Clock3 size={15} /> How we work</div>
              <div className="about-story-quote">
                Small groups, structured lessons, and hands-on projects help each child stay engaged long enough to understand the why behind the what.
              </div>
              <div className="about-story-mini-grid">
                <div><span>Focus</span><strong>Creative confidence</strong></div>
                <div><span>Format</span><strong>Guided project learning</strong></div>
                <div><span>Outcome</span><strong>Real skills and presentation ability</strong></div>
                <div><span>Support</span><strong>Friendly feedback every step</strong></div>
              </div>
            </div>
          </div>
        </section>

        <section className="about-values">
          <div className="wrap">
            <div className="about-section-head">
              <div>
                <div className="eyebrow">What We Stand For</div>
                <h2 className="section-heading">Built around children, designed for growth</h2>
              </div>
              <p className="section-sub about-section-sub">
                These are the ideas that shape how we teach, support, and celebrate every learner.
              </p>
            </div>

            <div className="about-value-grid">
              {VALUES.map(item => (
                <article key={item.title} className="about-value-card">
                  <div className="about-value-icon">{item.icon}</div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="about-journey">
          <div className="wrap about-journey-wrap">
            <div className="about-journey-intro">
              <div className="eyebrow">Our Process</div>
              <h2 className="section-heading">A simple path from curiosity to confidence</h2>
              <p className="section-sub">
                Every student follows a learning journey that builds momentum, celebrates progress, and ends with something tangible.
              </p>
            </div>

            <div className="about-journey-grid">
              {JOURNEY.map(item => (
                <article key={item.step} className="about-journey-card">
                  <div className="about-journey-step">{item.step}</div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="about-cta-block">
          <div className="wrap about-cta-inner">
            <div>
              <div className="eyebrow">Ready to Begin?</div>
              <h2 className="section-heading">Let’s find the right programme for your child</h2>
              <p className="section-sub">
                Whether you want beginner coding, robotics, or a more advanced path, we can help you choose the right fit.
              </p>
            </div>
            <div className="about-cta-actions">
              <Link to="/#contact" className="btn btn-primary">
                Contact us <ArrowRight size={15} />
              </Link>
              <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                WhatsApp
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
