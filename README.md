# iTrainKids Malaysia — Full Stack Website

A production-ready, full-stack website for [iTrainKids Malaysia](https://itrainkids.com/malaysia/) built with **React 18** (frontend), **Node.js / Express** (backend), **SQLite** (database via `better-sqlite3`), and a complete **Super Admin Panel** with JWT authentication, a CMS, media library, and a browser-based database viewer.

---

## Live URLs (Development)

| Service | URL |
|---------|-----|
| Public Website | `http://localhost:3000` |
| Admin Panel | `http://localhost:3000/admin` |
| REST API | `http://localhost:5000/api` |
| Database Viewer | `http://localhost:5000/db-viewer` |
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
│       │   ├── EventsPage.jsx         # Dynamic CMS events + static sections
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
│               ├── EventsPage.jsx     # Event list + status management
│               ├── EventFormPage.jsx  # Create / edit events with banner & attachments
│               ├── NewsPage.jsx       # Blog post list
│               ├── NewsEditorPage.jsx # Rich-text blog editor
│               └── MediaLibraryPage.jsx
│
├── BackEnd/                           # Node.js / Express API
│   ├── database.db                    # SQLite database file (auto-created)
│   ├── public/
│   │   └── db-viewer.html             # Single-file DB Admin UI
│   ├── uploads/                       # Uploaded files (gitignored)
│   │   ├── images/
│   │   ├── videos/
│   │   ├── pdfs/
│   │   └── documents/
│   └── src/
│       ├── server.js                  # Express entry point
│       ├── config/
│       │   ├── db.js                  # SQLite connection (WAL mode, FK enforcement)
│       │   └── initDb.js              # Schema creation + seed data (23 tables)
│       ├── middleware/
│       │   ├── adminAuth.js           # JWT verification
│       │   └── upload.js              # Multer (50 MB limit, type-based subdirs)
│       ├── controllers/
│       │   ├── admin/
│       │   │   ├── authController.js
│       │   │   ├── dashboardController.js
│       │   │   ├── eventsController.js
│       │   │   ├── newsController.js
│       │   │   └── mediaController.js
│       │   └── dbViewerController.js  # DB Viewer CRUD API
│       └── routes/
│           ├── events.js              # Public events API
│           ├── contact.js
│           ├── courses.js
│           ├── newsletter.js
│           ├── dbViewer.js            # DB Viewer HTML + API routes
│           └── admin/
│               ├── auth.js
│               ├── dashboard.js
│               ├── events.js
│               ├── news.js
│               └── media.js
│
├── DB/                                # Schema reference SQL
│   └── schema.sql
└── DATABASE_ARCHITECTURE.md          # Full database design document
```

---

## Quick Start

### Prerequisites

- Node.js v18+ (tested on v24)
- npm

### 1. Backend

```bash
cd BackEnd
npm install
npm run dev        # Starts on http://localhost:5000
```

The SQLite database (`database.db`) is **created automatically** on first run with all 23 tables and seed data. No database setup is needed.

### 2. Frontend

```bash
cd FrontEnd
npm install
npm start          # Starts on http://localhost:3000
```

> **Note:** Copy `.env.example` to `.env` inside `BackEnd/` and set your SMTP credentials for password-reset emails. In development, reset links are printed to the console automatically.

---

## Database

### Engine
- **SQLite** via `better-sqlite3` (synchronous API, zero external process)
- **WAL mode** enabled for concurrent reads
- **Foreign key enforcement** enabled at connection level
- File location: `BackEnd/database.db`

### Schema — 23 Tables

| Module | Tables |
|--------|--------|
| Identity & Auth | `users`, `roles`, `user_roles`, `refresh_tokens`, `password_resets` |
| Contacts & Newsletter | `contact_submissions`, `newsletter_subscribers` |
| Locations | `locations` |
| Courses | `course_categories`, `courses` |
| Events | `events`, `event_gallery_images`, `event_attachments` |
| Blog / CMS | `blog_categories`, `blog_tags`, `blog_posts`, `blog_post_tags` |
| Media Library | `media_folders`, `media_files` |
| Franchise | `franchise_enquiries` |
| Analytics & Audit | `page_views`, `audit_logs`, `system_settings` |

Key design choices:
- UUID v4 primary keys (TEXT) on all main tables
- Soft deletes (`deleted_at`) on users, events, blog posts, media files
- `created_at` / `updated_at` auto-managed by SQLite `DEFAULT (datetime('now'))`

### Database Viewer

A full-featured admin UI is served at `http://localhost:5000/db-viewer` — no login required (dev-only tool).

**Features:**
- Sidebar with all 23 tables grouped by module with live row counts
- Data grid with sortable columns, global search, per-column filter, pagination
- Add / Edit / Delete records directly from the browser with modal forms
- View record details in a read-only panel
- Bulk select and bulk delete
- Structure tab: column types, PK/FK badges, indexes, CREATE SQL
- SQL query runner (SELECT and PRAGMA only)
- Auto-refresh (5s / 15s / 30s)
- Toast notifications for all CRUD operations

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
| GET | `/api/admin/events` | List all events (with pagination, search, status filter) |
| GET | `/api/admin/events/:id` | Single event |
| POST | `/api/admin/events` | Create event (multipart: `banner` file) |
| PUT | `/api/admin/events/:id` | Update event |
| PATCH | `/api/admin/events/:id/status` | Change status (published / draft / unpublished) |
| DELETE | `/api/admin/events/:id` | Soft-delete event |
| POST | `/api/admin/events/:id/gallery` | Add gallery images |
| DELETE | `/api/admin/events/:id/gallery` | Remove a gallery image |
| GET | `/api/admin/events/:id/attachments` | List attachments |
| POST | `/api/admin/events/:id/attachments` | Upload an attachment (any file type) |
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

### Database Viewer API (no auth — dev tool)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/db-viewer` | Viewer UI (HTML) |
| GET | `/db-viewer/api/overview` | Table count, row totals, DB size |
| GET | `/db-viewer/api/tables` | Table list with row counts |
| GET | `/db-viewer/api/tables/:name/schema` | Columns, FKs, indexes, CREATE SQL |
| GET | `/db-viewer/api/tables/:name/data` | Paginated rows (sort, search, filter) |
| POST | `/db-viewer/api/tables/:name/rows` | Insert a row |
| PUT | `/db-viewer/api/tables/:name/rows` | Update a row by PK |
| DELETE | `/db-viewer/api/tables/:name/rows` | Delete a row by PK |
| POST | `/db-viewer/api/query` | Run a SELECT / PRAGMA query |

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
- Password reset: secure tokenised email link (1-hour expiry)
- Password strength enforcement (uppercase, lowercase, number, special character)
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
- Files served at `http://localhost:5000/uploads/<type>/<filename>`

---

## Events CMS

Events are fully managed through the admin panel and displayed dynamically on the public `/events` page.

### Event Fields

| Field | DB Column | Notes |
|-------|-----------|-------|
| Title | `title` | Required |
| Slug | `slug` | Auto-generated from title |
| Description | `description` | HTML (rich text) |
| Date | `event_date` | Required |
| Start Time | `start_time` | |
| End Time | `end_time` | |
| Venue | `venue_name` | |
| Registration Link | `registration_link` | |
| Banner Image | `banner_url` | Uploaded via Media Library |
| Status | `status` | `draft` / `published` / `unpublished` |
| Featured | `is_featured` | Shown with ⭐ badge |
| Capacity | `capacity` | 0 = unlimited |
| Gallery | `event_gallery_images` | Multiple images, linked table |
| Attachments | `event_attachments` | PDFs, docs, images — separate table |

### Public Event Card Features

- 16:8 aspect-ratio banner image (clickable zoom)
- Date, time, venue, capacity metadata
- Expandable description ("Read more")
- Gallery grid (up to 6 thumbnails, each opens full image)
- Attachments section: image previews with thumbnail, PDFs with icon, all downloadable
- Register / WhatsApp enquiry button

---

## Tech Stack

| Layer | Technology | Version |
|-------|------------|---------|
| Frontend framework | React | 18 |
| Routing | React Router | 6 |
| HTTP client | Axios (with auto token refresh interceptor) | 1.7 |
| Icons | Lucide React | latest |
| Rich text | Draft.js / custom RichTextEditor | — |
| Charts | Recharts | latest |
| Styling | Pure CSS with custom design-system variables | — |
| Backend framework | Express | 4.19 |
| Database | SQLite via better-sqlite3 | 9.x |
| Authentication | jsonwebtoken + bcryptjs | — |
| File uploads | Multer | — |
| Security | Helmet, express-rate-limit, cookie-parser | — |
| Validation | express-validator | — |
| Email | Nodemailer | — |
| Dev tools | nodemon, dotenv | — |
| Runtime | Node.js | v18+ |

---

## Environment Variables

Create `BackEnd/.env`:

```env
PORT=5000
NODE_ENV=development

# Database
DB_PATH=./database.db

# JWT secrets — change in production
JWT_ACCESS_SECRET=itk-access-secret-change-in-production-2025
JWT_REFRESH_SECRET=itk-refresh-secret-change-in-production-2025

# Frontend URL (CORS)
FRONTEND_URL=http://localhost:3000

# Email — optional in dev (reset links print to console)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your@email.com
EMAIL_PASS=yourpassword
EMAIL_FROM="iTrainKids <noreply@itrainkids.com>"
ADMIN_URL=http://localhost:3000
```

---

## Changelog

### Latest Updates

**Database & Persistence**
- Replaced in-memory stores with SQLite (`better-sqlite3`) — all data now persists across restarts
- 23-table schema covering all CMS, auth, and analytics domains
- WAL mode + foreign key enforcement enabled at the connection level

**Events CMS**
- Full event CRUD via admin panel (create, edit, publish, delete)
- Banner image upload via Media Library with live preview
- Gallery support: multiple images per event
- Attachment support: upload PDFs, images, documents per event; all displayed on public page
- Fixed API field name aliases (`banner_url` → `banner`, `event_date` → `date`, etc.) so the public frontend correctly reads all event data

**Media Library**
- File upload to typed subdirectories (images / videos / pdfs / documents)
- Browse, search, filter by type and folder
- Delete files (removes physical file and DB record)
- Media Picker modal used in Event and News editors

**Blog / News CMS**
- Rich-text editor with bold, italic, headings, lists, links
- Category tagging, featured image, publish / draft / unpublished status

**DB Viewer** (`/db-viewer`)
- Professional admin UI: dark navy sidebar, data grid, tab navigation
- CRUD modals: Add Record (auto UUID + timestamps), Edit Record, Delete with confirmation, View Details
- Bulk select and bulk delete
- Sort by any column, search all columns or a specific column
- Structure tab with column types, PK/FK badges, indexes, CREATE SQL
- SQL query runner (read-only: SELECT and PRAGMA)
- Auto-refresh (5s / 15s / 30s) with live indicator

**Bug Fixes**
- DB Viewer: fixed table panel not displaying when a table was selected (CSS `display:none` override)
- Events frontend: fixed banner, date, venue, time, registration link not rendering (missing field aliases in API response)
- Gallery: increased thumbnail grid from 64×64 fixed boxes to responsive grid with 90px+ squares and clickable lightbox links
- Attachments: added full attachment rendering on public event cards (was completely missing)
- File uploads: fixed Content-Type header conflict that blocked Multer from parsing FormData requests

---

## Roadmap

- [x] Full React frontend — all public pages
- [x] Express REST API with validation and rate limiting
- [x] Secure Admin Panel with JWT auth and dashboard
- [x] SQLite database — all data persisted
- [x] Events CMS with banner, gallery, attachments
- [x] Blog / News CMS with rich-text editor
- [x] Media Library with file upload management
- [x] Browser-based Database Viewer with full CRUD
- [ ] Role-based access control UI (admin / instructor / staff roles)
- [ ] Course and enrollment management in admin
- [ ] Student / parent portal
- [ ] Two-Factor Authentication (2FA)
- [ ] Stripe / payment gateway integration
- [ ] Google Analytics integration
- [ ] Email notifications (enrollment confirmations, event reminders)
- [ ] PWA / offline support
- [ ] Production deployment (Docker + Nginx config)
