# iTrainKids Malaysia — Full Stack Website

A production-ready, full-stack website for iTrainKids Malaysia built with **React 18** (frontend), **Node.js / Express** (backend), **MySQL 8.x** (database via `mysql2`), and a complete **Super Admin Panel** with JWT authentication, a CMS, and media library.

---

## Live URLs (Development)

| Service | URL |
|---------|-----|
| Public Website | `http://localhost:3000` |
| Admin Panel | `http://localhost:3000/admin` |
| REST API | `http://localhost:5000/api` |
| Uploaded Files | `http://localhost:5000/uploads/...` |

---

## Project Structure

```
iTrainkids-Website-main/
│
├── FrontEnd/                          # React 18 web app
│   └── src/
│       ├── App.jsx                    # Root router
│       ├── components/                # Shared UI (Navbar, Footer, Hero, etc.)
│       ├── pages/                     # Public route pages
│       │   ├── About.jsx
│       │   ├── CoursePage.jsx
│       │   ├── EventsPage.jsx
│       │   ├── ContactPage.jsx
│       │   ├── FranchisePage.jsx
│       │   ├── IslamicPage.jsx
│       │   └── Locations.jsx
│       └── admin/                     # Admin Panel (self-contained)
│           ├── context/AuthContext.jsx
│           ├── utils/adminApi.js      # Axios instance (JWT + auto-refresh)
│           ├── components/            # Sidebar, TopBar, MediaPickerModal, RichTextEditor
│           └── pages/
│               ├── LoginPage.jsx
│               ├── DashboardPage.jsx
│               ├── EventsPage.jsx
│               ├── EventFormPage.jsx
│               ├── NewsPage.jsx
│               ├── NewsEditorPage.jsx
│               └── MediaLibraryPage.jsx
│
├── BackEnd/                           # Node.js / Express API
│   ├── uploads/                       # Uploaded files (gitignored)
│   │   ├── images/
│   │   ├── videos/
│   │   ├── pdfs/
│   │   └── documents/
│   └── src/
│       ├── server.js                  # Express entry point
│       ├── config/
│       │   ├── db.js                  # MySQL connection pool (mysql2/promise)
│       │   └── initDb.js              # Table creation + seed data
│       ├── middleware/
│       │   ├── adminAuth.js           # JWT verification
│       │   └── upload.js              # Multer (50 MB limit, type-based subdirs)
│       ├── controllers/
│       │   ├── contactController.js
│       │   ├── franchiseController.js
│       │   ├── newsletterController.js
│       │   └── admin/
│       │       ├── authController.js
│       │       ├── dashboardController.js
│       │       ├── eventsController.js
│       │       ├── newsController.js
│       │       └── mediaController.js
│       └── routes/
│           ├── events.js
│           ├── contact.js
│           ├── courses.js
│           ├── newsletter.js
│           └── admin/
│               ├── auth.js
│               ├── dashboard.js
│               ├── events.js
│               ├── news.js
│               └── media.js
│
└── DB/
    └── schema.sql                     # Full MySQL schema (50+ tables, run in Workbench)
```

---

## Quick Start

### Prerequisites

- Node.js v18+
- MySQL 8.x running locally (or remote)

### 1. Set up the database

