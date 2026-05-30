# iTrainKids Malaysia — Full Stack Website

A modern, full-stack rebuild of [itrainkids.com/malaysia](https://itrainkids.com/malaysia/) with a stunning dark UI, built with **React.js** (frontend) + **Node.js/Express** (backend).

## 🚀 Quick Start

### Prerequisites
- Node.js v18+
- npm v9+

---

## 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env     # Edit .env as needed
npm run dev              # Starts on http://localhost:5000
```

### Backend API Endpoints
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/courses` | List all courses (supports `?category=Coding&page=1`) |
| GET | `/api/courses/:slug` | Get single course by slug |
| POST | `/api/contact` | Submit contact form |
| POST | `/api/newsletter` | Subscribe to newsletter |

---

## 2. Frontend Setup

```bash
cd frontend
npm install
npm start            # Starts on http://localhost:3000
```

The frontend proxies `/api/*` requests to `http://localhost:5000` automatically (configured in `package.json`).

---

## 📁 Project Structure

```
itrainkids/
├── backend/
│   ├── src/
│   │   ├── server.js              # Express app entry
│   │   ├── routes/
│   │   │   ├── courses.js
│   │   │   ├── contact.js
│   │   │   └── newsletter.js
│   │   └── controllers/
│   │       ├── coursesController.js   # All 10 courses data
│   │       ├── contactController.js
│   │       └── newsletterController.js
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── public/
    │   └── index.html
    └── src/
        ├── App.jsx                # Root + About section
        ├── index.js
        ├── index.css              # Global design system
        ├── App.css
        ├── data/
        │   └── courses.js         # Client-side course data
        ├── services/
        │   └── api.js             # Axios API layer
        └── components/
            ├── Navbar.jsx/.css
            ├── Hero.jsx/.css
            ├── Courses.jsx/.css
            ├── CourseModal.jsx/.css
            ├── Methodology.jsx/.css
            ├── Locations.jsx/.css
            ├── ContactForm.jsx/.css
            └── Footer.jsx/.css
```

---

## ✨ Features

### Frontend
- ⚡ React 18 with hooks
- 🎨 Custom dark design system (CSS variables, no UI libraries)
- 📱 Fully responsive (mobile, tablet, desktop)
- 🖱️ Smooth scroll & sticky navbar
- 🃏 All 10 courses with modal detail view (levels, intake dates, testimonials)
- 🔍 Course filtering by category
- 📬 Contact form with validation
- 📧 Newsletter subscription
- 🗺️ All 5 locations (KL, Bukit Jalil, JB, Vietnam, Bhutan)
- 🎭 Floating animations, gradient effects, glowing orbs

### Backend
- 🔐 Helmet security headers
- 🚦 Rate limiting (100 req/15min general, 5/hour for contact)
- ✅ Input validation (express-validator)
- 📋 All 10 courses with full data (levels, testimonials, intake dates)
- 🌐 CORS configured
- 📊 Morgan request logging

---

## 🛠️ Production Deployment

### Backend
1. Set `NODE_ENV=production` in `.env`
2. Configure a real database (MongoDB/PostgreSQL) to replace in-memory stores
3. Set up nodemailer with real SMTP for contact emails
4. Deploy to Railway, Render, or any Node.js host

### Frontend
```bash
cd frontend && npm run build
```
Deploy the `build/` folder to Netlify, Vercel, or any static host.

Set `REACT_APP_API_URL=https://your-backend.com/api` in your frontend environment.

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router 6 |
| Styling | Pure CSS with design system variables |
| HTTP Client | Axios |
| Backend | Node.js, Express 4 |
| Security | Helmet, express-rate-limit |
| Validation | express-validator |
| Dev Tools | nodemon, dotenv |

---

## 💡 Next Steps (Production Enhancements)

- [ ] Add MongoDB with Mongoose for persistent data
- [ ] Integrate Stripe for online payments
- [ ] Add admin dashboard to manage courses & leads
- [ ] SEO: React Helmet for meta tags per section
- [ ] PWA support
- [ ] Add Framer Motion for page transitions
- [ ] Email integration with nodemailer
- [ ] Google Analytics integration
