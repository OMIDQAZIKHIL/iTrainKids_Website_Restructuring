import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { newsletterApi } from '../services/api';
import './Footer.css';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [st, setSt] = useState('idle');
  const [msg, setMsg] = useState('');

  const sub = async e => {
    e.preventDefault();
    setSt('loading');
    try {
      const r = await newsletterApi.subscribe(email);
      setMsg(r.message); setSt('ok'); setEmail('');
    } catch (er) { setMsg(er.message); setSt('err'); }
  };

  return (
    <footer className="footer">
      <div className="footer-main wrap">
        <div className="f-brand">
          <div className="f-logo">
            <img src="/itrainlogo.png" alt="iTrainKids" className="f-logo-img" />
          </div>
          <p className="f-tagline">
            Hands-on STEAM and coding programmes that help children learn by building, experimenting,
            and presenting with confidence.
          </p>
          <div className="f-contacts">
            <span>📍 C-L19-8, KL Trillion, 338 Jalan Tun Razak, 50400 KL</span>
            <a href="tel:+60327330337">📞 +603 2733 0337</a>
            <a href="tel:+60127980622">📱 +6012 798 0622</a>
            <a href="mailto:info@itrainkids.com">✉️ info@itrainkids.com</a>
          </div>
        </div>

        <div className="f-col">
          <h4>Company</h4>
          <a href="/#home">Home</a>
          <Link to="/about">About Us</Link>
          <a href="/#programs">Programs</a>
          <Link to="/locations">Locations</Link>
          <a href="/#contact">Contact</a>
        </div>

        <div className="f-col">
          <h4>Courses</h4>
          <a href="/#programs">Minecraft Education</a>
          <a href="/#programs">Scratch Animation</a>
          <a href="/#programs">MIT App Inventor</a>
          <a href="/#programs">Web Development</a>
          <a href="/#programs">Robotics with Coding</a>
          <a href="/#programs">3D Printing</a>
          <a href="/#programs">STEAM Science Kit</a>
          <a href="/#programs">Data Science</a>
        </div>

        <div className="f-col f-nl">
          <h4>Newsletter</h4>
          <p>Get updates on new courses, events, and learning tips for your child.</p>
          <form onSubmit={sub} className="f-nl-form">
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="your@email.com" required />
            <button type="submit" className="btn btn-primary">
              {st === 'loading' ? '…' : 'Join'}
            </button>
          </form>
          {msg && <div className={`f-nl-msg ${st === 'ok' ? 'ok' : 'err'}`}>{msg}</div>}
          <div className="f-socials">
            {[['F','https://web.facebook.com/itrain.kids'],['IG','https://www.instagram.com/itrainkids_my/'],['TT','https://www.tiktok.com/@itrainkidsmalaysia'],['IN','https://my.linkedin.com/company/itrainkids']].map(([n,h]) => (
              <a key={n} href={h} target="_blank" rel="noopener noreferrer" className="f-social">{n}</a>
            ))}
          </div>
        </div>
      </div>

      <div className="footer-bar wrap">
        <p>© {new Date().getFullYear()} iTrainKids Malaysia — A member of iTrainAsia</p>
        <p>Built for the next generation of innovators 🚀</p>
      </div>
    </footer>
  );
}
