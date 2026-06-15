# iTrainKids Malaysia — Full Stack Website

A modern, full-stack website for [iTrainKids Malaysia](https://itrainkids.com/malaysia/) built with **React.js** (frontend), **Node.js / Express** (backend), and a secure **Admin Panel** with JWT authentication and a real-time dashboard.

---

## Project Structure

```
iTrainkids-Website-main/
│
├── FrontEnd/                        # React.js web app
│   ├── public/                      # Static assets (images, icons, HTML)
│   └── src/
│       ├── App.jsx                  # Root router
│       ├── index.js / index.css     # Entry point & global styles
│       ├── components/              # Shared UI components
│       │   ├── Navbar
│       │   ├── Hero
│       │   ├── Courses
│       │   ├── CourseModal
│       │   ├── Methodology
│       │   ├── Locations
│       │   ├── ContactForm
│       │   └── Footer
│       ├── pages/                   # Route-level pages
│       │   ├── About
│       │   ├── CoursePage
│       │   ├── LocationPage / Locations
│       │   ├── IslamicPage
│       │   ├── FranchisePage
│       │   ├── ContactPage
│       │   └── EventsPage
│       ├── data/                    # Static course & location data
│       ├── services/                # Axios API layer
│       └── admin/                   # Admin Panel (self-contained)
│           ├── context/             # Auth state (AuthContext)
│           ├── utils/               # Axios instance with token refresh
│           ├── components/          # Sidebar, TopBar, ProtectedRoute
│           ├── pages/               # Login, ForgotPassword, ResetPassword, Dashboard
│           ├── AdminApp.jsx         # Admin router
│           └── admin.css            # Admin panel styles
│
├── BackEnd/                         # Node.js / Express API server
│   ├── src/
│   │   ├── server.js                # Express app entry point
│   │   ├── admin/
│   │   │   └── store.js             # In-memory admin store (replace with DB)
│   │   ├── controllers/
│   │   │   ├── contactController.js
│   │   │   ├── coursesController.js
│   │   │   ├── newsletterController.js
│   │   │   └── admin/
│   │   │       ├── authController.js
│   │   │       └── dashboardController.js
│   │   ├── routes/
│   │   │   ├── contact.js
│   │   │   ├── courses.js
│   │   │   ├── newsletter.js
│   │   │   └── admin/
│   │   │       ├── auth.js
│   │   │       └── dashboard.js
│   │   ├── middleware/
│   │   │   └── adminAuth.js         # JWT verification middleware
│   │   └── utils/
│   │       ├── jwt.js               # Token helpers
│   │       └── emailService.js      # Nodemailer (reset emails)
│   └── package.json
│
└── DB/                              # Database files (coming soon)
```

---

## Quick Start

### 1. Backend

```bash
cd BackEnd
npm install
npm run dev          # Runs on http://localhost:5000
```

> For email (password reset), copy `.env.example` to `.env` and fill in your SMTP details.
> In development, reset links are printed to the console automatically.

### 2. Frontend

```bash
cd FrontEnd
npm install
npm start            # Runs on http://localhost:3000
```

---

## API Endpoints

### Public

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/courses` | All courses (`?category=Coding&page=1`) |
| GET | `/api/courses/:slug` | Single course by slug |
| POST | `/api/contact` | Contact form submission |
| POST | `/api/newsletter` | Newsletter subscription |

### Admin (requires JWT)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/admin/auth/login` | Admin login |
| POST | `/api/admin/auth/logout` | Logout & clear session |
| POST | `/api/admin/auth/refresh` | Refresh access token |
| POST | `/api/admin/auth/forgot-password` | Send reset link |
| POST | `/api/admin/auth/reset-password` | Reset with token |
| GET | `/api/admin/auth/me` | Current admin info |
| GET | `/api/admin/dashboard/stats` | Full dashboard data |

---

## Admin Panel

Access at: `http://localhost:3000/admin`

| Field | Value |
|-------|-------|
| Email | `admin@itrainkids.com` |
| Password | `iTrainAdmin@2025!` |

### Security Features
- JWT access token (15 min) + httpOnly refresh cookie (7 days)
- Brute-force protection — locks after 5 failed attempts for 15 minutes
- Session timeout after 30 minutes of inactivity with warning
- Password reset via secure tokenised email link (1 hour expiry)
- Password strength enforcement (uppercase, lowercase, number, special char)
- Rate limiting on all auth endpoints
- CORS with credentials, Helmet security headers, SameSite cookie protection

### Dashboard Includes
- Enrollment stats, visitor counts, contact & franchise requests
- Visitor trend chart (7d / 14d / 30d toggle)
- Monthly overview (visitors + enrollments, 12 months)
- Popular courses chart
- Most visited pages
- Recent activities feed
- Upcoming classes & events

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, React Router 6 |
| Charts | Recharts |
| HTTP Client | Axios (with auto token refresh) |
| Styling | Pure CSS with design system variables |
| Backend | Node.js, Express 4 |
| Auth | JWT (jsonwebtoken), bcryptjs |
| Security | Helmet, express-rate-limit, cookie-parser |
| Validation | express-validator |
| Email | Nodemailer |
| Dev Tools | nodemon, dotenv |

---

## Environment Variables

Create a `.env` file inside `BackEnd/`:

```env
PORT=5000
NODE_ENV=development

# JWT secrets (change these in production)
JWT_ACCESS_SECRET=your-access-secret
JWT_REFRESH_SECRET=your-refresh-secret

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000

# Email (optional in dev — links print to console)
EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your@email.com
EMAIL_PASS=yourpassword
EMAIL_FROM="iTrainKids Admin <noreply@itrainkids.com>"
ADMIN_URL=http://localhost:3000
```

---

## Roadmap

- [x] Full React frontend with 10 courses, 5 locations, all pages
- [x] Express REST API with validation & rate limiting
- [x] Secure Admin Panel with JWT auth & dashboard
- [ ] Connect DB (MongoDB / PostgreSQL) to replace in-memory stores
- [ ] Two-Factor Authentication (2FA) for admin
- [ ] Login history & device management
- [ ] Course & enrollment management in admin
- [ ] Stripe payment integration
- [ ] Email notifications via Nodemailer
- [ ] Google Analytics integration
- [ ] PWA support
