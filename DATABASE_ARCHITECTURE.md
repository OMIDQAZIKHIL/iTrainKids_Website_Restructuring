# iTrainKids — Enterprise Database Architecture

**Version**: 1.0  
**Date**: 2026-06-17  
**Scope**: Current website + Admin Panel + Student/Parent/Instructor Dashboards + All Planned Modules

---

## Table of Contents

1. [Technology Stack Recommendation](#1-technology-stack)
2. [Architecture Overview](#2-architecture-overview)
3. [Normalization Strategy](#3-normalization-strategy)
4. [Module Index](#4-module-index)
5. [Schema — Module 1: Identity & Access Control](#5-identity--access-control)
6. [Schema — Module 2: People Profiles](#6-people-profiles)
7. [Schema — Module 3: Locations & Branches](#7-locations--branches)
8. [Schema — Module 4: Courses & Curriculum](#8-courses--curriculum)
9. [Schema — Module 5: Scheduling & Classes](#9-scheduling--classes)
10. [Schema — Module 6: Enrollments & Attendance](#10-enrollments--attendance)
11. [Schema — Module 7: Assignments, Quizzes & Grading](#11-assignments-quizzes--grading)
12. [Schema — Module 8: Progress & Certificates](#12-progress--certificates)
13. [Schema — Module 9: Payments & Invoices](#13-payments--invoices)
14. [Schema — Module 10: Events & Workshops](#14-events--workshops)
15. [Schema — Module 11: CMS — Blog & Media](#15-cms--blog--media)
16. [Schema — Module 12: CRM — Leads & Franchise](#16-crm--leads--franchise)
17. [Schema — Module 13: Community & Gamification](#17-community--gamification)
18. [Schema — Module 14: Notifications & Announcements](#18-notifications--announcements)
19. [Schema — Module 15: Analytics & Audit](#19-analytics--audit)
20. [Entity Relationship Summary (ERD)](#20-entity-relationship-summary)
21. [Indexing Strategy](#21-indexing-strategy)
22. [Security Considerations](#22-security-considerations)
23. [Scalability & Multi-Tenancy](#23-scalability--multi-tenancy)
24. [Migration Roadmap](#24-migration-roadmap)

---

## 1. Technology Stack

### Primary Recommendation: PostgreSQL 16+

| Layer | Technology | Reason |
|-------|-----------|--------|
| **Primary DB** | PostgreSQL 16 | JSONB for flexible fields, UUID native, full-text search, row-level security, strong ACID |
| **Caching** | Redis 7 | Session tokens, rate limiting, real-time counts, queue jobs |
| **Search** | Meilisearch (or Typesense) | Course/blog search with typo tolerance |
| **File Storage** | AWS S3 / Cloudflare R2 | Media library, certificates, uploads |
| **ORM** | Prisma (Node.js) or TypeORM | Type-safe queries, migrations, relations |
| **Queue** | BullMQ (Redis-backed) | Email/SMS sending, certificate generation, reports |
| **Analytics** | TimescaleDB extension (on same PG) | Time-series data for dashboards |

### Alternative: MySQL 8.x
Acceptable if team is more familiar. All schemas below use standard SQL with PostgreSQL-specific features noted.

---

## 2. Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                  APPLICATION LAYER                   │
│   Public Site │ Admin Panel │ Student/Parent Portal  │
└──────────────────────┬──────────────────────────────┘
                       │ REST / GraphQL API
┌──────────────────────▼──────────────────────────────┐
│                   API GATEWAY                        │
│        (Auth Middleware + Rate Limiting)              │
└──────────────────────┬──────────────────────────────┘
           ┌───────────┼───────────────┐
           ▼           ▼               ▼
    ┌─────────┐  ┌──────────┐  ┌────────────┐
    │PostgreSQL│  │  Redis   │  │  BullMQ    │
    │(Primary) │  │(Cache)   │  │  (Queue)   │
    └─────────┘  └──────────┘  └────────────┘
           │
    ┌──────▼──────┐
    │  Read       │  (Future: replicas for reporting)
    │  Replica    │
    └─────────────┘
```

### Database Domains (15 Modules)

```
M01  Identity & RBAC          →  users, roles, permissions, sessions
M02  People Profiles          →  students, parents, instructors, staff
M03  Locations                →  branches, franchise locations
M04  Courses & Curriculum     →  courses, levels, modules, lessons
M05  Scheduling               →  class schedules, sessions, intakes
M06  Enrollments & Attendance →  enrollments, waitlists, attendance
M07  Assignments & Grading    →  assignments, submissions, grades, quizzes
M08  Progress & Certificates  →  progress tracking, certificates
M09  Payments                 →  orders, invoices, transactions, discounts
M10  Events & Workshops       →  events, registrations, gallery
M11  CMS                      →  blog, media library, pages
M12  CRM                      →  leads, contacts, franchise enquiries
M13  Community & Gamification →  forum, projects, points, badges
M14  Notifications            →  templates, delivery, preferences
M15  Analytics & Audit        →  page views, metrics, audit logs
```

---

## 3. Normalization Strategy

| Form | Applied To |
|------|-----------|
| **1NF** | All tables — atomic values, no repeating groups |
| **2NF** | All tables — no partial dependencies on composite keys |
| **3NF** | Most tables — no transitive dependencies |
| **Controlled Denormalization** | `enrollments.payment_status` (duplicated from orders for query speed); `course_reviews` aggregates cached on `courses.rating`; `leaderboard_entries` precomputed |
| **JSONB columns** | Used for: `operating_hours`, `gateway_response`, `rubric_scores`, `notification_data`, `lead_tags` — fields that are schema-flexible by nature |

**Soft Deletes**: Applied on `users`, `courses`, `enrollments`, `blog_posts`, `events`, `media_files`, `forum_threads`, `forum_posts` via `deleted_at TIMESTAMPTZ`.

**Audit Trail**: Separate `audit_logs` table captures every write operation across the system.

---

## 4. Module Index

Quick reference for all 80+ tables:

```
M01: users · roles · permissions · role_permissions · user_roles
     refresh_tokens · password_resets

M02: student_profiles · parent_profiles · parent_student_links
     instructor_profiles · instructor_specializations

M03: locations · location_images · location_operating_hours

M04: course_categories · courses · course_languages · course_tags
     course_levels · modules · lessons · learning_outcomes
     course_prerequisites · course_instructors

M05: class_schedules · class_sessions · intake_slots

M06: enrollments · waitlist_entries · attendance_records
     attendance_excuses

M07: assignments · assignment_submissions · assignment_grades
     quizzes · quiz_questions · quiz_options · quiz_attempts
     quiz_answers

M08: student_progress · student_progress_summary · certificate_templates
     certificates

M09: payment_plans · orders · invoices · transactions
     discount_codes · discount_code_usages

M10: event_categories · events · event_gallery_images
     event_registrations

M11: blog_categories · blog_tags · blog_posts · blog_post_tags
     blog_comments · media_folders · media_files

M12: contact_submissions · leads · lead_activities
     franchise_enquiries · franchises · newsletter_subscribers
     email_campaigns · email_campaign_recipients

M13: forum_categories · forum_threads · forum_posts · forum_post_likes
     forum_subscriptions · student_projects · project_images
     project_likes · project_comments · point_types · student_points
     badges · student_badges · achievements · student_achievements
     leaderboards · leaderboard_entries

M14: notification_templates · notifications · notification_preferences
     announcements

M15: page_views · analytics_daily_summary · course_analytics
     audit_logs · system_settings
```

---

## 5. Identity & Access Control

```sql
-- ─────────────────────────────────────────────
-- M01: IDENTITY & RBAC
-- ─────────────────────────────────────────────

CREATE TABLE roles (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(50) UNIQUE NOT NULL,  -- 'super_admin','admin','instructor','staff','parent','student'
    display_name VARCHAR(100) NOT NULL,
    description TEXT,
    is_system   BOOLEAN DEFAULT FALSE,        -- system roles cannot be deleted
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE permissions (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) UNIQUE NOT NULL, -- e.g. 'courses.create', 'students.view'
    module      VARCHAR(50) NOT NULL,         -- e.g. 'courses', 'payments'
    description TEXT,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE role_permissions (
    role_id       INT REFERENCES roles(id) ON DELETE CASCADE,
    permission_id INT REFERENCES permissions(id) ON DELETE CASCADE,
    granted_at    TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE users (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email               VARCHAR(255) UNIQUE NOT NULL,
    password_hash       VARCHAR(255),         -- NULL for OAuth-only users
    first_name          VARCHAR(100) NOT NULL,
    last_name           VARCHAR(100) NOT NULL,
    phone               VARCHAR(30),
    avatar_url          TEXT,
    status              VARCHAR(20) DEFAULT 'active'
                        CHECK (status IN ('active','inactive','suspended','pending_verification')),
    email_verified_at   TIMESTAMPTZ,
    phone_verified_at   TIMESTAMPTZ,
    last_login_at       TIMESTAMPTZ,
    login_attempts      SMALLINT DEFAULT 0,
    locked_until        TIMESTAMPTZ,
    deleted_at          TIMESTAMPTZ,          -- soft delete
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE user_roles (
    user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
    role_id    INT  REFERENCES roles(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES users(id),
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE refresh_tokens (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL,        -- bcrypt hash of the token
    expires_at  TIMESTAMPTZ NOT NULL,
    revoked_at  TIMESTAMPTZ,
    device_info JSONB,                        -- { "browser": "Chrome", "os": "Windows", "ip": "..." }
    ip_address  INET,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE password_resets (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL,
    expires_at  TIMESTAMPTZ NOT NULL,
    used_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

**Default Roles to Seed:**
| name | Purpose |
|------|---------|
| `super_admin` | Full system access, cannot be restricted |
| `admin` | Day-to-day management, no billing config |
| `instructor` | Manage own classes, grade assignments |
| `staff` | Front-desk: enrollments, attendance, leads |
| `parent` | View child's progress, pay invoices |
| `student` | Access courses, submit work, forum |

---

## 6. People Profiles

```sql
-- ─────────────────────────────────────────────
-- M02: PEOPLE PROFILES
-- ─────────────────────────────────────────────

CREATE TABLE student_profiles (
    user_id                 UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    date_of_birth           DATE,
    gender                  VARCHAR(30) CHECK (gender IN ('male','female','other','prefer_not_to_say')),
    school_name             VARCHAR(255),
    grade_level             VARCHAR(50),       -- e.g. 'Year 4', 'Form 3', 'Primary 2'
    emergency_contact_name  VARCHAR(255),
    emergency_contact_phone VARCHAR(30),
    medical_notes           TEXT,
    special_needs           TEXT,
    photo_consent           BOOLEAN DEFAULT FALSE,
    learning_preferences    JSONB,             -- { "style": "visual", "notes": "..." }
    created_at              TIMESTAMPTZ DEFAULT NOW(),
    updated_at              TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE parent_profiles (
    user_id                  UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    occupation               VARCHAR(255),
    preferred_contact_method VARCHAR(20) DEFAULT 'email'
                             CHECK (preferred_contact_method IN ('email','phone','whatsapp')),
    created_at               TIMESTAMPTZ DEFAULT NOW(),
    updated_at               TIMESTAMPTZ DEFAULT NOW()
);

-- Links parents to children (many-to-many: a student can have 2 parents)
CREATE TABLE parent_student_links (
    parent_id    UUID REFERENCES users(id) ON DELETE CASCADE,
    student_id   UUID REFERENCES users(id) ON DELETE CASCADE,
    relationship VARCHAR(30) DEFAULT 'parent'
                 CHECK (relationship IN ('parent','guardian','sibling','other')),
    is_primary   BOOLEAN DEFAULT TRUE,
    created_at   TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (parent_id, student_id)
);

CREATE TABLE instructor_profiles (
    user_id             UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    bio                 TEXT,
    qualifications      JSONB,                 -- [{ "title": "BSc CS", "institution": "UM", "year": 2018 }]
    years_experience    SMALLINT,
    linkedin_url        TEXT,
    portfolio_url       TEXT,
    availability_notes  TEXT,
    hire_date           DATE,
    employment_type     VARCHAR(20) DEFAULT 'part_time'
                        CHECK (employment_type IN ('full_time','part_time','contractor','volunteer')),
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE instructor_specializations (
    id              SERIAL PRIMARY KEY,
    instructor_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    specialization  VARCHAR(100) NOT NULL,     -- 'Scratch', 'Python', 'Robotics', 'Web Dev'
    proficiency     VARCHAR(20) DEFAULT 'intermediate'
                    CHECK (proficiency IN ('beginner','intermediate','expert'))
);
```

---

## 7. Locations & Branches

```sql
-- ─────────────────────────────────────────────
-- M03: LOCATIONS & BRANCHES
-- ─────────────────────────────────────────────

CREATE TABLE locations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug            VARCHAR(100) UNIQUE NOT NULL,
    name            VARCHAR(255) NOT NULL,
    type            VARCHAR(20) DEFAULT 'branch'
                    CHECK (type IN ('headquarters','branch','franchise','virtual','partner')),
    country         VARCHAR(100),
    state_province  VARCHAR(100),
    city            VARCHAR(100),
    address_line1   VARCHAR(255),
    address_line2   VARCHAR(255),
    postal_code     VARCHAR(20),
    phone           VARCHAR(30),
    email           VARCHAR(255),
    whatsapp_number VARCHAR(30),
    operating_hours JSONB,  -- { "monday": { "open": "09:00", "close": "18:00", "closed": false }, ... }
    timezone        VARCHAR(60) DEFAULT 'Asia/Kuala_Lumpur',
    maps_url        TEXT,
    maps_embed_url  TEXT,
    capacity        SMALLINT,
    is_active       BOOLEAN DEFAULT TRUE,
    opened_at       DATE,
    sort_order      SMALLINT DEFAULT 0,
    deleted_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE location_images (
    id          SERIAL PRIMARY KEY,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    image_url   TEXT NOT NULL,
    alt_text    VARCHAR(255),
    is_hero     BOOLEAN DEFAULT FALSE,
    sort_order  SMALLINT DEFAULT 0,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

**Seed Data (Current Branches):**
`worldwide`, `malaysia`, `kl-trillion`, `bukit-jalil`, `kepong`, `cheras`, `mount-austin-jb`, `vietnam`, `bhutan`, `cambodia`, `mongolia`

---

## 8. Courses & Curriculum

```sql
-- ─────────────────────────────────────────────
-- M04: COURSES & CURRICULUM
-- ─────────────────────────────────────────────

CREATE TABLE course_categories (
    id                SERIAL PRIMARY KEY,
    slug              VARCHAR(100) UNIQUE NOT NULL,
    name              VARCHAR(100) NOT NULL,
    description       TEXT,
    icon              VARCHAR(20),
    sort_order        SMALLINT DEFAULT 0,
    is_active         BOOLEAN DEFAULT TRUE,
    parent_category_id INT REFERENCES course_categories(id)  -- subcategory support
);

CREATE TABLE courses (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug              VARCHAR(150) UNIQUE NOT NULL,
    title             VARCHAR(255) NOT NULL,
    subtitle          TEXT,
    description       TEXT,
    category_id       INT REFERENCES course_categories(id),
    age_min           SMALLINT,
    age_max           SMALLINT,
    skill_level       VARCHAR(20) DEFAULT 'all_levels'
                      CHECK (skill_level IN ('beginner','intermediate','advanced','all_levels')),
    total_modules     SMALLINT,
    total_hours       SMALLINT,
    total_weeks       SMALLINT,
    rating            NUMERIC(3,2) DEFAULT 0,       -- cached, updated by trigger
    review_count      INT DEFAULT 0,                 -- cached
    enrolled_count    INT DEFAULT 0,                 -- cached
    color_hex         VARCHAR(7),
    icon              VARCHAR(20),
    is_contact_only   BOOLEAN DEFAULT FALSE,
    primary_language  VARCHAR(50) DEFAULT 'English',
    is_featured       BOOLEAN DEFAULT FALSE,
    is_active         BOOLEAN DEFAULT TRUE,
    is_islamic        BOOLEAN DEFAULT FALSE,         -- flags Islamic curriculum variant
    thumbnail_url     TEXT,
    preview_video_url TEXT,
    meta_title        VARCHAR(255),
    meta_description  TEXT,
    sort_order        SMALLINT DEFAULT 0,
    deleted_at        TIMESTAMPTZ,
    created_by        UUID REFERENCES users(id),
    updated_by        UUID REFERENCES users(id),
    created_at        TIMESTAMPTZ DEFAULT NOW(),
    updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE course_languages (
    id            SERIAL PRIMARY KEY,
    course_id     UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    language_code VARCHAR(10) NOT NULL,             -- 'en', 'ms', 'zh', 'ar'
    language_name VARCHAR(100) NOT NULL,
    is_primary    BOOLEAN DEFAULT FALSE
);

CREATE TABLE course_tags (
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    tag       VARCHAR(100) NOT NULL,
    PRIMARY KEY (course_id, tag)
);

CREATE TABLE course_levels (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id    UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    name         VARCHAR(50) NOT NULL,              -- 'Beginner', 'Intermediate', 'Advanced'
    tagline      TEXT,
    level_order  SMALLINT NOT NULL DEFAULT 1,       -- 1, 2, 3
    duration_weeks SMALLINT,
    total_sessions SMALLINT,
    price        NUMERIC(10,2),                     -- level-specific price if applicable
    created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE course_level_points (
    id         SERIAL PRIMARY KEY,
    level_id   UUID NOT NULL REFERENCES course_levels(id) ON DELETE CASCADE,
    point_text TEXT NOT NULL,
    sort_order SMALLINT DEFAULT 0
);

CREATE TABLE modules (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_level_id UUID NOT NULL REFERENCES course_levels(id) ON DELETE CASCADE,
    title           VARCHAR(255) NOT NULL,
    description     TEXT,
    module_order    SMALLINT NOT NULL DEFAULT 1,
    duration_hours  NUMERIC(4,1),
    is_free_preview BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE lessons (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id        UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    title            VARCHAR(255) NOT NULL,
    content_type     VARCHAR(20) NOT NULL
                     CHECK (content_type IN ('video','text','quiz','assignment','project','live_session','resource')),
    content_url      TEXT,
    content_body     TEXT,                          -- rich text HTML
    duration_minutes SMALLINT,
    lesson_order     SMALLINT NOT NULL DEFAULT 1,
    is_published     BOOLEAN DEFAULT FALSE,
    attachments      JSONB,                         -- [{ "name": "worksheet.pdf", "url": "..." }]
    created_at       TIMESTAMPTZ DEFAULT NOW(),
    updated_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE learning_outcomes (
    id           SERIAL PRIMARY KEY,
    course_id    UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    outcome_text TEXT NOT NULL,
    sort_order   SMALLINT DEFAULT 0
);

CREATE TABLE course_prerequisites (
    course_id             UUID REFERENCES courses(id) ON DELETE CASCADE,
    prerequisite_course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    is_mandatory          BOOLEAN DEFAULT TRUE,
    PRIMARY KEY (course_id, prerequisite_course_id)
);

CREATE TABLE course_instructors (
    course_id     UUID REFERENCES courses(id) ON DELETE CASCADE,
    instructor_id UUID REFERENCES users(id) ON DELETE CASCADE,
    is_primary    BOOLEAN DEFAULT FALSE,
    assigned_at   TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (course_id, instructor_id)
);

CREATE TABLE testimonials (
    id              SERIAL PRIMARY KEY,
    course_id       UUID REFERENCES courses(id) ON DELETE SET NULL,
    location_id     UUID REFERENCES locations(id) ON DELETE SET NULL,
    student_id      UUID REFERENCES users(id) ON DELETE SET NULL,
    rating          NUMERIC(2,1) CHECK (rating BETWEEN 1 AND 5),
    quote           TEXT NOT NULL,
    reviewer_name   VARCHAR(255) NOT NULL,
    reviewer_role   VARCHAR(50) DEFAULT 'student'
                    CHECK (reviewer_role IN ('student','parent','franchisee','corporate_client','general')),
    photo_url       TEXT,
    is_featured     BOOLEAN DEFAULT FALSE,
    is_published    BOOLEAN DEFAULT FALSE,
    source          VARCHAR(30) DEFAULT 'internal'
                    CHECK (source IN ('google','facebook','internal','email','event')),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    published_at    TIMESTAMPTZ
);
```

---

## 9. Scheduling & Classes

```sql
-- ─────────────────────────────────────────────
-- M05: SCHEDULING & CLASSES
-- ─────────────────────────────────────────────

CREATE TABLE class_schedules (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_level_id     UUID NOT NULL REFERENCES course_levels(id),
    location_id         UUID NOT NULL REFERENCES locations(id),
    instructor_id       UUID REFERENCES users(id),
    class_code          VARCHAR(50) UNIQUE,         -- human-readable: 'SCR-BJ-SAT-01'
    day_of_week         SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sun, 6=Sat
    start_time          TIME NOT NULL,
    end_time            TIME NOT NULL,
    start_date          DATE NOT NULL,
    end_date            DATE,
    max_capacity        SMALLINT DEFAULT 15,
    current_enrollment  SMALLINT DEFAULT 0,         -- cached, updated by trigger
    room_name           VARCHAR(100),
    status              VARCHAR(20) DEFAULT 'active'
                        CHECK (status IN ('active','paused','completed','cancelled')),
    is_online           BOOLEAN DEFAULT FALSE,
    online_meeting_url  TEXT,
    notes               TEXT,
    created_by          UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE class_sessions (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_schedule_id UUID NOT NULL REFERENCES class_schedules(id) ON DELETE CASCADE,
    session_date      DATE NOT NULL,
    start_time        TIME,
    end_time          TIME,
    week_number       SMALLINT,                     -- week 1 of 12, etc.
    topic_covered     TEXT,
    instructor_id     UUID REFERENCES users(id),    -- allows substitute teacher
    status            VARCHAR(20) DEFAULT 'scheduled'
                      CHECK (status IN ('scheduled','completed','cancelled','rescheduled')),
    notes             TEXT,
    recording_url     TEXT,
    created_at        TIMESTAMPTZ DEFAULT NOW(),
    updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- Public-facing intake schedule shown on course pages
CREATE TABLE intake_slots (
    id              SERIAL PRIMARY KEY,
    course_id       UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    location_id     UUID REFERENCES locations(id),
    day_of_week     SMALLINT CHECK (day_of_week BETWEEN 0 AND 6),
    time_slots      JSONB NOT NULL,                 -- ["9:00 AM - 11:00 AM", "2:00 PM - 4:00 PM"]
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 10. Enrollments & Attendance

```sql
-- ─────────────────────────────────────────────
-- M06: ENROLLMENTS & ATTENDANCE
-- ─────────────────────────────────────────────

CREATE TABLE enrollments (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id        UUID NOT NULL REFERENCES users(id),
    class_schedule_id UUID NOT NULL REFERENCES class_schedules(id),
    enrolled_by       UUID REFERENCES users(id),    -- admin/parent who enrolled
    enrollment_date   DATE DEFAULT CURRENT_DATE,
    status            VARCHAR(20) DEFAULT 'pending'
                      CHECK (status IN ('pending','active','completed','dropped','transferred','refunded')),
    payment_status    VARCHAR(20) DEFAULT 'unpaid'
                      CHECK (payment_status IN ('unpaid','partial','paid','refunded')),
    source            VARCHAR(20) DEFAULT 'website'
                      CHECK (source IN ('website','admin','referral','walk_in','event')),
    is_trial          BOOLEAN DEFAULT FALSE,
    start_date        DATE,
    end_date          DATE,
    dropped_at        TIMESTAMPTZ,
    drop_reason       TEXT,
    notes             TEXT,
    deleted_at        TIMESTAMPTZ,
    created_at        TIMESTAMPTZ DEFAULT NOW(),
    updated_at        TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (student_id, class_schedule_id)          -- prevent duplicate enrollments
);

CREATE TABLE waitlist_entries (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_schedule_id UUID NOT NULL REFERENCES class_schedules(id) ON DELETE CASCADE,
    student_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    position          SMALLINT NOT NULL,
    joined_at         TIMESTAMPTZ DEFAULT NOW(),
    notified_at       TIMESTAMPTZ,
    status            VARCHAR(20) DEFAULT 'waiting'
                      CHECK (status IN ('waiting','offered','accepted','declined','expired')),
    UNIQUE (class_schedule_id, student_id)
);

CREATE TABLE attendance_records (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_session_id UUID NOT NULL REFERENCES class_sessions(id) ON DELETE CASCADE,
    student_id       UUID NOT NULL REFERENCES users(id),
    enrollment_id    UUID NOT NULL REFERENCES enrollments(id),
    status           VARCHAR(20) DEFAULT 'absent'
                     CHECK (status IN ('present','absent','late','excused')),
    check_in_time    TIMESTAMPTZ,
    check_out_time   TIMESTAMPTZ,
    notes            TEXT,
    marked_by        UUID REFERENCES users(id),
    marked_at        TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (class_session_id, student_id)
);

CREATE TABLE attendance_excuses (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attendance_id UUID NOT NULL REFERENCES attendance_records(id) ON DELETE CASCADE,
    reason        TEXT NOT NULL,
    submitted_by  UUID REFERENCES users(id),
    document_url  TEXT,
    submitted_at  TIMESTAMPTZ DEFAULT NOW(),
    approved_by   UUID REFERENCES users(id),
    approved_at   TIMESTAMPTZ,
    status        VARCHAR(20) DEFAULT 'pending'
                  CHECK (status IN ('pending','approved','rejected'))
);
```

---

## 11. Assignments, Quizzes & Grading

```sql
-- ─────────────────────────────────────────────
-- M07: ASSIGNMENTS, QUIZZES & GRADING
-- ─────────────────────────────────────────────

CREATE TABLE assignments (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_schedule_id UUID REFERENCES class_schedules(id),
    lesson_id         UUID REFERENCES lessons(id),
    title             VARCHAR(255) NOT NULL,
    description       TEXT,
    instructions      TEXT,                         -- rich text
    due_date          TIMESTAMPTZ,
    max_score         NUMERIC(6,2) DEFAULT 100,
    assignment_type   VARCHAR(20) DEFAULT 'homework'
                      CHECK (assignment_type IN ('homework','project','quiz','assessment','portfolio','challenge')),
    submission_type   VARCHAR(20) DEFAULT 'file_upload'
                      CHECK (submission_type IN ('text','file_upload','url','code','multiple')),
    is_graded         BOOLEAN DEFAULT TRUE,
    is_published      BOOLEAN DEFAULT FALSE,
    attachments       JSONB,
    rubric            JSONB,                        -- { criteria: [{ name, max_points, descriptions }] }
    created_by        UUID REFERENCES users(id),
    created_at        TIMESTAMPTZ DEFAULT NOW(),
    updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE assignment_submissions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id   UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    student_id      UUID NOT NULL REFERENCES users(id),
    enrollment_id   UUID REFERENCES enrollments(id),
    content_text    TEXT,
    submission_url  TEXT,
    file_url        TEXT,
    code_content    TEXT,
    additional_files JSONB,
    status          VARCHAR(20) DEFAULT 'draft'
                    CHECK (status IN ('draft','submitted','graded','resubmitted','late')),
    attempt_number  SMALLINT DEFAULT 1,
    submitted_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE assignment_grades (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id   UUID NOT NULL UNIQUE REFERENCES assignment_submissions(id) ON DELETE CASCADE,
    graded_by       UUID NOT NULL REFERENCES users(id),
    score           NUMERIC(6,2),
    max_score       NUMERIC(6,2),
    percentage      NUMERIC(5,2),
    letter_grade    VARCHAR(5),                     -- A+, A, B, C, D, F
    feedback        TEXT,
    rubric_scores   JSONB,                          -- { "criteria_name": { "score": 8, "max": 10 } }
    graded_at       TIMESTAMPTZ DEFAULT NOW(),
    published_at    TIMESTAMPTZ
);

-- ── QUIZZES ──────────────────────────────────

CREATE TABLE quizzes (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id             UUID REFERENCES lessons(id),
    class_schedule_id     UUID REFERENCES class_schedules(id),
    title                 VARCHAR(255) NOT NULL,
    description           TEXT,
    time_limit_minutes    SMALLINT,
    passing_score         NUMERIC(5,2) DEFAULT 60,
    max_attempts          SMALLINT DEFAULT 1,
    is_randomized         BOOLEAN DEFAULT FALSE,
    show_answers_after    VARCHAR(20) DEFAULT 'after_deadline'
                          CHECK (show_answers_after IN ('immediately','after_deadline','never')),
    is_published          BOOLEAN DEFAULT FALSE,
    created_by            UUID REFERENCES users(id),
    created_at            TIMESTAMPTZ DEFAULT NOW(),
    updated_at            TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE quiz_questions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id         UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    question_text   TEXT NOT NULL,
    question_type   VARCHAR(20) NOT NULL
                    CHECK (question_type IN ('multiple_choice','true_false','short_answer','fill_blank','matching')),
    points          NUMERIC(5,2) DEFAULT 1,
    explanation     TEXT,                           -- shown after answer revealed
    image_url       TEXT,
    order_index     SMALLINT DEFAULT 0
);

CREATE TABLE quiz_options (
    id           SERIAL PRIMARY KEY,
    question_id  UUID NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
    option_text  TEXT NOT NULL,
    is_correct   BOOLEAN DEFAULT FALSE,
    order_index  SMALLINT DEFAULT 0
);

CREATE TABLE quiz_attempts (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id        UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    student_id     UUID NOT NULL REFERENCES users(id),
    enrollment_id  UUID REFERENCES enrollments(id),
    started_at     TIMESTAMPTZ DEFAULT NOW(),
    completed_at   TIMESTAMPTZ,
    score          NUMERIC(6,2),
    percentage     NUMERIC(5,2),
    is_passed      BOOLEAN,
    attempt_number SMALLINT DEFAULT 1
);

CREATE TABLE quiz_answers (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id         UUID NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
    question_id        UUID NOT NULL REFERENCES quiz_questions(id),
    selected_option_id INT REFERENCES quiz_options(id),
    text_answer        TEXT,
    is_correct         BOOLEAN,
    points_earned      NUMERIC(5,2) DEFAULT 0
);
```

---

## 12. Progress & Certificates

```sql
-- ─────────────────────────────────────────────
-- M08: PROGRESS & CERTIFICATES
-- ─────────────────────────────────────────────

CREATE TABLE student_progress (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    enrollment_id         UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    lesson_id             UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    status                VARCHAR(20) DEFAULT 'not_started'
                          CHECK (status IN ('not_started','in_progress','completed')),
    completion_percentage SMALLINT DEFAULT 0 CHECK (completion_percentage BETWEEN 0 AND 100),
    time_spent_minutes    INT DEFAULT 0,
    last_accessed_at      TIMESTAMPTZ,
    completed_at          TIMESTAMPTZ,
    UNIQUE (student_id, enrollment_id, lesson_id)
);

-- Precomputed summary per enrollment for fast dashboard queries
CREATE TABLE student_progress_summary (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    enrollment_id         UUID NOT NULL UNIQUE REFERENCES enrollments(id) ON DELETE CASCADE,
    course_id             UUID NOT NULL REFERENCES courses(id),
    lessons_completed     SMALLINT DEFAULT 0,
    total_lessons         SMALLINT DEFAULT 0,
    completion_percentage SMALLINT DEFAULT 0,
    total_time_minutes    INT DEFAULT 0,
    last_activity_at      TIMESTAMPTZ,
    updated_at            TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE certificate_templates (
    id                  SERIAL PRIMARY KEY,
    name                VARCHAR(255) NOT NULL,
    type                VARCHAR(30) NOT NULL
                        CHECK (type IN ('completion','achievement','participation','excellence','instructor')),
    template_html       TEXT,                       -- Handlebars/Mustache template
    template_url        TEXT,                       -- or a stored PDF template
    template_variables  JSONB,                      -- ["student_name","course_name","date","instructor"]
    preview_image_url   TEXT,
    is_active           BOOLEAN DEFAULT TRUE,
    created_by          UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE certificates (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certificate_number  VARCHAR(50) UNIQUE NOT NULL, -- 'ITK-2025-001234'
    student_id          UUID NOT NULL REFERENCES users(id),
    course_id           UUID REFERENCES courses(id),
    enrollment_id       UUID REFERENCES enrollments(id),
    template_id         INT REFERENCES certificate_templates(id),
    title               VARCHAR(255) NOT NULL,
    issue_date          DATE DEFAULT CURRENT_DATE,
    expiry_date         DATE,
    verification_code   VARCHAR(64) UNIQUE NOT NULL, -- for QR code URL
    status              VARCHAR(20) DEFAULT 'pending'
                        CHECK (status IN ('pending','issued','revoked')),
    issued_by           UUID REFERENCES users(id),
    certificate_url     TEXT,                        -- generated PDF URL
    revoked_at          TIMESTAMPTZ,
    revoke_reason       TEXT,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 13. Payments & Invoices

```sql
-- ─────────────────────────────────────────────
-- M09: PAYMENTS & INVOICES
-- ─────────────────────────────────────────────

CREATE TABLE payment_plans (
    id                  SERIAL PRIMARY KEY,
    name                VARCHAR(100) NOT NULL,      -- 'Monthly', 'Full Course'
    description         TEXT,
    amount              NUMERIC(10,2) NOT NULL,
    currency            VARCHAR(3) DEFAULT 'MYR',
    billing_cycle       VARCHAR(20) DEFAULT 'monthly'
                        CHECK (billing_cycle IN ('one_time','monthly','quarterly','annually')),
    installments        SMALLINT DEFAULT 1,
    discount_percentage NUMERIC(5,2) DEFAULT 0,
    is_active           BOOLEAN DEFAULT TRUE,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE orders (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number    VARCHAR(30) UNIQUE NOT NULL,    -- 'ORD-2025-001234'
    student_id      UUID NOT NULL REFERENCES users(id),
    parent_id       UUID REFERENCES users(id),      -- if parent is paying
    enrollment_id   UUID REFERENCES enrollments(id),
    payment_plan_id INT REFERENCES payment_plans(id),
    subtotal        NUMERIC(10,2) NOT NULL,
    discount_amount NUMERIC(10,2) DEFAULT 0,
    tax_amount      NUMERIC(10,2) DEFAULT 0,
    total_amount    NUMERIC(10,2) NOT NULL,
    currency        VARCHAR(3) DEFAULT 'MYR',
    status          VARCHAR(20) DEFAULT 'pending'
                    CHECK (status IN ('pending','paid','partial','overdue','refunded','cancelled')),
    notes           TEXT,
    created_by      UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE invoices (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number  VARCHAR(30) UNIQUE NOT NULL,    -- 'INV-2025-001234'
    order_id        UUID NOT NULL REFERENCES orders(id),
    issued_at       TIMESTAMPTZ DEFAULT NOW(),
    due_date        DATE,
    amount          NUMERIC(10,2) NOT NULL,
    status          VARCHAR(20) DEFAULT 'draft'
                    CHECK (status IN ('draft','sent','paid','overdue','cancelled')),
    pdf_url         TEXT,
    notes           TEXT,
    sent_at         TIMESTAMPTZ
);

CREATE TABLE transactions (
    id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id                 UUID NOT NULL REFERENCES orders(id),
    invoice_id               UUID REFERENCES invoices(id),
    payment_gateway          VARCHAR(30) NOT NULL
                             CHECK (payment_gateway IN ('stripe','paypal','fpx','grabpay','manual','cash','bank_transfer','toyyibpay')),
    gateway_transaction_id   VARCHAR(255),          -- ID from payment gateway
    gateway_payment_intent_id VARCHAR(255),         -- Stripe PaymentIntent, etc.
    amount                   NUMERIC(10,2) NOT NULL,
    currency                 VARCHAR(3) DEFAULT 'MYR',
    status                   VARCHAR(20) DEFAULT 'pending'
                             CHECK (status IN ('pending','success','failed','refunded','chargeback','cancelled')),
    payment_method_type      VARCHAR(50),           -- 'card', 'fpx', 'grabpay', 'cash'
    payment_method_last4     VARCHAR(4),
    payment_method_brand     VARCHAR(30),           -- 'Visa', 'Mastercard'
    gateway_response         JSONB,                 -- raw response from gateway
    refund_amount            NUMERIC(10,2) DEFAULT 0,
    refunded_at              TIMESTAMPTZ,
    refund_reason            TEXT,
    processed_at             TIMESTAMPTZ,
    created_at               TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE discount_codes (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code                VARCHAR(50) UNIQUE NOT NULL,
    description         TEXT,
    discount_type       VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage','fixed')),
    discount_value      NUMERIC(10,2) NOT NULL,
    min_order_amount    NUMERIC(10,2) DEFAULT 0,
    max_uses            INT,                        -- NULL = unlimited
    used_count          INT DEFAULT 0,
    applicable_courses  JSONB,                      -- NULL = all courses, or UUID array
    valid_from          TIMESTAMPTZ,
    valid_until         TIMESTAMPTZ,
    is_active           BOOLEAN DEFAULT TRUE,
    created_by          UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE discount_code_usages (
    id               SERIAL PRIMARY KEY,
    discount_code_id UUID NOT NULL REFERENCES discount_codes(id),
    order_id         UUID NOT NULL REFERENCES orders(id),
    student_id       UUID NOT NULL REFERENCES users(id),
    discount_applied NUMERIC(10,2),
    used_at          TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 14. Events & Workshops

```sql
-- ─────────────────────────────────────────────
-- M10: EVENTS & WORKSHOPS
-- ─────────────────────────────────────────────

CREATE TABLE event_categories (
    id          SERIAL PRIMARY KEY,
    slug        VARCHAR(100) UNIQUE NOT NULL,
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    icon        VARCHAR(20),
    sort_order  SMALLINT DEFAULT 0
);

CREATE TABLE events (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug                VARCHAR(200) UNIQUE NOT NULL,
    title               VARCHAR(255) NOT NULL,
    description         TEXT,                       -- rich text HTML
    event_type          VARCHAR(30) DEFAULT 'workshop'
                        CHECK (event_type IN ('competition','bootcamp','workshop','fair','corporate','csr','webinar','free_trial','other')),
    category_id         INT REFERENCES event_categories(id),
    event_date          DATE NOT NULL,
    end_date            DATE,
    start_time          TIME,
    end_time            TIME,
    venue_name          VARCHAR(255),
    venue_address       TEXT,
    location_id         UUID REFERENCES locations(id), -- if at an iTK branch
    is_online           BOOLEAN DEFAULT FALSE,
    online_url          TEXT,
    banner_url          TEXT,
    registration_link   TEXT,
    registration_type   VARCHAR(20) DEFAULT 'external'
                        CHECK (registration_type IN ('internal','external','whatsapp','none')),
    capacity            SMALLINT,
    registered_count    SMALLINT DEFAULT 0,         -- cached
    is_featured         BOOLEAN DEFAULT FALSE,
    is_free             BOOLEAN DEFAULT TRUE,
    price               NUMERIC(10,2) DEFAULT 0,
    target_age_group    VARCHAR(100),
    status              VARCHAR(20) DEFAULT 'draft'
                        CHECK (status IN ('draft','published','unpublished','cancelled','completed')),
    meta_title          VARCHAR(255),
    meta_description    TEXT,
    created_by          UUID REFERENCES users(id),
    deleted_at          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE event_gallery_images (
    id          SERIAL PRIMARY KEY,
    event_id    UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    image_url   TEXT NOT NULL,
    caption     VARCHAR(255),
    sort_order  SMALLINT DEFAULT 0,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE event_registrations (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id             UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    student_id           UUID REFERENCES users(id),
    parent_id            UUID REFERENCES users(id),
    registrant_name      VARCHAR(255),              -- for non-logged-in registrations
    registrant_email     VARCHAR(255),
    registrant_phone     VARCHAR(30),
    num_participants     SMALLINT DEFAULT 1,
    status               VARCHAR(20) DEFAULT 'registered'
                         CHECK (status IN ('registered','attended','cancelled','waitlisted','no_show')),
    check_in_qr          VARCHAR(100) UNIQUE,       -- QR code token
    transaction_id       UUID REFERENCES transactions(id),
    notes                TEXT,
    registered_at        TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 15. CMS — Blog & Media

```sql
-- ─────────────────────────────────────────────
-- M11: CMS — BLOG & MEDIA LIBRARY
-- ─────────────────────────────────────────────

CREATE TABLE blog_categories (
    id          SERIAL PRIMARY KEY,
    slug        VARCHAR(100) UNIQUE NOT NULL,
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    parent_id   INT REFERENCES blog_categories(id),
    sort_order  SMALLINT DEFAULT 0
);

CREATE TABLE blog_tags (
    id   SERIAL PRIMARY KEY,
    slug VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL
);

CREATE TABLE blog_posts (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug               VARCHAR(255) UNIQUE NOT NULL,
    title              VARCHAR(255) NOT NULL,
    content            TEXT NOT NULL,               -- rich text HTML
    excerpt            TEXT,
    category_id        INT REFERENCES blog_categories(id),
    featured_image_url TEXT,
    author_id          UUID REFERENCES users(id),
    status             VARCHAR(20) DEFAULT 'draft'
                       CHECK (status IN ('draft','scheduled','published','archived')),
    published_at       TIMESTAMPTZ,
    scheduled_at       TIMESTAMPTZ,
    views_count        INT DEFAULT 0,
    reading_time_min   SMALLINT,                    -- auto-calculated
    meta_title         VARCHAR(255),
    meta_description   TEXT,
    og_image_url       TEXT,
    is_featured        BOOLEAN DEFAULT FALSE,
    allow_comments     BOOLEAN DEFAULT TRUE,
    deleted_at         TIMESTAMPTZ,
    created_at         TIMESTAMPTZ DEFAULT NOW(),
    updated_at         TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE blog_post_tags (
    post_id UUID REFERENCES blog_posts(id) ON DELETE CASCADE,
    tag_id  INT  REFERENCES blog_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (post_id, tag_id)
);

CREATE TABLE blog_comments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id         UUID NOT NULL REFERENCES blog_posts(id) ON DELETE CASCADE,
    parent_id       UUID REFERENCES blog_comments(id),  -- nested comments
    author_id       UUID REFERENCES users(id),
    author_name     VARCHAR(255),                        -- for guests
    author_email    VARCHAR(255),
    content         TEXT NOT NULL,
    status          VARCHAR(20) DEFAULT 'pending'
                    CHECK (status IN ('pending','approved','spam','deleted')),
    ip_address      INET,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ── MEDIA LIBRARY ─────────────────────────────

CREATE TABLE media_folders (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(255) NOT NULL,
    slug        VARCHAR(255) NOT NULL,
    parent_id   INT REFERENCES media_folders(id),
    path        TEXT,                               -- '/events/2025/bootcamp'
    created_by  UUID REFERENCES users(id),
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE media_files (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_name        VARCHAR(255) NOT NULL,
    original_name    VARCHAR(255),
    file_url         TEXT NOT NULL,
    thumbnail_url    TEXT,
    file_type        VARCHAR(20) NOT NULL
                     CHECK (file_type IN ('image','video','document','audio','other')),
    mime_type        VARCHAR(100),
    file_size_bytes  BIGINT,
    width            INT,
    height           INT,
    duration_seconds INT,
    folder_id        INT REFERENCES media_folders(id),
    alt_text         VARCHAR(500),
    caption          TEXT,
    tags             JSONB,
    is_public        BOOLEAN DEFAULT TRUE,
    storage_provider VARCHAR(20) DEFAULT 's3'
                     CHECK (storage_provider IN ('local','s3','cloudinary','gcs','r2')),
    storage_key      TEXT,
    uploaded_by      UUID REFERENCES users(id),
    deleted_at       TIMESTAMPTZ,
    created_at       TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 16. CRM — Leads & Franchise

```sql
-- ─────────────────────────────────────────────
-- M12: CRM — LEADS, CONTACTS & FRANCHISE
-- ─────────────────────────────────────────────

CREATE TABLE contact_submissions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(100) NOT NULL,
    email           VARCHAR(255) NOT NULL,
    phone           VARCHAR(30),
    course_interest VARCHAR(255),
    message         TEXT NOT NULL,
    source_page     VARCHAR(50) DEFAULT 'contact_page'
                    CHECK (source_page IN ('contact_page','course_page','home','event','franchise','other')),
    status          VARCHAR(20) DEFAULT 'new'
                    CHECK (status IN ('new','read','responded','spam','converted')),
    assigned_to     UUID REFERENCES users(id),
    responded_by    UUID REFERENCES users(id),
    responded_at    TIMESTAMPTZ,
    internal_notes  TEXT,
    submitted_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE leads (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contact_submission_id   UUID REFERENCES contact_submissions(id),
    first_name              VARCHAR(100),
    last_name               VARCHAR(100),
    email                   VARCHAR(255),
    phone                   VARCHAR(30),
    child_age               SMALLINT,
    course_interest_id      UUID REFERENCES courses(id),
    location_preference_id  UUID REFERENCES locations(id),
    lead_source             VARCHAR(30) DEFAULT 'website'
                            CHECK (lead_source IN ('website','referral','social','google_ads','whatsapp','walk_in','event','other')),
    lead_status             VARCHAR(20) DEFAULT 'new'
                            CHECK (lead_status IN ('new','contacted','qualified','interested','enrolled','lost','nurturing')),
    lead_score              SMALLINT DEFAULT 0 CHECK (lead_score BETWEEN 0 AND 100),
    assigned_to             UUID REFERENCES users(id),
    tags                    JSONB,
    expected_enroll_date    DATE,
    last_contacted_at       TIMESTAMPTZ,
    next_follow_up_at       TIMESTAMPTZ,
    converted_at            TIMESTAMPTZ,
    converted_enrollment_id UUID REFERENCES enrollments(id),
    lost_reason             TEXT,
    created_at              TIMESTAMPTZ DEFAULT NOW(),
    updated_at              TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE lead_activities (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lead_id       UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    activity_type VARCHAR(30) NOT NULL
                  CHECK (activity_type IN ('call','email','whatsapp','meeting','note','status_change','task')),
    description   TEXT,
    outcome       TEXT,
    next_action   TEXT,
    next_action_date DATE,
    performed_by  UUID REFERENCES users(id),
    performed_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE franchise_enquiries (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                VARCHAR(255) NOT NULL,
    email               VARCHAR(255) NOT NULL,
    phone               VARCHAR(30) NOT NULL,
    city                VARCHAR(100),
    country             VARCHAR(100) DEFAULT 'Malaysia',
    investment_budget   VARCHAR(100),
    business_background TEXT,
    motivation          TEXT,
    status              VARCHAR(30) DEFAULT 'new'
                        CHECK (status IN ('new','contacted','interested','application_sent','approved','rejected','on_hold')),
    assigned_to         UUID REFERENCES users(id),
    internal_notes      TEXT,
    submitted_at        TIMESTAMPTZ DEFAULT NOW(),
    followed_up_at      TIMESTAMPTZ
);

CREATE TABLE franchises (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id          UUID UNIQUE NOT NULL REFERENCES locations(id),
    franchisee_id        UUID NOT NULL REFERENCES users(id),
    enquiry_id           UUID REFERENCES franchise_enquiries(id),
    agreement_start_date DATE NOT NULL,
    agreement_end_date   DATE,
    territory            VARCHAR(255),
    royalty_percentage   NUMERIC(5,2),
    contract_url         TEXT,
    status               VARCHAR(20) DEFAULT 'active'
                         CHECK (status IN ('active','expired','terminated','pending')),
    created_at           TIMESTAMPTZ DEFAULT NOW(),
    updated_at           TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE newsletter_subscribers (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) UNIQUE NOT NULL,
    first_name      VARCHAR(100),
    last_name       VARCHAR(100),
    phone           VARCHAR(30),
    status          VARCHAR(20) DEFAULT 'active'
                    CHECK (status IN ('active','unsubscribed','bounced','complained')),
    source          VARCHAR(30) DEFAULT 'website'
                    CHECK (source IN ('website','import','admin','event')),
    tags            JSONB,
    subscribed_at   TIMESTAMPTZ DEFAULT NOW(),
    unsubscribed_at TIMESTAMPTZ,
    unsubscribe_token VARCHAR(64) UNIQUE
);

CREATE TABLE email_campaigns (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name             VARCHAR(255) NOT NULL,
    subject          VARCHAR(500),
    preview_text     VARCHAR(255),
    content_html     TEXT,
    content_text     TEXT,
    status           VARCHAR(20) DEFAULT 'draft'
                     CHECK (status IN ('draft','scheduled','sending','sent','paused','cancelled')),
    scheduled_at     TIMESTAMPTZ,
    sent_at          TIMESTAMPTZ,
    recipient_count  INT DEFAULT 0,
    open_count       INT DEFAULT 0,
    click_count      INT DEFAULT 0,
    unsubscribe_count INT DEFAULT 0,
    created_by       UUID REFERENCES users(id),
    created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE email_campaign_recipients (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id   UUID NOT NULL REFERENCES email_campaigns(id) ON DELETE CASCADE,
    subscriber_id UUID REFERENCES newsletter_subscribers(id),
    email         VARCHAR(255),
    status        VARCHAR(20) DEFAULT 'pending'
                  CHECK (status IN ('pending','sent','opened','clicked','bounced','unsubscribed','failed')),
    sent_at       TIMESTAMPTZ,
    opened_at     TIMESTAMPTZ,
    clicked_at    TIMESTAMPTZ
);
```

---

## 17. Community & Gamification

```sql
-- ─────────────────────────────────────────────
-- M13: COMMUNITY & GAMIFICATION
-- ─────────────────────────────────────────────

-- ── FORUM ─────────────────────────────────────

CREATE TABLE forum_categories (
    id            SERIAL PRIMARY KEY,
    slug          VARCHAR(100) UNIQUE NOT NULL,
    name          VARCHAR(100) NOT NULL,
    description   TEXT,
    icon          VARCHAR(20),
    sort_order    SMALLINT DEFAULT 0,
    is_restricted BOOLEAN DEFAULT FALSE,            -- requires enrollment/login
    parent_id     INT REFERENCES forum_categories(id),
    course_id     UUID REFERENCES courses(id)       -- course-specific forums
);

CREATE TABLE forum_threads (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id  INT NOT NULL REFERENCES forum_categories(id),
    author_id    UUID NOT NULL REFERENCES users(id),
    title        VARCHAR(500) NOT NULL,
    is_pinned    BOOLEAN DEFAULT FALSE,
    is_locked    BOOLEAN DEFAULT FALSE,
    is_solved    BOOLEAN DEFAULT FALSE,
    views_count  INT DEFAULT 0,
    replies_count INT DEFAULT 0,
    last_reply_at TIMESTAMPTZ,
    deleted_at   TIMESTAMPTZ,
    created_at   TIMESTAMPTZ DEFAULT NOW(),
    updated_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE forum_posts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    thread_id       UUID NOT NULL REFERENCES forum_threads(id) ON DELETE CASCADE,
    author_id       UUID NOT NULL REFERENCES users(id),
    parent_post_id  UUID REFERENCES forum_posts(id),  -- nested replies
    content         TEXT NOT NULL,
    is_solution     BOOLEAN DEFAULT FALSE,
    likes_count     INT DEFAULT 0,
    deleted_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE forum_post_likes (
    post_id    UUID REFERENCES forum_posts(id) ON DELETE CASCADE,
    user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (post_id, user_id)
);

-- ── STUDENT PROJECTS / PORTFOLIO ───────────────

CREATE TABLE student_projects (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id       UUID REFERENCES courses(id),
    assignment_id   UUID REFERENCES assignments(id),
    title           VARCHAR(255) NOT NULL,
    description     TEXT,
    project_type    VARCHAR(30) DEFAULT 'other'
                    CHECK (project_type IN ('game','app','website','animation','robot','ai','other')),
    technologies    JSONB,                           -- ["Scratch", "Python", "HTML/CSS"]
    project_url     TEXT,
    repository_url  TEXT,
    demo_video_url  TEXT,
    thumbnail_url   TEXT,
    status          VARCHAR(20) DEFAULT 'draft'
                    CHECK (status IN ('draft','submitted','published','featured')),
    is_public       BOOLEAN DEFAULT FALSE,
    is_featured     BOOLEAN DEFAULT FALSE,
    views_count     INT DEFAULT 0,
    likes_count     INT DEFAULT 0,
    published_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE project_images (
    id          SERIAL PRIMARY KEY,
    project_id  UUID NOT NULL REFERENCES student_projects(id) ON DELETE CASCADE,
    image_url   TEXT NOT NULL,
    caption     VARCHAR(255),
    sort_order  SMALLINT DEFAULT 0
);

CREATE TABLE project_likes (
    project_id UUID REFERENCES student_projects(id) ON DELETE CASCADE,
    user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (project_id, user_id)
);

-- ── GAMIFICATION ─────────────────────────────

CREATE TABLE point_types (
    id           SERIAL PRIMARY KEY,
    name         VARCHAR(100) UNIQUE NOT NULL,    -- 'Course Completion', 'Assignment Submitted'
    description  TEXT,
    points_value SMALLINT NOT NULL DEFAULT 10,
    is_active    BOOLEAN DEFAULT TRUE
);

CREATE TABLE student_points (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    point_type_id  INT NOT NULL REFERENCES point_types(id),
    points_earned  SMALLINT NOT NULL,
    reference_type VARCHAR(50),                  -- 'enrollment', 'assignment', 'login'
    reference_id   UUID,
    description    TEXT,
    expires_at     TIMESTAMPTZ,
    earned_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE badges (
    id           SERIAL PRIMARY KEY,
    slug         VARCHAR(100) UNIQUE NOT NULL,
    name         VARCHAR(100) NOT NULL,
    description  TEXT,
    image_url    TEXT,
    badge_type   VARCHAR(30) DEFAULT 'achievement'
                 CHECK (badge_type IN ('achievement','completion','skill','participation','milestone','special')),
    criteria     JSONB,                           -- { "type": "course_complete", "course_id": "..." }
    points_value SMALLINT DEFAULT 0,
    is_active    BOOLEAN DEFAULT TRUE
);

CREATE TABLE student_badges (
    id          SERIAL PRIMARY KEY,
    student_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    badge_id    INT NOT NULL REFERENCES badges(id),
    earned_at   TIMESTAMPTZ DEFAULT NOW(),
    context     JSONB,
    is_featured BOOLEAN DEFAULT FALSE,
    UNIQUE (student_id, badge_id)
);

CREATE TABLE achievements (
    id               SERIAL PRIMARY KEY,
    slug             VARCHAR(100) UNIQUE NOT NULL,
    title            VARCHAR(255) NOT NULL,
    description      TEXT,
    icon_url         TEXT,
    category         VARCHAR(50),
    required_criteria JSONB,
    points_reward    SMALLINT DEFAULT 0,
    badge_id         INT REFERENCES badges(id)
);

CREATE TABLE student_achievements (
    id             SERIAL PRIMARY KEY,
    student_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    achievement_id INT NOT NULL REFERENCES achievements(id),
    completed_at   TIMESTAMPTZ DEFAULT NOW(),
    progress_data  JSONB,
    UNIQUE (student_id, achievement_id)
);

CREATE TABLE leaderboards (
    id           SERIAL PRIMARY KEY,
    period_type  VARCHAR(20) NOT NULL CHECK (period_type IN ('weekly','monthly','all_time','course')),
    period_start DATE,
    period_end   DATE,
    course_id    UUID REFERENCES courses(id),
    updated_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE leaderboard_entries (
    id            SERIAL PRIMARY KEY,
    leaderboard_id INT NOT NULL REFERENCES leaderboards(id) ON DELETE CASCADE,
    student_id    UUID NOT NULL REFERENCES users(id),
    rank          SMALLINT NOT NULL,
    total_points  INT NOT NULL,
    updated_at    TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (leaderboard_id, student_id)
);
```

---

## 18. Notifications & Announcements

```sql
-- ─────────────────────────────────────────────
-- M14: NOTIFICATIONS & ANNOUNCEMENTS
-- ─────────────────────────────────────────────

CREATE TABLE notification_templates (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) UNIQUE NOT NULL,      -- 'enrollment_confirmed', 'assignment_due'
    title       VARCHAR(255),
    channel     VARCHAR(20) NOT NULL
                CHECK (channel IN ('email','sms','push','in_app','whatsapp')),
    subject     VARCHAR(500),                      -- for email
    body_text   TEXT NOT NULL,                     -- with {{variable}} placeholders
    body_html   TEXT,
    variables   JSONB,                             -- ["student_name","course_name","date"]
    is_active   BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE notifications (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    template_id   INT REFERENCES notification_templates(id),
    channel       VARCHAR(20) NOT NULL
                  CHECK (channel IN ('email','sms','push','in_app','whatsapp')),
    title         VARCHAR(500),
    body          TEXT,
    data          JSONB,                           -- extra payload (deep link, IDs, etc.)
    status        VARCHAR(20) DEFAULT 'pending'
                  CHECK (status IN ('pending','sent','delivered','read','failed')),
    sent_at       TIMESTAMPTZ,
    delivered_at  TIMESTAMPTZ,
    read_at       TIMESTAMPTZ,
    failed_reason TEXT,
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE notification_preferences (
    user_id           UUID REFERENCES users(id) ON DELETE CASCADE,
    notification_type VARCHAR(100) NOT NULL,       -- 'enrollment_confirmation', 'class_reminder'
    channel           VARCHAR(20) NOT NULL
                      CHECK (channel IN ('email','sms','push','in_app','whatsapp')),
    is_enabled        BOOLEAN DEFAULT TRUE,
    updated_at        TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, notification_type, channel)
);

CREATE TABLE announcements (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           VARCHAR(255) NOT NULL,
    content         TEXT NOT NULL,
    type            VARCHAR(20) DEFAULT 'info'
                    CHECK (type IN ('info','warning','success','urgent')),
    target_roles    JSONB,                         -- ["student","parent"] or null = all
    target_location_ids JSONB,                     -- UUID[] or null = all
    starts_at       TIMESTAMPTZ,
    ends_at         TIMESTAMPTZ,
    is_active       BOOLEAN DEFAULT TRUE,
    created_by      UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 19. Analytics & Audit

```sql
-- ─────────────────────────────────────────────
-- M15: ANALYTICS & AUDIT
-- ─────────────────────────────────────────────

CREATE TABLE page_views (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id   VARCHAR(64),
    user_id      UUID REFERENCES users(id),
    page_path    VARCHAR(500) NOT NULL,
    page_title   VARCHAR(255),
    referrer     TEXT,
    utm_source   VARCHAR(100),
    utm_medium   VARCHAR(100),
    utm_campaign VARCHAR(100),
    utm_content  VARCHAR(100),
    utm_term     VARCHAR(100),
    device_type  VARCHAR(20) CHECK (device_type IN ('desktop','tablet','mobile','unknown')),
    browser      VARCHAR(100),
    country_code VARCHAR(5),
    created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE analytics_daily_summary (
    id                   SERIAL PRIMARY KEY,
    summary_date         DATE UNIQUE NOT NULL,
    total_visitors       INT DEFAULT 0,
    unique_visitors      INT DEFAULT 0,
    total_page_views     INT DEFAULT 0,
    new_enrollments      INT DEFAULT 0,
    new_leads            INT DEFAULT 0,
    new_registrations    INT DEFAULT 0,
    revenue_myr          NUMERIC(12,2) DEFAULT 0,
    updated_at           TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE course_analytics (
    id          SERIAL PRIMARY KEY,
    course_id   UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    stat_date   DATE NOT NULL,
    page_views  INT DEFAULT 0,
    enrollments INT DEFAULT 0,
    completions INT DEFAULT 0,
    updated_at  TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (course_id, stat_date)
);

-- Master audit log: captures every significant write across the system
CREATE TABLE audit_logs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id),          -- NULL = system action
    action      VARCHAR(100) NOT NULL,              -- 'course.created', 'payment.refunded'
    entity_type VARCHAR(100),                       -- 'Course', 'User', 'Payment'
    entity_id   UUID,
    old_values  JSONB,
    new_values  JSONB,
    ip_address  INET,
    user_agent  TEXT,
    request_id  VARCHAR(64),
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE system_settings (
    id          SERIAL PRIMARY KEY,
    key         VARCHAR(200) UNIQUE NOT NULL,       -- 'site.name', 'payment.currency'
    value       TEXT,
    type        VARCHAR(20) DEFAULT 'string'
                CHECK (type IN ('string','integer','boolean','json','text')),
    category    VARCHAR(50),                        -- 'general', 'payment', 'email', 'sms'
    description TEXT,
    is_public   BOOLEAN DEFAULT FALSE,
    updated_by  UUID REFERENCES users(id),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 20. Entity Relationship Summary

```
IDENTITY
  users ──< user_roles >── roles ──< role_permissions >── permissions
  users ──< refresh_tokens
  users ──< password_resets

PROFILES (1:1 with users)
  users ──── student_profiles
  users ──── parent_profiles
  users ──── instructor_profiles
  student_profiles ──< parent_student_links >── parent_profiles

LOCATIONS
  locations ──< location_images

COURSES
  course_categories ──< courses
  courses ──< course_languages
  courses ──< course_tags
  courses ──< course_levels ──< modules ──< lessons
  courses ──< learning_outcomes
  courses ──< course_prerequisites
  courses ──< course_instructors >── users(instructor)
  courses ──< testimonials

SCHEDULING
  course_levels ──< class_schedules ──< class_sessions
  class_schedules >── locations
  class_schedules >── users(instructor)
  courses ──< intake_slots

ENROLLMENTS
  class_schedules ──< enrollments >── users(student)
  class_schedules ──< waitlist_entries
  class_sessions ──< attendance_records >── enrollments

ASSESSMENTS
  class_schedules ──< assignments ──< assignment_submissions ──── assignment_grades
  quizzes ──< quiz_questions ──< quiz_options
  quiz_attempts ──< quiz_answers

PROGRESS & CERTS
  enrollments ──< student_progress >── lessons
  enrollments ──── student_progress_summary
  certificate_templates ──< certificates >── enrollments

PAYMENTS
  payment_plans ──< orders >── enrollments
  orders ──< invoices
  orders ──< transactions
  discount_codes ──< discount_code_usages >── orders

EVENTS
  event_categories ──< events
  events ──< event_gallery_images
  events ──< event_registrations

CMS
  blog_categories ──< blog_posts ──< blog_comments
  blog_posts ──< blog_post_tags >── blog_tags
  media_folders ──< media_files

CRM
  contact_submissions ──── leads ──< lead_activities
  franchise_enquiries ──── franchises >── locations
  newsletter_subscribers ──< email_campaign_recipients >── email_campaigns

COMMUNITY
  forum_categories ──< forum_threads ──< forum_posts
  forum_posts ──< forum_post_likes
  users ──< student_projects ──< project_images
  point_types ──< student_points
  badges ──< student_badges
  achievements ──< student_achievements
  leaderboards ──< leaderboard_entries

NOTIFICATIONS
  notification_templates ──< notifications >── users
  users ──< notification_preferences
  announcements

ANALYTICS
  page_views
  analytics_daily_summary
  course_analytics >── courses
  audit_logs
  system_settings
```

---

## 21. Indexing Strategy

```sql
-- ── USERS & AUTH ──────────────────────────────
CREATE INDEX idx_users_email          ON users(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_status         ON users(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_refresh_tokens_user  ON refresh_tokens(user_id) WHERE revoked_at IS NULL;
CREATE INDEX idx_user_roles_user      ON user_roles(user_id);

-- ── COURSES ───────────────────────────────────
CREATE INDEX idx_courses_slug         ON courses(slug) WHERE deleted_at IS NULL;
CREATE INDEX idx_courses_category     ON courses(category_id) WHERE is_active = TRUE;
CREATE INDEX idx_courses_featured     ON courses(is_featured) WHERE is_active = TRUE;
CREATE INDEX idx_course_levels_course ON course_levels(course_id, level_order);
CREATE INDEX idx_lessons_module       ON lessons(module_id, lesson_order);

-- ── SCHEDULING ────────────────────────────────
CREATE INDEX idx_schedules_location   ON class_schedules(location_id, status);
CREATE INDEX idx_schedules_instructor ON class_schedules(instructor_id, status);
CREATE INDEX idx_sessions_schedule    ON class_sessions(class_schedule_id, session_date);
CREATE INDEX idx_sessions_date        ON class_sessions(session_date, status);

-- ── ENROLLMENTS ───────────────────────────────
CREATE INDEX idx_enrollments_student  ON enrollments(student_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_enrollments_schedule ON enrollments(class_schedule_id, status);
CREATE INDEX idx_attendance_session   ON attendance_records(class_session_id);
CREATE INDEX idx_attendance_student   ON attendance_records(student_id);

-- ── ASSESSMENTS ───────────────────────────────
CREATE INDEX idx_submissions_student  ON assignment_submissions(student_id, status);
CREATE INDEX idx_submissions_assign   ON assignment_submissions(assignment_id, status);
CREATE INDEX idx_quiz_attempts_student ON quiz_attempts(student_id, quiz_id);

-- ── PROGRESS ──────────────────────────────────
CREATE INDEX idx_progress_enrollment  ON student_progress(enrollment_id, status);
CREATE INDEX idx_progress_student     ON student_progress(student_id);

-- ── PAYMENTS ──────────────────────────────────
CREATE INDEX idx_orders_student       ON orders(student_id, status);
CREATE INDEX idx_orders_status        ON orders(status, created_at DESC);
CREATE INDEX idx_transactions_order   ON transactions(order_id, status);
CREATE INDEX idx_transactions_gateway ON transactions(payment_gateway, gateway_transaction_id);

-- ── EVENTS ────────────────────────────────────
CREATE INDEX idx_events_date          ON events(event_date, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_events_featured      ON events(is_featured, status) WHERE deleted_at IS NULL;

-- ── CMS ───────────────────────────────────────
CREATE INDEX idx_posts_slug           ON blog_posts(slug) WHERE deleted_at IS NULL;
CREATE INDEX idx_posts_status         ON blog_posts(status, published_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_posts_category       ON blog_posts(category_id, status);
CREATE INDEX idx_media_folder         ON media_files(folder_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_media_type           ON media_files(file_type) WHERE deleted_at IS NULL;

-- ── CRM ───────────────────────────────────────
CREATE INDEX idx_leads_status         ON leads(lead_status, assigned_to);
CREATE INDEX idx_leads_followup       ON leads(next_follow_up_at) WHERE lead_status NOT IN ('enrolled','lost');
CREATE INDEX idx_contacts_status      ON contact_submissions(status, submitted_at DESC);

-- ── NOTIFICATIONS ─────────────────────────────
CREATE INDEX idx_notifications_user   ON notifications(recipient_id, status, created_at DESC);
CREATE INDEX idx_notifications_status ON notifications(status, created_at) WHERE status = 'pending';

-- ── AUDIT & ANALYTICS ─────────────────────────
CREATE INDEX idx_audit_user           ON audit_logs(user_id, created_at DESC);
CREATE INDEX idx_audit_entity         ON audit_logs(entity_type, entity_id, created_at DESC);
CREATE INDEX idx_pageviews_date       ON page_views(created_at DESC);
CREATE INDEX idx_pageviews_path       ON page_views(page_path, created_at DESC);

-- ── GAMIFICATION ──────────────────────────────
CREATE INDEX idx_points_student       ON student_points(student_id, earned_at DESC);
CREATE INDEX idx_leaderboard_entries  ON leaderboard_entries(leaderboard_id, rank);

-- ── FULL-TEXT SEARCH (PostgreSQL) ─────────────
CREATE INDEX idx_courses_fts ON courses
  USING GIN (to_tsvector('english', title || ' ' || COALESCE(subtitle,'') || ' ' || COALESCE(description,'')));

CREATE INDEX idx_posts_fts ON blog_posts
  USING GIN (to_tsvector('english', title || ' ' || COALESCE(excerpt,'')));
```

---

## 22. Security Considerations

### Authentication
- Passwords: `bcrypt` with cost factor ≥ 12 (or `argon2id`)
- JWT access tokens: 15-minute expiry, RS256 signed
- Refresh tokens: 30-day expiry, rotated on use, hashed in DB (never stored plain)
- Account lockout after 5 failed login attempts (`locked_until` + exponential backoff)
- Email verification required before first login
- 2FA (TOTP) via `authenticator_secret` column (add to `users` when implementing)

### Row-Level Security (PostgreSQL)
```sql
-- Students can only see their own progress
ALTER TABLE student_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY student_own_progress ON student_progress
  USING (student_id = current_setting('app.current_user_id')::UUID
         OR current_setting('app.current_user_role') IN ('admin','super_admin','instructor'));
```
Apply similar policies to: `enrollments`, `attendance_records`, `quiz_attempts`, `assignment_submissions`, `certificates`, `notifications`, `orders`.

### Data Protection
- PII columns (`phone`, `medical_notes`, `date_of_birth`) encrypted at-rest via pgcrypto or application-level AES-256
- `medical_notes` and `special_needs`: access restricted to `super_admin`, `admin`, `instructor` of that class only
- Audit all reads of sensitive PII (log to `audit_logs` with `action = 'pii.viewed'`)
- GDPR/PDPA: `users` table supports soft delete; add `gdpr_data_export_requested_at` / `gdpr_deletion_requested_at` columns

### SQL Injection Prevention
- All queries via parameterized statements (ORM enforced)
- No dynamic SQL construction from user input

### Secrets
- `payment_gateway` credentials in environment variables / secrets manager, never in DB
- `system_settings` flagged `is_public = FALSE` for any key containing credentials

---

## 23. Scalability & Multi-Tenancy

### Connection Pooling
- Use PgBouncer in transaction mode between app and PostgreSQL
- Pool size: `(num_cpu_cores * 2) + effective_spindle_count`

### Read/Write Splitting
- Admin reports + analytics → read replica
- All writes → primary
- Implement via application-level routing or PgPool-II

### Partitioning (when data grows)
```sql
-- Partition audit_logs by month (starts to matter after ~10M rows)
CREATE TABLE audit_logs_2025_01 PARTITION OF audit_logs
  FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');

-- Partition page_views similarly
-- Partition student_points by year
```

### Caching Strategy (Redis)
| Data | TTL | Key Pattern |
|------|-----|-------------|
| Course list | 5 min | `courses:list:{category}` |
| Course detail | 10 min | `courses:detail:{slug}` |
| Event list | 2 min | `events:published` |
| User session | 15 min | `session:{user_id}` |
| Leaderboard | 1 hour | `leaderboard:{period}` |
| Analytics daily | 30 min | `analytics:daily:{date}` |

### Multi-Tenancy (Future Franchise Expansion)
The schema is **multi-tenancy ready** without requiring a rewrite:

**Option A — Shared Schema (current recommendation)**
- `location_id` already present on `class_schedules`, `enrollments`, `leads`, `events`
- Add `location_id` to remaining tables as franchise count grows
- Row-Level Security by `location_id` per franchisee user

**Option B — Schema-per-tenant (if regulatory isolation required)**
- Each franchise gets their own PostgreSQL schema (`franchise_kl`, `franchise_jb`)
- Shared `public` schema for global data (courses catalog, certificate templates)
- Migrate to this model by extracting per-location data; global catalog stays shared

---

## 24. Migration Roadmap

### Phase 1 — Foundation (Current → 3 months)
Replace in-memory storage with PostgreSQL:
1. `users` + `user_roles` + `roles` + `permissions`
2. `contact_submissions` (replaces in-memory array)
3. `newsletter_subscribers`
4. `events` + `event_gallery_images`
5. `blog_posts` + `blog_categories` + `blog_tags`
6. `media_files` + `media_folders`
7. `locations`
8. `audit_logs`

### Phase 2 — Course & Enrollment Engine (3–6 months)
9. `courses` + `course_categories` + `course_levels` + `modules` + `lessons`
10. `learning_outcomes` + `course_instructors` + `testimonials`
11. `student_profiles` + `parent_profiles` + `instructor_profiles`
12. `class_schedules` + `class_sessions` + `intake_slots`
13. `enrollments` + `waitlist_entries`
14. `attendance_records`

### Phase 3 — Payments & Assessment (6–9 months)
15. `orders` + `invoices` + `transactions` + `payment_plans`
16. `discount_codes`
17. `assignments` + `assignment_submissions` + `assignment_grades`
18. `quizzes` + full quiz engine tables
19. `student_progress` + `student_progress_summary`
20. `certificates` + `certificate_templates`

### Phase 4 — CRM, Marketing & Community (9–12 months)
21. `leads` + `lead_activities` + `franchise_enquiries` + `franchises`
22. `email_campaigns` + `email_campaign_recipients`
23. `notification_templates` + `notifications` + `notification_preferences`
24. `announcements`
25. `forum_categories` + `forum_threads` + `forum_posts`
26. `student_projects` + portfolio tables

### Phase 5 — Gamification & Analytics (12+ months)
27. `point_types` + `student_points` + `badges` + `achievements`
28. `leaderboards` + `leaderboard_entries`
29. `page_views` + `analytics_daily_summary` + `course_analytics`
30. TimescaleDB extension for time-series analytics dashboards

---

*iTrainKids Database Architecture v1.0 — Covers 80+ tables across 15 domain modules. Designed for PostgreSQL 16 with Prisma ORM. Follows 3NF with controlled denormalization for performance.*