Open `DB/schema.sql` in MySQL Workbench and run the entire file. It will:
- Create the `itrainkids_db` database (if it doesn't exist)
- Create all 50+ tables safely (`CREATE TABLE IF NOT EXISTS`)
- Seed default roles, course categories, and system settings (`INSERT IGNORE`)

### 2. Backend

```bash
cd BackEnd
npm install
npm run dev        # Starts on http://localhost:5000
```

On first run, `initDb.js` runs automatically and ensures all tables and seed data exist.

### 3. Frontend

```bash
cd FrontEnd
npm install
npm start          # Starts on http://localhost:3000
```

> **Note:** Make sure MySQL is running before starting the backend. Check Windows Services (`services.msc`) and confirm **MySQL80** shows **Running**.

---

## Environment Variables

`BackEnd/.env`:

```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# MySQL
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASS=Root
DB_NAME=itrainkids_db

# JWT secrets — change in production
JWT_ACCESS_SECRET=itk-access-secret-change-in-production-2025
JWT_REFRESH_SECRET=itk-refresh-secret-change-in-production-2025

# Resend email
RESEND_API_KEY=your_resend_api_key
ADMIN_EMAIL=your@email.com
EMAIL_FROM_DEV=iTrainKids <onboarding@resend.dev>
EMAIL_FROM_PROD="iTrainKids" <noreply@itrainkids.com>
ADMIN_URL=http://localhost:3000
```

---

## Database

### Engine

- **MySQL 8.x** via `mysql2` promise-based connection pool
- `InnoDB` engine, `utf8mb4` charset throughout
- `CHAR(36)` UUID primary keys on all main tables
- Soft deletes (`deleted_at`) on users, events, blog posts, media files
- `created_at` / `updated_at` managed by `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`

### Schema — 50+ Tables across 15 Modules

| Module | Key Tables |
|--------|------------|
| M01: Identity & Auth | `users`, `roles`, `user_roles`, `refresh_tokens`, `password_resets` |
| M02: People Profiles | `student_profiles`, `parent_profiles`, `instructor_profiles` |
| M03: Locations | `locations`, `location_images` |
| M04: Courses | `course_categories`, `courses`, `course_levels`, `modules`, `lessons` |
| M05: Scheduling | `class_schedules`, `class_sessions` |
| M06: Enrollments | `enrollments`, `attendance_records` |
| M07: Assignments & Quizzes | `assignments`, `quizzes`, `quiz_questions`, `quiz_attempts` |
| M08: Progress & Certificates | `student_progress`, `certificates` |
| M09: Payments | `orders`, `invoices`, `transactions`, `discount_codes` |
| M10: Events & Workshops | `events`, `event_gallery_images`, `event_registrations` |
| M11: CMS — Blog & Media | `blog_posts`, `blog_categories`, `media_files`, `media_folders` |
| M12: CRM & Franchise | `contact_submissions`, `leads`, `franchise_enquiries`, `newsletter_subscribers` |
| M13: Community | `forum_threads`, `student_projects`, `badges`, `student_points` |
| M14: Notifications | `notifications`, `announcements` |
| M15: Analytics & Audit | `page_views`, `audit_logs`, `system_settings` |

---

## API Endpoints

### Public

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/courses` | All courses (`?category=&page=`) |
| GET | `/api/courses/:slug` | Single course |
| GET | `/api/events` | Published events (`?search=&limit=`) |
| GET | `/api/events/:id` | Single published event |
| POST | `/api/contact` | Contact form submission |
| POST | `/api/newsletter` | Newsletter subscription |
| POST | `/api/franchise` | Franchise enquiry |

### Admin — Auth (no JWT needed)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/admin/auth/login` | Login → returns access token + sets refresh cookie |
| POST | `/api/admin/auth/logout` | Clear session |
| POST | `/api/admin/auth/refresh` | Exchange refresh cookie for new access token |
| POST | `/api/admin/auth/forgot-password` | Send password reset email |
| POST | `/api/admin/auth/reset-password` | Set new password via token |
| GET | `/api/admin/auth/me` | Current admin profile |

### Admin — Events (JWT required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/events` | List all events (pagination, search, status filter) |
| GET | `/api/admin/events/:id` | Single event |
| POST | `/api/admin/events` | Create event (multipart: `banner` file) |
| PUT | `/api/admin/events/:id` | Update event |
| PATCH | `/api/admin/events/:id/status` | Change status |
| DELETE | `/api/admin/events/:id` | Soft-delete event |
| POST | `/api/admin/events/:id/gallery` | Add gallery images |
| DELETE | `/api/admin/events/:id/gallery` | Remove a gallery image |
| GET | `/api/admin/events/:id/attachments` | List attachments |
| POST | `/api/admin/events/:id/attachments` | Upload an attachment |
| DELETE | `/api/admin/events/:id/attachments/:attachId` | Delete an attachment |

### Admin — Blog / News (JWT required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/news` | List blog posts |
| GET | `/api/admin/news/categories` | List categories |
| GET | `/api/admin/news/:id` | Single post |
| POST | `/api/admin/news` | Create post (multipart: `banner` file) |
| PUT | `/api/admin/news/:id` | Update post |
| PATCH | `/api/admin/news/:id/status` | Change status |
| DELETE | `/api/admin/news/:id` | Soft-delete post |

### Admin — Media Library (JWT required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/media` | List files (`?type=&folder=&search=&page=`) |
| GET | `/api/admin/media/folders` | List folders |
| POST | `/api/admin/media` | Upload file (`file` field, 50 MB limit) |
| DELETE | `/api/admin/media/:id` | Delete file (removes physical file + DB record) |

### Admin — Dashboard (JWT required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/dashboard/stats` | Counts, charts, recent activity |

---

## Admin Panel

Access at: `http://localhost:3000/admin`

**Default credentials:**

| Field | Value |
|-------|-------|
| Email | `admin@itrainkids.com` |
| Password | `iTrainAdmin@2025!` |

### Pages

| Page | Path | Description |
|------|------|-------------|
| Login | `/admin/login` | JWT login with brute-force lockout |
| Dashboard | `/admin` | Stats, charts, recent activity |
| Events | `/admin/events` | List, filter, change status, delete |
| New Event | `/admin/events/new` | Create with banner, gallery, attachments |
| Edit Event | `/admin/events/:id/edit` | Full edit with live attachment management |
| News | `/admin/news` | Blog post list |
| News Editor | `/admin/news/:id/edit` | Rich-text editor with media picker |
| Media Library | `/admin/media` | Upload, browse, search, delete files |

### Security Features

- JWT access token (15 min, HS256) + httpOnly refresh cookie (7 days, hashed in DB)
- Brute-force protection: 5 failed attempts → 15-minute lockout
- Session timeout: 30 minutes of inactivity with in-app warning
- Password reset: secure tokenised email link via Resend (1-hour expiry)
- Rate limiting on all auth endpoints
- CORS with credentials, Helmet security headers, SameSite cookie protection

### File Uploads

- Handled by **Multer** with disk storage
- Max size: **50 MB per file**
- Files sorted by MIME type into subdirectories:
  - `uploads/images/` — `image/*`
  - `uploads/videos/` — `video/*`
  - `uploads/pdfs/` — `application/pdf`
  - `uploads/documents/` — Word, Excel, text, etc.
- Served at `http://localhost:5000/uploads/<type>/<filename>`

---

## Tech Stack

| Layer | Technology | Version |
|-------|------------|---------|
| Frontend framework | React | 18 |
| Routing | React Router | 6 |
| HTTP client | Axios (auto token refresh interceptor) | 1.7 |
| Icons | Lucide React | latest |
| Charts | Recharts | latest |
| Styling | Pure CSS with custom design-system variables | — |
| Backend framework | Express | 4.x |
| Database | MySQL 8.x via mysql2 | ^3.22 |
| Authentication | jsonwebtoken + bcryptjs | — |
| File uploads | Multer | — |
| Email | Resend | — |
| Security | Helmet, express-rate-limit, cookie-parser | — |
| Validation | express-validator | — |
| Dev tools | nodemon, dotenv | — |
| Runtime | Node.js | v18+ |

---

## Changelog

### MySQL Migration

- **Replaced SQLite (`better-sqlite3`) with MySQL 8.x (`mysql2`)** — all controllers rewritten as `async/await`
- Schema expanded from 23 tables to 50+ tables across 15 modules
- `DB/schema.sql` updated: `CREATE TABLE IF NOT EXISTS` throughout, `INSERT IGNORE` for seed data, targets `itrainkids_db`
- `initDb.js` rewritten as async — server only starts after database is ready
- **Email**: replaced Nodemailer with **Resend** API
- **Removed**: browser-based database viewer (`/db-viewer`)

### Previous

- Full React frontend — all public pages complete
- Express REST API with JWT auth, validation, rate limiting
- Events CMS: banner upload, gallery, attachments, status management
- Blog / News CMS: rich-text editor, categories, tags, featured images
- Media Library: upload, browse by type/folder, delete

---

## Roadmap

- [x] Full React frontend — all public pages
- [x] Express REST API with validation and rate limiting
- [x] Secure Admin Panel with JWT auth and dashboard
- [x] MySQL 8.x — full production schema (50+ tables)
- [x] Events CMS with banner, gallery, attachments
- [x] Blog / News CMS with rich-text editor
- [x] Media Library with file upload management
- [x] Transactional email via Resend
- [ ] Role-based access control UI (admin / instructor / staff)
- [ ] Course and enrollment management in admin
- [ ] Student / parent portal
- [ ] Two-Factor Authentication (2FA)
- [ ] Payment gateway integration (Stripe / ToyyibPay)
- [ ] Production deployment (Docker + Nginx)
