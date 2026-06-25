-- ============================================================
-- iTrainKids — MySQL 8.x Full Database Schema
-- File: DB/schema.sql
-- Covers: All 15 modules from DATABASE_ARCHITECTURE.md
-- ============================================================

SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = 'STRICT_TRANS_TABLES,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO';

CREATE DATABASE IF NOT EXISTS itrainkids_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE itrainkids_db;

-- ============================================================
-- M01: IDENTITY & ACCESS CONTROL
-- ============================================================

CREATE TABLE IF NOT EXISTS roles (
    id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name         VARCHAR(50) NOT NULL UNIQUE COMMENT 'super_admin|admin|instructor|staff|parent|student',
    display_name VARCHAR(100) NOT NULL,
    description  TEXT,
    is_system    TINYINT(1) DEFAULT 0,
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS permissions (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE COMMENT 'e.g. courses.create',
    module      VARCHAR(50) NOT NULL,
    description TEXT,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id       INT UNSIGNED NOT NULL,
    permission_id INT UNSIGNED NOT NULL,
    granted_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (role_id, permission_id),
    FOREIGN KEY (role_id)       REFERENCES roles(id)       ON DELETE CASCADE,
    FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
    id                 CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    email               VARCHAR(255) NOT NULL UNIQUE,
    password_hash      VARCHAR(255),
    first_name         VARCHAR(100) NOT NULL,
    last_name          VARCHAR(100) NOT NULL,
    phone              VARCHAR(30),
    avatar_url         TEXT,
    status             ENUM('active','inactive','suspended','pending_verification') DEFAULT 'active',
    email_verified_at  DATETIME,
    phone_verified_at  DATETIME,
    last_login_at      DATETIME,
    login_attempts     TINYINT UNSIGNED DEFAULT 0,
    locked_until       DATETIME,
    deleted_at         DATETIME,
    created_at         DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at         DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email  (email),
    INDEX idx_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_roles (
    user_id     CHAR(36)     NOT NULL,
    role_id     INT UNSIGNED NOT NULL,
    assigned_by CHAR(36),
    assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, role_id),
    FOREIGN KEY (user_id)     REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (role_id)     REFERENCES roles(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id          CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    user_id     CHAR(36)     NOT NULL,
    token_hash  VARCHAR(255) NOT NULL,
    device_info JSON,
    ip_address  VARCHAR(45),
    expires_at  DATETIME NOT NULL,
    revoked_at  DATETIME,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_token (user_id, revoked_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS password_resets (
    id          CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    user_id     CHAR(36)     NOT NULL,
    token_hash  VARCHAR(255) NOT NULL,
    expires_at  DATETIME NOT NULL,
    used_at     DATETIME,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user (user_id)
) ENGINE=InnoDB;

-- ============================================================
-- M02: PEOPLE PROFILES
-- ============================================================

CREATE TABLE IF NOT EXISTS student_profiles (
    user_id                CHAR(36) NOT NULL PRIMARY KEY,
    date_of_birth          DATE,
    gender                 ENUM('male','female','other','prefer_not_to_say'),
    school_name            VARCHAR(255),
    grade_level            VARCHAR(50),
    emergency_contact_name VARCHAR(255),
    emergency_contact_phone VARCHAR(30),
    medical_notes          TEXT,
    special_needs          TEXT,
    photo_consent          TINYINT(1) DEFAULT 0,
    learning_preferences   JSON,
    created_at             DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at             DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS parent_profiles (
    user_id                  CHAR(36) NOT NULL PRIMARY KEY,
    occupation               VARCHAR(255),
    preferred_contact_method ENUM('email','phone','whatsapp') DEFAULT 'email',
    created_at               DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at               DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS parent_student_links (
    parent_id    CHAR(36) NOT NULL,
    student_id   CHAR(36) NOT NULL,
    relationship ENUM('parent','guardian','sibling','other') DEFAULT 'parent',
    is_primary   TINYINT(1) DEFAULT 1,
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (parent_id, student_id),
    FOREIGN KEY (parent_id)  REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS instructor_profiles (
    user_id           CHAR(36) NOT NULL PRIMARY KEY,
    bio               TEXT,
    qualifications    JSON,
    years_experience  TINYINT UNSIGNED,
    linkedin_url      TEXT,
    portfolio_url     TEXT,
    availability_notes TEXT,
    hire_date         DATE,
    employment_type   ENUM('full_time','part_time','contractor','volunteer') DEFAULT 'part_time',
    created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS instructor_specializations (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    instructor_id   CHAR(36) NOT NULL,
    specialization  VARCHAR(100) NOT NULL,
    proficiency     ENUM('beginner','intermediate','expert') DEFAULT 'intermediate',
    FOREIGN KEY (instructor_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_instructor (instructor_id)
) ENGINE=InnoDB;

-- ============================================================
-- M03: LOCATIONS & BRANCHES
-- ============================================================

CREATE TABLE IF NOT EXISTS locations (
    id              CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    slug            VARCHAR(100) NOT NULL UNIQUE,
    name            VARCHAR(255) NOT NULL,
    type            ENUM('headquarters','branch','franchise','virtual','partner') DEFAULT 'branch',
    country         VARCHAR(100),
    state_province  VARCHAR(100),
    city            VARCHAR(100),
    address_line1   VARCHAR(255),
    address_line2   VARCHAR(255),
    postal_code     VARCHAR(20),
    phone           VARCHAR(30),
    email           VARCHAR(255),
    whatsapp_number VARCHAR(30),
    operating_hours JSON COMMENT '{"monday":{"open":"09:00","close":"18:00","closed":false},...}',
    timezone        VARCHAR(60) DEFAULT 'Asia/Kuala_Lumpur',
    maps_url        TEXT,
    maps_embed_url  TEXT,
    capacity        SMALLINT UNSIGNED,
    is_active       TINYINT(1) DEFAULT 1,
    opened_at       DATE,
    sort_order      SMALLINT DEFAULT 0,
    deleted_at      DATETIME,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_slug   (slug),
    INDEX idx_active (is_active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS location_images (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    location_id CHAR(36) NOT NULL,
    image_url   TEXT NOT NULL,
    alt_text    VARCHAR(255),
    is_hero     TINYINT(1) DEFAULT 0,
    sort_order  SMALLINT DEFAULT 0,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- M04: COURSES & CURRICULUM
-- ============================================================

CREATE TABLE IF NOT EXISTS course_categories (
    id                 INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    slug               VARCHAR(100) NOT NULL UNIQUE,
    name               VARCHAR(100) NOT NULL,
    description        TEXT,
    icon               VARCHAR(20),
    sort_order         SMALLINT DEFAULT 0,
    is_active          TINYINT(1) DEFAULT 1,
    parent_category_id INT UNSIGNED,
    FOREIGN KEY (parent_category_id) REFERENCES course_categories(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS courses (
    id                CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    slug              VARCHAR(150) NOT NULL UNIQUE,
    title             VARCHAR(255) NOT NULL,
    subtitle          TEXT,
    description       TEXT,
    category_id       INT UNSIGNED,
    age_min           TINYINT UNSIGNED,
    age_max           TINYINT UNSIGNED,
    skill_level       ENUM('beginner','intermediate','advanced','all_levels') DEFAULT 'all_levels',
    total_modules     TINYINT UNSIGNED,
    total_hours       SMALLINT UNSIGNED,
    total_weeks       TINYINT UNSIGNED,
    rating            DECIMAL(3,2) DEFAULT 0.00,
    review_count      INT UNSIGNED DEFAULT 0,
    enrolled_count    INT UNSIGNED DEFAULT 0,
    color_hex         VARCHAR(7),
    icon              VARCHAR(20),
    is_contact_only   TINYINT(1) DEFAULT 0,
    primary_language  VARCHAR(50) DEFAULT 'English',
    is_featured       TINYINT(1) DEFAULT 0,
    is_active         TINYINT(1) DEFAULT 1,
    is_islamic        TINYINT(1) DEFAULT 0,
    thumbnail_url     TEXT,
    preview_video_url TEXT,
    meta_title        VARCHAR(255),
    meta_description  TEXT,
    sort_order        SMALLINT DEFAULT 0,
    deleted_at        DATETIME,
    created_by        CHAR(36),
    updated_by        CHAR(36),
    created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES course_categories(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by)  REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (updated_by)  REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_slug     (slug),
    INDEX idx_category (category_id, is_active),
    INDEX idx_featured (is_featured, is_active),
    FULLTEXT idx_fts   (title, subtitle, description)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS course_languages (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    course_id     CHAR(36) NOT NULL,
    language_code VARCHAR(10) NOT NULL,
    language_name VARCHAR(100) NOT NULL,
    is_primary    TINYINT(1) DEFAULT 0,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS course_tags (
    course_id CHAR(36)     NOT NULL,
    tag       VARCHAR(100) NOT NULL,
    PRIMARY KEY (course_id, tag),
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS course_levels (
    id             CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    course_id      CHAR(36)     NOT NULL,
    name           VARCHAR(50)  NOT NULL COMMENT 'Beginner|Intermediate|Advanced',
    tagline        TEXT,
    level_order    TINYINT UNSIGNED NOT NULL DEFAULT 1,
    duration_weeks TINYINT UNSIGNED,
    total_sessions TINYINT UNSIGNED,
    price          DECIMAL(10,2),
    created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    INDEX idx_course (course_id, level_order)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS course_level_points (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    level_id   CHAR(36) NOT NULL,
    point_text TEXT     NOT NULL,
    sort_order SMALLINT DEFAULT 0,
    FOREIGN KEY (level_id) REFERENCES course_levels(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS modules (
    id              CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    course_level_id CHAR(36)     NOT NULL,
    title           VARCHAR(255) NOT NULL,
    description     TEXT,
    module_order    TINYINT UNSIGNED NOT NULL DEFAULT 1,
    duration_hours  DECIMAL(4,1),
    is_free_preview TINYINT(1) DEFAULT 0,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (course_level_id) REFERENCES course_levels(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lessons (
    id               CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    module_id        CHAR(36)     NOT NULL,
    title            VARCHAR(255) NOT NULL,
    content_type     ENUM('video','text','quiz','assignment','project','live_session','resource') NOT NULL,
    content_url      TEXT,
    content_body     MEDIUMTEXT,
    duration_minutes SMALLINT UNSIGNED,
    lesson_order     TINYINT UNSIGNED NOT NULL DEFAULT 1,
    is_published     TINYINT(1) DEFAULT 0,
    attachments      JSON,
    created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE,
    INDEX idx_module (module_id, lesson_order)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS learning_outcomes (
    id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    course_id    CHAR(36) NOT NULL,
    outcome_text TEXT NOT NULL,
    sort_order   SMALLINT DEFAULT 0,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS course_prerequisites (
    course_id              CHAR(36) NOT NULL,
    prerequisite_course_id CHAR(36) NOT NULL,
    is_mandatory           TINYINT(1) DEFAULT 1,
    PRIMARY KEY (course_id, prerequisite_course_id),
    FOREIGN KEY (course_id)              REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (prerequisite_course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS course_instructors (
    course_id     CHAR(36) NOT NULL,
    instructor_id CHAR(36) NOT NULL,
    is_primary    TINYINT(1) DEFAULT 0,
    assigned_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (course_id, instructor_id),
    FOREIGN KEY (course_id)     REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (instructor_id) REFERENCES users(id)   ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS testimonials (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    course_id     CHAR(36),
    location_id   CHAR(36),
    student_id    CHAR(36),
    rating        DECIMAL(2,1) CHECK (rating BETWEEN 1.0 AND 5.0),
    quote         TEXT NOT NULL,
    reviewer_name VARCHAR(255) NOT NULL,
    reviewer_role ENUM('student','parent','franchisee','corporate_client','general') DEFAULT 'student',
    photo_url     TEXT,
    is_featured   TINYINT(1) DEFAULT 0,
    is_published  TINYINT(1) DEFAULT 0,
    source        ENUM('google','facebook','internal','email','event') DEFAULT 'internal',
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    published_at  DATETIME,
    FOREIGN KEY (course_id)   REFERENCES courses(id)   ON DELETE SET NULL,
    FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE SET NULL,
    FOREIGN KEY (student_id)  REFERENCES users(id)     ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- M05: SCHEDULING & CLASSES
-- ============================================================

CREATE TABLE IF NOT EXISTS class_schedules (
    id                 CHAR(36)    NOT NULL PRIMARY KEY DEFAULT (UUID()),
    course_level_id    CHAR(36)    NOT NULL,
    location_id        CHAR(36)    NOT NULL,
    instructor_id      CHAR(36),
    class_code         VARCHAR(50) UNIQUE COMMENT 'e.g. SCR-BJ-SAT-01',
    day_of_week        TINYINT UNSIGNED NOT NULL COMMENT '0=Sun 6=Sat',
    start_time         TIME NOT NULL,
    end_time           TIME NOT NULL,
    start_date         DATE NOT NULL,
    end_date           DATE,
    max_capacity       TINYINT UNSIGNED DEFAULT 15,
    current_enrollment TINYINT UNSIGNED DEFAULT 0,
    room_name          VARCHAR(100),
    status             ENUM('active','paused','completed','cancelled') DEFAULT 'active',
    is_online          TINYINT(1) DEFAULT 0,
    online_meeting_url TEXT,
    notes              TEXT,
    created_by         CHAR(36),
    created_at         DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at         DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (course_level_id) REFERENCES course_levels(id),
    FOREIGN KEY (location_id)     REFERENCES locations(id),
    FOREIGN KEY (instructor_id)   REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by)      REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_location   (location_id, status),
    INDEX idx_instructor (instructor_id, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS class_sessions (
    id                CHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
    class_schedule_id CHAR(36) NOT NULL,
    session_date      DATE     NOT NULL,
    start_time        TIME,
    end_time          TIME,
    week_number       TINYINT UNSIGNED,
    topic_covered     TEXT,
    instructor_id     CHAR(36),
    status            ENUM('scheduled','completed','cancelled','rescheduled') DEFAULT 'scheduled',
    notes             TEXT,
    recording_url     TEXT,
    created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (class_schedule_id) REFERENCES class_schedules(id) ON DELETE CASCADE,
    FOREIGN KEY (instructor_id)     REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_schedule (class_schedule_id, session_date),
    INDEX idx_date     (session_date, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS intake_slots (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    course_id   CHAR(36)         NOT NULL,
    location_id CHAR(36),
    day_of_week TINYINT UNSIGNED,
    time_slots  JSON NOT NULL,
    is_active   TINYINT(1) DEFAULT 1,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (course_id)   REFERENCES courses(id)   ON DELETE CASCADE,
    FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- M06: ENROLLMENTS & ATTENDANCE
-- ============================================================

CREATE TABLE IF NOT EXISTS enrollments (
    id                CHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
    student_id        CHAR(36) NOT NULL,
    class_schedule_id CHAR(36) NOT NULL,
    enrolled_by       CHAR(36),
    enrollment_date   DATE DEFAULT (CURRENT_DATE),
    status            ENUM('pending','active','completed','dropped','transferred','refunded') DEFAULT 'pending',
    payment_status    ENUM('unpaid','partial','paid','refunded') DEFAULT 'unpaid',
    source            ENUM('website','admin','referral','walk_in','event') DEFAULT 'website',
    is_trial          TINYINT(1) DEFAULT 0,
    start_date        DATE,
    end_date          DATE,
    dropped_at        DATETIME,
    drop_reason       TEXT,
    notes             TEXT,
    deleted_at        DATETIME,
    created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_student_class (student_id, class_schedule_id),
    FOREIGN KEY (student_id)        REFERENCES users(id)            ON DELETE CASCADE,
    FOREIGN KEY (class_schedule_id) REFERENCES class_schedules(id),
    FOREIGN KEY (enrolled_by)       REFERENCES users(id)            ON DELETE SET NULL,
    INDEX idx_student  (student_id, status),
    INDEX idx_schedule (class_schedule_id, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS waitlist_entries (
    id                CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    class_schedule_id CHAR(36)     NOT NULL,
    student_id        CHAR(36)     NOT NULL,
    position          SMALLINT UNSIGNED NOT NULL,
    joined_at         DATETIME DEFAULT CURRENT_TIMESTAMP,
    notified_at       DATETIME,
    status            ENUM('waiting','offered','accepted','declined','expired') DEFAULT 'waiting',
    UNIQUE KEY uq_waitlist (class_schedule_id, student_id),
    FOREIGN KEY (class_schedule_id) REFERENCES class_schedules(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id)        REFERENCES users(id)            ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS attendance_records (
    id               CHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
    class_session_id CHAR(36) NOT NULL,
    student_id       CHAR(36) NOT NULL,
    enrollment_id    CHAR(36) NOT NULL,
    status           ENUM('present','absent','late','excused') DEFAULT 'absent',
    check_in_time    DATETIME,
    check_out_time   DATETIME,
    notes            TEXT,
    marked_by        CHAR(36),
    marked_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_session_student (class_session_id, student_id),
    FOREIGN KEY (class_session_id) REFERENCES class_sessions(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id)       REFERENCES users(id),
    FOREIGN KEY (enrollment_id)    REFERENCES enrollments(id),
    FOREIGN KEY (marked_by)        REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_student (student_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS attendance_excuses (
    id            CHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
    attendance_id CHAR(36) NOT NULL,
    reason        TEXT NOT NULL,
    submitted_by  CHAR(36),
    document_url  TEXT,
    submitted_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    approved_by   CHAR(36),
    approved_at   DATETIME,
    status        ENUM('pending','approved','rejected') DEFAULT 'pending',
    FOREIGN KEY (attendance_id) REFERENCES attendance_records(id) ON DELETE CASCADE,
    FOREIGN KEY (submitted_by)  REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (approved_by)   REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- M07: ASSIGNMENTS, QUIZZES & GRADING
-- ============================================================

CREATE TABLE IF NOT EXISTS assignments (
    id                CHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
    class_schedule_id CHAR(36),
    lesson_id         CHAR(36),
    title             VARCHAR(255) NOT NULL,
    description       TEXT,
    instructions      MEDIUMTEXT,
    due_date          DATETIME,
    max_score         DECIMAL(6,2) DEFAULT 100,
    assignment_type   ENUM('homework','project','quiz','assessment','portfolio','challenge') DEFAULT 'homework',
    submission_type   ENUM('text','file_upload','url','code','multiple') DEFAULT 'file_upload',
    is_graded         TINYINT(1) DEFAULT 1,
    is_published      TINYINT(1) DEFAULT 0,
    attachments       JSON,
    rubric            JSON,
    created_by        CHAR(36),
    created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (class_schedule_id) REFERENCES class_schedules(id) ON DELETE SET NULL,
    FOREIGN KEY (lesson_id)         REFERENCES lessons(id)          ON DELETE SET NULL,
    FOREIGN KEY (created_by)        REFERENCES users(id)            ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS assignment_submissions (
    id               CHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
    assignment_id    CHAR(36) NOT NULL,
    student_id       CHAR(36) NOT NULL,
    enrollment_id    CHAR(36),
    content_text     MEDIUMTEXT,
    submission_url   TEXT,
    file_url         TEXT,
    code_content     MEDIUMTEXT,
    additional_files JSON,
    status           ENUM('draft','submitted','graded','resubmitted','late') DEFAULT 'draft',
    attempt_number   TINYINT UNSIGNED DEFAULT 1,
    submitted_at     DATETIME,
    created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id)    REFERENCES users(id),
    FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE SET NULL,
    INDEX idx_student    (student_id, status),
    INDEX idx_assignment (assignment_id, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS assignment_grades (
    id            CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    submission_id CHAR(36)     NOT NULL UNIQUE,
    graded_by     CHAR(36)     NOT NULL,
    score         DECIMAL(6,2),
    max_score     DECIMAL(6,2),
    percentage    DECIMAL(5,2),
    letter_grade  VARCHAR(5),
    feedback      MEDIUMTEXT,
    rubric_scores JSON,
    graded_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
    published_at  DATETIME,
    FOREIGN KEY (submission_id) REFERENCES assignment_submissions(id) ON DELETE CASCADE,
    FOREIGN KEY (graded_by)     REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS quizzes (
    id                 CHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
    lesson_id          CHAR(36),
    class_schedule_id  CHAR(36),
    title              VARCHAR(255) NOT NULL,
    description        TEXT,
    time_limit_minutes SMALLINT UNSIGNED,
    passing_score      DECIMAL(5,2) DEFAULT 60.00,
    max_attempts       TINYINT UNSIGNED DEFAULT 1,
    is_randomized      TINYINT(1) DEFAULT 0,
    show_answers_after ENUM('immediately','after_deadline','never') DEFAULT 'after_deadline',
    is_published       TINYINT(1) DEFAULT 0,
    created_by         CHAR(36),
    created_at         DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at         DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (lesson_id)         REFERENCES lessons(id)          ON DELETE SET NULL,
    FOREIGN KEY (class_schedule_id) REFERENCES class_schedules(id)  ON DELETE SET NULL,
    FOREIGN KEY (created_by)        REFERENCES users(id)             ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS quiz_questions (
    id            CHAR(36)    NOT NULL PRIMARY KEY DEFAULT (UUID()),
    quiz_id       CHAR(36)    NOT NULL,
    question_text MEDIUMTEXT  NOT NULL,
    question_type ENUM('multiple_choice','true_false','short_answer','fill_blank','matching') NOT NULL,
    points        DECIMAL(5,2) DEFAULT 1.00,
    explanation   TEXT,
    image_url     TEXT,
    order_index   SMALLINT UNSIGNED DEFAULT 0,
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS quiz_options (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    question_id CHAR(36)    NOT NULL,
    option_text TEXT        NOT NULL,
    is_correct  TINYINT(1) DEFAULT 0,
    order_index SMALLINT UNSIGNED DEFAULT 0,
    FOREIGN KEY (question_id) REFERENCES quiz_questions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS quiz_attempts (
    id             CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    quiz_id        CHAR(36)     NOT NULL,
    student_id     CHAR(36)     NOT NULL,
    enrollment_id  CHAR(36),
    started_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at   DATETIME,
    score          DECIMAL(6,2),
    percentage     DECIMAL(5,2),
    is_passed      TINYINT(1),
    attempt_number TINYINT UNSIGNED DEFAULT 1,
    FOREIGN KEY (quiz_id)       REFERENCES quizzes(id)     ON DELETE CASCADE,
    FOREIGN KEY (student_id)    REFERENCES users(id),
    FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE SET NULL,
    INDEX idx_student_quiz (student_id, quiz_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS quiz_answers (
    id                 CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    attempt_id         CHAR(36)     NOT NULL,
    question_id        CHAR(36)     NOT NULL,
    selected_option_id INT UNSIGNED,
    text_answer        TEXT,
    is_correct         TINYINT(1),
    points_earned      DECIMAL(5,2) DEFAULT 0,
    FOREIGN KEY (attempt_id)         REFERENCES quiz_attempts(id)  ON DELETE CASCADE,
    FOREIGN KEY (question_id)        REFERENCES quiz_questions(id),
    FOREIGN KEY (selected_option_id) REFERENCES quiz_options(id)   ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- M08: PROGRESS & CERTIFICATES
-- ============================================================

CREATE TABLE IF NOT EXISTS student_progress (
    id                    CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    student_id            CHAR(36)     NOT NULL,
    enrollment_id         CHAR(36)     NOT NULL,
    lesson_id             CHAR(36)     NOT NULL,
    status                ENUM('not_started','in_progress','completed') DEFAULT 'not_started',
    completion_percentage TINYINT UNSIGNED DEFAULT 0,
    time_spent_minutes    INT UNSIGNED DEFAULT 0,
    last_accessed_at      DATETIME,
    completed_at          DATETIME,
    UNIQUE KEY uq_progress (student_id, enrollment_id, lesson_id),
    FOREIGN KEY (student_id)    REFERENCES users(id)       ON DELETE CASCADE,
    FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE,
    FOREIGN KEY (lesson_id)     REFERENCES lessons(id)     ON DELETE CASCADE,
    INDEX idx_enrollment (enrollment_id, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS student_progress_summary (
    id                    CHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
    student_id            CHAR(36) NOT NULL,
    enrollment_id         CHAR(36) NOT NULL UNIQUE,
    course_id             CHAR(36) NOT NULL,
    lessons_completed     SMALLINT UNSIGNED DEFAULT 0,
    total_lessons         SMALLINT UNSIGNED DEFAULT 0,
    completion_percentage TINYINT UNSIGNED DEFAULT 0,
    total_time_minutes    INT UNSIGNED DEFAULT 0,
    last_activity_at      DATETIME,
    updated_at            DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id)    REFERENCES users(id)       ON DELETE CASCADE,
    FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id)     REFERENCES courses(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS certificate_templates (
    id                 INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name               VARCHAR(255) NOT NULL,
    type               ENUM('completion','achievement','participation','excellence','instructor') NOT NULL,
    template_html      MEDIUMTEXT,
    template_url       TEXT,
    template_variables JSON,
    preview_image_url  TEXT,
    is_active          TINYINT(1) DEFAULT 1,
    created_by         CHAR(36),
    created_at         DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at         DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS certificates (
    id                 CHAR(36)    NOT NULL PRIMARY KEY DEFAULT (UUID()),
    certificate_number VARCHAR(50) NOT NULL UNIQUE COMMENT 'ITK-2025-001234',
    student_id         CHAR(36)    NOT NULL,
    course_id          CHAR(36),
    enrollment_id      CHAR(36),
    template_id        INT UNSIGNED,
    title              VARCHAR(255) NOT NULL,
    issue_date         DATE DEFAULT (CURRENT_DATE),
    expiry_date        DATE,
    verification_code  VARCHAR(64)  NOT NULL UNIQUE,
    status             ENUM('pending','issued','revoked') DEFAULT 'pending',
    issued_by          CHAR(36),
    certificate_url    TEXT,
    revoked_at         DATETIME,
    revoke_reason      TEXT,
    created_at         DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at         DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id)   REFERENCES users(id)                  ON DELETE CASCADE,
    FOREIGN KEY (course_id)    REFERENCES courses(id)                 ON DELETE SET NULL,
    FOREIGN KEY (enrollment_id) REFERENCES enrollments(id)            ON DELETE SET NULL,
    FOREIGN KEY (template_id)  REFERENCES certificate_templates(id)   ON DELETE SET NULL,
    FOREIGN KEY (issued_by)    REFERENCES users(id)                   ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- M09: PAYMENTS & INVOICES
-- ============================================================

CREATE TABLE IF NOT EXISTS payment_plans (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name                VARCHAR(100) NOT NULL,
    description         TEXT,
    amount              DECIMAL(10,2) NOT NULL,
    currency            CHAR(3) DEFAULT 'MYR',
    billing_cycle       ENUM('one_time','monthly','quarterly','annually') DEFAULT 'monthly',
    installments        TINYINT UNSIGNED DEFAULT 1,
    discount_percentage DECIMAL(5,2) DEFAULT 0,
    is_active           TINYINT(1) DEFAULT 1,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
    id              CHAR(36)    NOT NULL PRIMARY KEY DEFAULT (UUID()),
    order_number    VARCHAR(30) NOT NULL UNIQUE COMMENT 'ORD-2025-001234',
    student_id      CHAR(36)    NOT NULL,
    parent_id       CHAR(36),
    enrollment_id   CHAR(36),
    payment_plan_id INT UNSIGNED,
    subtotal        DECIMAL(10,2) NOT NULL,
    discount_amount DECIMAL(10,2) DEFAULT 0,
    tax_amount      DECIMAL(10,2) DEFAULT 0,
    total_amount    DECIMAL(10,2) NOT NULL,
    currency        CHAR(3) DEFAULT 'MYR',
    status          ENUM('pending','paid','partial','overdue','refunded','cancelled') DEFAULT 'pending',
    notes           TEXT,
    created_by      CHAR(36),
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id)      REFERENCES users(id)         ON DELETE CASCADE,
    FOREIGN KEY (parent_id)       REFERENCES users(id)         ON DELETE SET NULL,
    FOREIGN KEY (enrollment_id)   REFERENCES enrollments(id)   ON DELETE SET NULL,
    FOREIGN KEY (payment_plan_id) REFERENCES payment_plans(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by)      REFERENCES users(id)         ON DELETE SET NULL,
    INDEX idx_student (student_id, status),
    INDEX idx_status  (status, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS invoices (
    id             CHAR(36)    NOT NULL PRIMARY KEY DEFAULT (UUID()),
    invoice_number VARCHAR(30) NOT NULL UNIQUE COMMENT 'INV-2025-001234',
    order_id       CHAR(36)    NOT NULL,
    issued_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    due_date       DATE,
    amount         DECIMAL(10,2) NOT NULL,
    status         ENUM('draft','sent','paid','overdue','cancelled') DEFAULT 'draft',
    pdf_url        TEXT,
    notes          TEXT,
    sent_at        DATETIME,
    FOREIGN KEY (order_id) REFERENCES orders(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS transactions (
    id                        CHAR(36)    NOT NULL PRIMARY KEY DEFAULT (UUID()),
    order_id                  CHAR(36)    NOT NULL,
    invoice_id                CHAR(36),
    payment_gateway           ENUM('stripe','paypal','fpx','grabpay','manual','cash','bank_transfer','toyyibpay') NOT NULL,
    gateway_transaction_id    VARCHAR(255),
    gateway_payment_intent_id VARCHAR(255),
    amount                    DECIMAL(10,2) NOT NULL,
    currency                  CHAR(3) DEFAULT 'MYR',
    status                    ENUM('pending','success','failed','refunded','chargeback','cancelled') DEFAULT 'pending',
    payment_method_type       VARCHAR(50),
    payment_method_last4      VARCHAR(4),
    payment_method_brand      VARCHAR(30),
    gateway_response          JSON,
    refund_amount             DECIMAL(10,2) DEFAULT 0,
    refunded_at               DATETIME,
    refund_reason             TEXT,
    processed_at              DATETIME,
    created_at                DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id)   REFERENCES orders(id),
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE SET NULL,
    INDEX idx_order   (order_id, status),
    INDEX idx_gateway (payment_gateway, gateway_transaction_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS discount_codes (
    id                 CHAR(36)    NOT NULL PRIMARY KEY DEFAULT (UUID()),
    code               VARCHAR(50) NOT NULL UNIQUE,
    description        TEXT,
    discount_type      ENUM('percentage','fixed') NOT NULL,
    discount_value     DECIMAL(10,2) NOT NULL,
    min_order_amount   DECIMAL(10,2) DEFAULT 0,
    max_uses           INT UNSIGNED,
    used_count         INT UNSIGNED DEFAULT 0,
    applicable_courses JSON COMMENT 'NULL = all courses, or array of course UUIDs',
    valid_from         DATETIME,
    valid_until        DATETIME,
    is_active          TINYINT(1) DEFAULT 1,
    created_by         CHAR(36),
    created_at         DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS discount_code_usages (
    id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    discount_code_id CHAR(36)      NOT NULL,
    order_id         CHAR(36)      NOT NULL,
    student_id       CHAR(36)      NOT NULL,
    discount_applied DECIMAL(10,2),
    used_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (discount_code_id) REFERENCES discount_codes(id),
    FOREIGN KEY (order_id)         REFERENCES orders(id),
    FOREIGN KEY (student_id)       REFERENCES users(id)
) ENGINE=InnoDB;

-- ============================================================
-- M10: EVENTS & WORKSHOPS
-- ============================================================

CREATE TABLE IF NOT EXISTS event_categories (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    slug        VARCHAR(100) NOT NULL UNIQUE,
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    icon        VARCHAR(20),
    sort_order  SMALLINT DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS events (
    id                CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    slug              VARCHAR(200) NOT NULL UNIQUE,
    title             VARCHAR(255) NOT NULL,
    description       MEDIUMTEXT,
    event_type        ENUM('competition','bootcamp','workshop','fair','corporate','csr','webinar','free_trial','other') DEFAULT 'workshop',
    category_id       INT UNSIGNED,
    event_date        DATE NOT NULL,
    end_date          DATE,
    start_time        TIME,
    end_time          TIME,
    venue_name        VARCHAR(255),
    venue_address     TEXT,
    location_id       CHAR(36),
    is_online         TINYINT(1) DEFAULT 0,
    online_url        TEXT,
    banner_url        TEXT,
    registration_link TEXT,
    registration_type ENUM('internal','external','whatsapp','none') DEFAULT 'external',
    capacity          SMALLINT UNSIGNED,
    registered_count  SMALLINT UNSIGNED DEFAULT 0,
    is_featured       TINYINT(1) DEFAULT 0,
    is_free           TINYINT(1) DEFAULT 1,
    price             DECIMAL(10,2) DEFAULT 0,
    target_age_group  VARCHAR(100),
    status            ENUM('draft','published','unpublished','cancelled','completed') DEFAULT 'draft',
    meta_title        VARCHAR(255),
    meta_description  TEXT,
    created_by        CHAR(36),
    deleted_at        DATETIME,
    created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES event_categories(id) ON DELETE SET NULL,
    FOREIGN KEY (location_id) REFERENCES locations(id)        ON DELETE SET NULL,
    FOREIGN KEY (created_by)  REFERENCES users(id)            ON DELETE SET NULL,
    INDEX idx_date     (event_date, status),
    INDEX idx_featured (is_featured, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS event_gallery_images (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    event_id   CHAR(36) NOT NULL,
    image_url  TEXT     NOT NULL,
    caption    VARCHAR(255),
    sort_order SMALLINT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS event_registrations (
    id                CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    event_id          CHAR(36)     NOT NULL,
    student_id        CHAR(36),
    parent_id         CHAR(36),
    registrant_name   VARCHAR(255),
    registrant_email  VARCHAR(255),
    registrant_phone  VARCHAR(30),
    num_participants  TINYINT UNSIGNED DEFAULT 1,
    status            ENUM('registered','attended','cancelled','waitlisted','no_show') DEFAULT 'registered',
    check_in_qr       VARCHAR(100) UNIQUE,
    transaction_id    CHAR(36),
    notes             TEXT,
    registered_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (event_id)       REFERENCES events(id)       ON DELETE CASCADE,
    FOREIGN KEY (student_id)     REFERENCES users(id)        ON DELETE SET NULL,
    FOREIGN KEY (parent_id)      REFERENCES users(id)        ON DELETE SET NULL,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- M11: CMS — BLOG & MEDIA LIBRARY
-- ============================================================

CREATE TABLE IF NOT EXISTS blog_categories (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    slug        VARCHAR(100) NOT NULL UNIQUE,
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    parent_id   INT UNSIGNED,
    sort_order  SMALLINT DEFAULT 0,
    FOREIGN KEY (parent_id) REFERENCES blog_categories(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS blog_tags (
    id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS blog_posts (
    id                 CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    slug               VARCHAR(255) NOT NULL UNIQUE,
    title              VARCHAR(255) NOT NULL,
    content            MEDIUMTEXT   NOT NULL,
    excerpt            TEXT,
    category_id        INT UNSIGNED,
    featured_image_url TEXT,
    author_id          CHAR(36),
    status             ENUM('draft','scheduled','published','archived') DEFAULT 'draft',
    published_at       DATETIME,
    scheduled_at       DATETIME,
    views_count        INT UNSIGNED DEFAULT 0,
    reading_time_min   TINYINT UNSIGNED,
    meta_title         VARCHAR(255),
    meta_description   TEXT,
    og_image_url       TEXT,
    is_featured        TINYINT(1) DEFAULT 0,
    allow_comments     TINYINT(1) DEFAULT 1,
    deleted_at         DATETIME,
    created_at         DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at         DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES blog_categories(id) ON DELETE SET NULL,
    FOREIGN KEY (author_id)   REFERENCES users(id)           ON DELETE SET NULL,
    INDEX idx_slug     (slug),
    INDEX idx_status   (status, published_at),
    INDEX idx_category (category_id, status),
    FULLTEXT idx_fts   (title, excerpt)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS blog_post_tags (
    post_id CHAR(36)     NOT NULL,
    tag_id  INT UNSIGNED NOT NULL,
    PRIMARY KEY (post_id, tag_id),
    FOREIGN KEY (post_id) REFERENCES blog_posts(id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id)  REFERENCES blog_tags(id)  ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS blog_comments (
    id           CHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
    post_id      CHAR(36) NOT NULL,
    parent_id    CHAR(36),
    author_id    CHAR(36),
    author_name  VARCHAR(255),
    author_email VARCHAR(255),
    content      TEXT NOT NULL,
    status       ENUM('pending','approved','spam','deleted') DEFAULT 'pending',
    ip_address   VARCHAR(45),
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (post_id)   REFERENCES blog_posts(id)    ON DELETE CASCADE,
    FOREIGN KEY (parent_id) REFERENCES blog_comments(id) ON DELETE SET NULL,
    FOREIGN KEY (author_id) REFERENCES users(id)         ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS media_folders (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(255) NOT NULL,
    slug       VARCHAR(255) NOT NULL,
    parent_id  INT UNSIGNED,
    path       TEXT,
    created_by CHAR(36),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id)  REFERENCES media_folders(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id)         ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS media_files (
    id               CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    file_name        VARCHAR(255) NOT NULL,
    original_name    VARCHAR(255),
    file_url         TEXT NOT NULL,
    thumbnail_url    TEXT,
    file_type        ENUM('image','video','document','audio','other') NOT NULL,
    mime_type        VARCHAR(100),
    file_size_bytes  BIGINT UNSIGNED,
    width            INT UNSIGNED,
    height           INT UNSIGNED,
    duration_seconds INT UNSIGNED,
    folder_id        INT UNSIGNED,
    alt_text         VARCHAR(500),
    caption          TEXT,
    tags             JSON,
    is_public        TINYINT(1) DEFAULT 1,
    storage_provider ENUM('local','s3','cloudinary','gcs','r2') DEFAULT 's3',
    storage_key      TEXT,
    uploaded_by      CHAR(36),
    deleted_at       DATETIME,
    created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (folder_id)    REFERENCES media_folders(id) ON DELETE SET NULL,
    FOREIGN KEY (uploaded_by)  REFERENCES users(id)         ON DELETE SET NULL,
    INDEX idx_folder (folder_id),
    INDEX idx_type   (file_type)
) ENGINE=InnoDB;

-- ============================================================
-- M12: CRM — LEADS, CONTACTS & FRANCHISE
-- ============================================================

CREATE TABLE IF NOT EXISTS contact_submissions (
    id             CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    name           VARCHAR(100) NOT NULL,
    email          VARCHAR(255) NOT NULL,
    phone          VARCHAR(30),
    course_interest VARCHAR(255),
    message        TEXT NOT NULL,
    source_page    ENUM('contact_page','course_page','home','event','franchise','other') DEFAULT 'contact_page',
    status         ENUM('new','read','responded','spam','converted') DEFAULT 'new',
    assigned_to    CHAR(36),
    responded_by   CHAR(36),
    responded_at   DATETIME,
    internal_notes TEXT,
    submitted_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assigned_to)  REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (responded_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_status (status, submitted_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS leads (
    id                      CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    contact_submission_id   CHAR(36),
    first_name              VARCHAR(100),
    last_name               VARCHAR(100),
    email                   VARCHAR(255),
    phone                   VARCHAR(30),
    child_age               TINYINT UNSIGNED,
    course_interest_id      CHAR(36),
    location_preference_id  CHAR(36),
    lead_source             ENUM('website','referral','social','google_ads','whatsapp','walk_in','event','other') DEFAULT 'website',
    lead_status             ENUM('new','contacted','qualified','interested','enrolled','lost','nurturing') DEFAULT 'new',
    lead_score              TINYINT UNSIGNED DEFAULT 0,
    assigned_to             CHAR(36),
    tags                    JSON,
    expected_enroll_date    DATE,
    last_contacted_at       DATETIME,
    next_follow_up_at       DATETIME,
    converted_at            DATETIME,
    converted_enrollment_id CHAR(36),
    lost_reason             TEXT,
    created_at              DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at              DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (contact_submission_id)   REFERENCES contact_submissions(id) ON DELETE SET NULL,
    FOREIGN KEY (course_interest_id)      REFERENCES courses(id)             ON DELETE SET NULL,
    FOREIGN KEY (location_preference_id)  REFERENCES locations(id)           ON DELETE SET NULL,
    FOREIGN KEY (assigned_to)             REFERENCES users(id)               ON DELETE SET NULL,
    FOREIGN KEY (converted_enrollment_id) REFERENCES enrollments(id)         ON DELETE SET NULL,
    INDEX idx_status    (lead_status, assigned_to),
    INDEX idx_followup  (next_follow_up_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lead_activities (
    id            CHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
    lead_id       CHAR(36) NOT NULL,
    activity_type ENUM('call','email','whatsapp','meeting','note','status_change','task') NOT NULL,
    description   TEXT,
    outcome       TEXT,
    next_action   TEXT,
    next_action_date DATE,
    performed_by  CHAR(36),
    performed_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lead_id)      REFERENCES leads(id) ON DELETE CASCADE,
    FOREIGN KEY (performed_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_lead (lead_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS franchise_enquiries (
    id                  CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    name                VARCHAR(255) NOT NULL,
    email               VARCHAR(255) NOT NULL,
    phone               VARCHAR(30)  NOT NULL,
    city                VARCHAR(100),
    country             VARCHAR(100) DEFAULT 'Malaysia',
    investment_budget   VARCHAR(100),
    business_background TEXT,
    motivation          TEXT,
    status              ENUM('new','contacted','interested','application_sent','approved','rejected','on_hold') DEFAULT 'new',
    assigned_to         CHAR(36),
    internal_notes      TEXT,
    submitted_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    followed_up_at      DATETIME,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS franchises (
    id                   CHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
    location_id          CHAR(36) NOT NULL UNIQUE,
    franchisee_id        CHAR(36) NOT NULL,
    enquiry_id           CHAR(36),
    agreement_start_date DATE NOT NULL,
    agreement_end_date   DATE,
    territory            VARCHAR(255),
    royalty_percentage   DECIMAL(5,2),
    contract_url         TEXT,
    status               ENUM('active','expired','terminated','pending') DEFAULT 'active',
    created_at           DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at           DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (location_id)   REFERENCES locations(id)          ON DELETE RESTRICT,
    FOREIGN KEY (franchisee_id) REFERENCES users(id),
    FOREIGN KEY (enquiry_id)    REFERENCES franchise_enquiries(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id                CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    email             VARCHAR(255) NOT NULL UNIQUE,
    first_name        VARCHAR(100),
    last_name         VARCHAR(100),
    phone             VARCHAR(30),
    status            ENUM('active','unsubscribed','bounced','complained') DEFAULT 'active',
    source            ENUM('website','import','admin','event') DEFAULT 'website',
    tags              JSON,
    subscribed_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
    unsubscribed_at   DATETIME,
    unsubscribe_token VARCHAR(64) UNIQUE,
    INDEX idx_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS email_campaigns (
    id               CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    name             VARCHAR(255) NOT NULL,
    subject          VARCHAR(500),
    preview_text     VARCHAR(255),
    content_html     MEDIUMTEXT,
    content_text     MEDIUMTEXT,
    status           ENUM('draft','scheduled','sending','sent','paused','cancelled') DEFAULT 'draft',
    scheduled_at     DATETIME,
    sent_at          DATETIME,
    recipient_count  INT UNSIGNED DEFAULT 0,
    open_count       INT UNSIGNED DEFAULT 0,
    click_count      INT UNSIGNED DEFAULT 0,
    unsubscribe_count INT UNSIGNED DEFAULT 0,
    created_by       CHAR(36),
    created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS email_campaign_recipients (
    id            CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    campaign_id   CHAR(36)     NOT NULL,
    subscriber_id CHAR(36),
    email         VARCHAR(255),
    status        ENUM('pending','sent','opened','clicked','bounced','unsubscribed','failed') DEFAULT 'pending',
    sent_at       DATETIME,
    opened_at     DATETIME,
    clicked_at    DATETIME,
    FOREIGN KEY (campaign_id)   REFERENCES email_campaigns(id)        ON DELETE CASCADE,
    FOREIGN KEY (subscriber_id) REFERENCES newsletter_subscribers(id) ON DELETE SET NULL,
    INDEX idx_campaign (campaign_id, status)
) ENGINE=InnoDB;

-- ============================================================
-- M13: COMMUNITY & GAMIFICATION
-- ============================================================

CREATE TABLE IF NOT EXISTS forum_categories (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    slug          VARCHAR(100) NOT NULL UNIQUE,
    name          VARCHAR(100) NOT NULL,
    description   TEXT,
    icon          VARCHAR(20),
    sort_order    SMALLINT DEFAULT 0,
    is_restricted TINYINT(1) DEFAULT 0,
    parent_id     INT UNSIGNED,
    course_id     CHAR(36),
    FOREIGN KEY (parent_id) REFERENCES forum_categories(id) ON DELETE SET NULL,
    FOREIGN KEY (course_id) REFERENCES courses(id)          ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS forum_threads (
    id            CHAR(36)    NOT NULL PRIMARY KEY DEFAULT (UUID()),
    category_id   INT UNSIGNED NOT NULL,
    author_id     CHAR(36)    NOT NULL,
    title         VARCHAR(500) NOT NULL,
    is_pinned     TINYINT(1) DEFAULT 0,
    is_locked     TINYINT(1) DEFAULT 0,
    is_solved     TINYINT(1) DEFAULT 0,
    views_count   INT UNSIGNED DEFAULT 0,
    replies_count INT UNSIGNED DEFAULT 0,
    last_reply_at DATETIME,
    deleted_at    DATETIME,
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES forum_categories(id),
    FOREIGN KEY (author_id)   REFERENCES users(id),
    INDEX idx_category (category_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS forum_posts (
    id             CHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
    thread_id      CHAR(36) NOT NULL,
    author_id      CHAR(36) NOT NULL,
    parent_post_id CHAR(36),
    content        MEDIUMTEXT NOT NULL,
    is_solution    TINYINT(1) DEFAULT 0,
    likes_count    INT UNSIGNED DEFAULT 0,
    deleted_at     DATETIME,
    created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (thread_id)      REFERENCES forum_threads(id) ON DELETE CASCADE,
    FOREIGN KEY (author_id)      REFERENCES users(id),
    FOREIGN KEY (parent_post_id) REFERENCES forum_posts(id)   ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS forum_post_likes (
    post_id    CHAR(36) NOT NULL,
    user_id    CHAR(36) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (post_id, user_id),
    FOREIGN KEY (post_id) REFERENCES forum_posts(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS student_projects (
    id             CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    student_id     CHAR(36)     NOT NULL,
    course_id      CHAR(36),
    assignment_id  CHAR(36),
    title          VARCHAR(255) NOT NULL,
    description    TEXT,
    project_type   ENUM('game','app','website','animation','robot','ai','other') DEFAULT 'other',
    technologies   JSON,
    project_url    TEXT,
    repository_url TEXT,
    demo_video_url TEXT,
    thumbnail_url  TEXT,
    status         ENUM('draft','submitted','published','featured') DEFAULT 'draft',
    is_public      TINYINT(1) DEFAULT 0,
    is_featured    TINYINT(1) DEFAULT 0,
    views_count    INT UNSIGNED DEFAULT 0,
    likes_count    INT UNSIGNED DEFAULT 0,
    published_at   DATETIME,
    created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id)    REFERENCES users(id)        ON DELETE CASCADE,
    FOREIGN KEY (course_id)     REFERENCES courses(id)      ON DELETE SET NULL,
    FOREIGN KEY (assignment_id) REFERENCES assignments(id)  ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS project_images (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    project_id CHAR(36) NOT NULL,
    image_url  TEXT NOT NULL,
    caption    VARCHAR(255),
    sort_order SMALLINT DEFAULT 0,
    FOREIGN KEY (project_id) REFERENCES student_projects(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS project_likes (
    project_id CHAR(36) NOT NULL,
    user_id    CHAR(36) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (project_id, user_id),
    FOREIGN KEY (project_id) REFERENCES student_projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id)    REFERENCES users(id)             ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS point_types (
    id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name         VARCHAR(100) NOT NULL UNIQUE,
    description  TEXT,
    points_value SMALLINT NOT NULL DEFAULT 10,
    is_active    TINYINT(1) DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS student_points (
    id             CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    student_id     CHAR(36)     NOT NULL,
    point_type_id  INT UNSIGNED NOT NULL,
    points_earned  SMALLINT     NOT NULL,
    reference_type VARCHAR(50),
    reference_id   CHAR(36),
    description    TEXT,
    expires_at     DATETIME,
    earned_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id)    REFERENCES users(id)       ON DELETE CASCADE,
    FOREIGN KEY (point_type_id) REFERENCES point_types(id),
    INDEX idx_student (student_id, earned_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS badges (
    id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    slug         VARCHAR(100) NOT NULL UNIQUE,
    name         VARCHAR(100) NOT NULL,
    description  TEXT,
    image_url    TEXT,
    badge_type   ENUM('achievement','completion','skill','participation','milestone','special') DEFAULT 'achievement',
    criteria     JSON,
    points_value SMALLINT DEFAULT 0,
    is_active    TINYINT(1) DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS student_badges (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_id  CHAR(36)     NOT NULL,
    badge_id    INT UNSIGNED NOT NULL,
    earned_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    context     JSON,
    is_featured TINYINT(1) DEFAULT 0,
    UNIQUE KEY uq_student_badge (student_id, badge_id),
    FOREIGN KEY (student_id) REFERENCES users(id)  ON DELETE CASCADE,
    FOREIGN KEY (badge_id)   REFERENCES badges(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS achievements (
    id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    slug              VARCHAR(100) NOT NULL UNIQUE,
    title             VARCHAR(255) NOT NULL,
    description       TEXT,
    icon_url          TEXT,
    category          VARCHAR(50),
    required_criteria JSON,
    points_reward     SMALLINT DEFAULT 0,
    badge_id          INT UNSIGNED,
    FOREIGN KEY (badge_id) REFERENCES badges(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS student_achievements (
    id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_id     CHAR(36)     NOT NULL,
    achievement_id INT UNSIGNED NOT NULL,
    completed_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    progress_data  JSON,
    UNIQUE KEY uq_student_achievement (student_id, achievement_id),
    FOREIGN KEY (student_id)     REFERENCES users(id)        ON DELETE CASCADE,
    FOREIGN KEY (achievement_id) REFERENCES achievements(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS leaderboards (
    id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    period_type  ENUM('weekly','monthly','all_time','course') NOT NULL,
    period_start DATE,
    period_end   DATE,
    course_id    CHAR(36),
    updated_at   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS leaderboard_entries (
    id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    leaderboard_id INT UNSIGNED NOT NULL,
    student_id     CHAR(36)     NOT NULL,
    rank_position  SMALLINT UNSIGNED NOT NULL,
    total_points   INT UNSIGNED NOT NULL,
    updated_at     DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_board_student (leaderboard_id, student_id),
    FOREIGN KEY (leaderboard_id) REFERENCES leaderboards(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id)     REFERENCES users(id)
) ENGINE=InnoDB;

-- ============================================================
-- M14: NOTIFICATIONS & ANNOUNCEMENTS
-- ============================================================

CREATE TABLE IF NOT EXISTS notification_templates (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(100) NOT NULL UNIQUE COMMENT 'enrollment_confirmed, assignment_due',
    title      VARCHAR(255),
    channel    ENUM('email','sms','push','in_app','whatsapp') NOT NULL,
    subject    VARCHAR(500),
    body_text  MEDIUMTEXT NOT NULL,
    body_html  MEDIUMTEXT,
    variables  JSON COMMENT '["student_name","course_name","date"]',
    is_active  TINYINT(1) DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
    id            CHAR(36) NOT NULL PRIMARY KEY DEFAULT (UUID()),
    recipient_id  CHAR(36) NOT NULL,
    template_id   INT UNSIGNED,
    channel       ENUM('email','sms','push','in_app','whatsapp') NOT NULL,
    title         VARCHAR(500),
    body          TEXT,
    data          JSON,
    status        ENUM('pending','sent','delivered','read','failed') DEFAULT 'pending',
    sent_at       DATETIME,
    delivered_at  DATETIME,
    read_at       DATETIME,
    failed_reason TEXT,
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (recipient_id) REFERENCES users(id)                  ON DELETE CASCADE,
    FOREIGN KEY (template_id)  REFERENCES notification_templates(id) ON DELETE SET NULL,
    INDEX idx_recipient (recipient_id, status, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notification_preferences (
    user_id           CHAR(36)    NOT NULL,
    notification_type VARCHAR(100) NOT NULL,
    channel           ENUM('email','sms','push','in_app','whatsapp') NOT NULL,
    is_enabled        TINYINT(1) DEFAULT 1,
    updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, notification_type, channel),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS announcements (
    id              CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    title           VARCHAR(255) NOT NULL,
    content         TEXT NOT NULL,
    type            ENUM('info','warning','success','urgent') DEFAULT 'info',
    target_roles    JSON COMMENT '["student","parent"] or NULL = all',
    target_location_ids JSON,
    starts_at       DATETIME,
    ends_at         DATETIME,
    is_active       TINYINT(1) DEFAULT 1,
    created_by      CHAR(36),
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- M15: ANALYTICS & AUDIT
-- ============================================================

CREATE TABLE IF NOT EXISTS page_views (
    id           CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    session_id   VARCHAR(64),
    user_id      CHAR(36),
    page_path    VARCHAR(500) NOT NULL,
    page_title   VARCHAR(255),
    referrer     TEXT,
    utm_source   VARCHAR(100),
    utm_medium   VARCHAR(100),
    utm_campaign VARCHAR(100),
    utm_content  VARCHAR(100),
    utm_term     VARCHAR(100),
    device_type  ENUM('desktop','tablet','mobile','unknown') DEFAULT 'unknown',
    browser      VARCHAR(100),
    country_code VARCHAR(5),
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_date (created_at),
    INDEX idx_path (page_path(200), created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS analytics_daily_summary (
    id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    summary_date      DATE NOT NULL UNIQUE,
    total_visitors    INT UNSIGNED DEFAULT 0,
    unique_visitors   INT UNSIGNED DEFAULT 0,
    total_page_views  INT UNSIGNED DEFAULT 0,
    new_enrollments   INT UNSIGNED DEFAULT 0,
    new_leads         INT UNSIGNED DEFAULT 0,
    new_registrations INT UNSIGNED DEFAULT 0,
    revenue_myr       DECIMAL(12,2) DEFAULT 0,
    updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_date (summary_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS course_analytics (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    course_id   CHAR(36)     NOT NULL,
    stat_date   DATE         NOT NULL,
    page_views  INT UNSIGNED DEFAULT 0,
    enrollments INT UNSIGNED DEFAULT 0,
    completions INT UNSIGNED DEFAULT 0,
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_course_date (course_id, stat_date),
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS audit_logs (
    id          CHAR(36)     NOT NULL PRIMARY KEY DEFAULT (UUID()),
    user_id     CHAR(36),
    action      VARCHAR(100) NOT NULL COMMENT 'course.created, payment.refunded',
    entity_type VARCHAR(100) COMMENT 'Course, User, Payment',
    entity_id   CHAR(36),
    old_values  JSON,
    new_values  JSON,
    ip_address  VARCHAR(45),
    user_agent  TEXT,
    request_id  VARCHAR(64),
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user   (user_id, created_at),
    INDEX idx_entity (entity_type, entity_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS system_settings (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `key`       VARCHAR(200) NOT NULL UNIQUE,
    value       TEXT,
    type        ENUM('string','integer','boolean','json','text') DEFAULT 'string',
    category    VARCHAR(50) COMMENT 'general, payment, email, sms',
    description TEXT,
    is_public   TINYINT(1) DEFAULT 0,
    updated_by  CHAR(36),
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- SEED: Default Roles
-- ============================================================

INSERT IGNORE INTO roles (name, display_name, description, is_system) VALUES
('super_admin', 'Super Admin',  'Full unrestricted system access', 1),
('admin',       'Admin',        'Day-to-day management', 1),
('instructor',  'Instructor',   'Manage own classes and grade students', 1),
('staff',       'Staff',        'Front-desk: enrollments, attendance, leads', 1),
('parent',      'Parent',       'View child progress and pay invoices', 1),
('student',     'Student',      'Access courses and submit work', 1);

-- ============================================================
-- SEED: Default Course Categories
-- ============================================================

INSERT IGNORE INTO course_categories (slug, name, sort_order) VALUES
('coding',           'Coding',           1),
('steam',            'STEAM',            2),
('innovation',       'Innovation',       3),
('digital-literacy', 'Digital Literacy', 4),
('islamic',          'Islamic Program',  5);

-- ============================================================
-- SEED: Default System Settings
-- ============================================================

INSERT IGNORE INTO system_settings (`key`, value, type, category, description, is_public) VALUES
('site.name',             'iTrainKids',        'string',  'general', 'Website name',                1),
('site.tagline',          'Code the Future',   'string',  'general', 'Site tagline',                1),
('site.currency',         'MYR',               'string',  'payment', 'Default currency',            1),
('site.timezone',         'Asia/Kuala_Lumpur', 'string',  'general', 'Default timezone',            0),
('enrollment.trial_days', '7',                 'integer', 'general', 'Free trial period in days',   0),
('payment.tax_rate',      '0',                 'string',  'payment', 'Tax rate percentage',         0);

-- ============================================================
-- END OF SCHEMA
-- ============================================================
