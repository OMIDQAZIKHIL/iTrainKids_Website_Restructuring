import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AdminApp  from './admin/AdminApp';
import StaffApp  from './staff/StaffApp';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Courses from './components/Courses';
import Methodology from './components/Methodology';
import Footer from './components/Footer';
import CoursePage from './pages/CoursePage';
import AboutPage from './pages/About';
import LocationsPage from './pages/Locations';
import LocationPage from './pages/LocationPage';
import IslamicPage from './pages/IslamicPage';
import FranchisePage from './pages/FranchisePage';
import ContactPage from './pages/ContactPage';
import EventsPage from './pages/EventsPage';
import CareersPage from './pages/CareersPage';
import SignInPage   from './pages/SignInPage';
import './App.css';
// About section was moved to a dedicated page: ./pages/About.jsx

function ScrollTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const fn = () => setShow(window.scrollY > 500);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);
  if (!show) return null;
  return (
    <button className="scroll-top" onClick={() => window.scrollTo({ top:0, behavior:'smooth' })} aria-label="Back to top">
      ↑
    </button>
  );
}

function HomePage() {
  return (
    <div className="app">
      <Navbar />
      <main>
        <Hero />
        {/* About moved to its own page */}
        <Courses />
        <Methodology />
      </main>
      <Footer />
      <ScrollTop />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/courses/:slug" element={<CoursePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/locations" element={<LocationsPage />} />
        <Route path="/locations/:slug" element={<LocationPage />} />
        <Route path="/itrainkids-islamic" element={<IslamicPage />} />
        <Route path="/franchise" element={<FranchisePage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/events"   element={<EventsPage />} />
        <Route path="/careers"  element={<CareersPage />} />
        <Route path="/sign-in"  element={<SignInPage />} />
        <Route path="*" element={<HomePage />} />
        {/* Super Admin Portal — /admin/* */}
        <Route path="/admin/*" element={<AdminApp />} />
        {/* Staff Admin Portal — /staff/* */}
        <Route path="/staff/*" element={<StaffApp />} />
      </Routes>
    </BrowserRouter>
  );
}
