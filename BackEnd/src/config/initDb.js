const db     = require('./db');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

// Helper — run DDL statements that have no bind params
const q = (sql) => db.query(sql);

async function init() {
  // ── M01: Auth & Users ─────────────────────────────────────────
  await q(`
    CREATE TABLE IF NOT EXISTS roles (
      id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name         VARCHAR(50)  NOT NULL UNIQUE,
      display_name VARCHAR(100) NOT NULL,
      description  TEXT,
      is_system    TINYINT(1)   DEFAULT 0,
      created_at   DATETIME     DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  await q(`
    CREATE TABLE IF NOT EXISTS users (
      id             CHAR(36)     NOT NULL PRIMARY KEY,
      email          VARCHAR(255) NOT NULL UNIQUE,
      password_hash  VARCHAR(255),
      first_name     VARCHAR(100) NOT NULL,
      last_name      VARCHAR(100) NOT NULL,
      phone          VARCHAR(30),
      avatar_url     TEXT,
      status         ENUM('active','inactive','suspended','pending_verification') DEFAULT 'active',
      last_login_at  DATETIME,
      login_attempts TINYINT UNSIGNED DEFAULT 0,
      locked_until   DATETIME,
      deleted_at     DATETIME,
      created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at     DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_email  (email),
      INDEX idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  await q(`
    CREATE TABLE IF NOT EXISTS user_roles (
      user_id     CHAR(36)     NOT NULL,
      role_id     INT UNSIGNED NOT NULL,
      assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, role_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  await q(`
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id          CHAR(36)     NOT NULL PRIMARY KEY,
      user_id     CHAR(36)     NOT NULL,
      token_hash  VARCHAR(255) NOT NULL UNIQUE,
      ip_address  VARCHAR(45),
      expires_at  DATETIME NOT NULL,
      revoked_at  DATETIME,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_user_token (user_id, revoked_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  await q(`
    CREATE TABLE IF NOT EXISTS password_resets (
      id          CHAR(36)     NOT NULL PRIMARY KEY,
      user_id     CHAR(36)     NOT NULL,
      token_hash  VARCHAR(255) NOT NULL UNIQUE,
      expires_at  DATETIME NOT NULL,
      used_at     DATETIME,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_user (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // ── M02: Contact & Newsletter ──────────────────────────────────
  await q(`
    CREATE TABLE IF NOT EXISTS contact_submissions (
      id              CHAR(36)     NOT NULL PRIMARY KEY,
      name            VARCHAR(100) NOT NULL,
      email           VARCHAR(255) NOT NULL,
      phone           VARCHAR(30),
      course_interest VARCHAR(255),
      message         TEXT NOT NULL,
      source_page     VARCHAR(50)  DEFAULT 'contact_page',
      status          ENUM('new','read','responded','spam','converted') DEFAULT 'new',
      assigned_to     CHAR(36),
      responded_by    CHAR(36),
      responded_at    DATETIME,
      internal_notes  TEXT,
      submitted_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_status (status, submitted_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // Patch existing contact_submissions tables that pre-date responded_by / responded_at
  await Promise.all([
    db.query(`ALTER TABLE contact_submissions ADD COLUMN responded_by CHAR(36) AFTER assigned_to`).catch(() => {}),
    db.query(`ALTER TABLE contact_submissions ADD COLUMN responded_at DATETIME AFTER responded_by`).catch(() => {}),
  ]);

  await q(`
    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id               CHAR(36)     NOT NULL PRIMARY KEY,
      email            VARCHAR(255) NOT NULL UNIQUE,
      first_name       VARCHAR(100),
      status           ENUM('active','unsubscribed','bounced') DEFAULT 'active',
      source           VARCHAR(50)  DEFAULT 'website',
      subscribed_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
      unsubscribed_at  DATETIME,
      INDEX idx_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // ── M03: Locations ─────────────────────────────────────────────
  await q(`
    CREATE TABLE IF NOT EXISTS locations (
      id              CHAR(36)     NOT NULL PRIMARY KEY,
      slug            VARCHAR(100) NOT NULL UNIQUE,
      name            VARCHAR(255) NOT NULL,
      type            VARCHAR(50)  DEFAULT 'branch',
      country         VARCHAR(100),
      state_province  VARCHAR(100),
      city            VARCHAR(100),
      address_line1   VARCHAR(255),
      phone           VARCHAR(30),
      email           VARCHAR(255),
      whatsapp_number VARCHAR(30),
      operating_hours TEXT,
      timezone        VARCHAR(60)  DEFAULT 'Asia/Kuala_Lumpur',
      maps_url        TEXT,
      is_active       TINYINT(1)   DEFAULT 1,
      sort_order      SMALLINT     DEFAULT 0,
      created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // ── M04: Courses ───────────────────────────────────────────────
  await q(`
    CREATE TABLE IF NOT EXISTS course_categories (
      id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      slug        VARCHAR(100) NOT NULL UNIQUE,
      name        VARCHAR(100) NOT NULL,
      description TEXT,
      icon        VARCHAR(20),
      sort_order  SMALLINT     DEFAULT 0,
      is_active   TINYINT(1)   DEFAULT 1
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  await q(`
    CREATE TABLE IF NOT EXISTS courses (
      id               CHAR(36)     NOT NULL PRIMARY KEY,
      slug             VARCHAR(150) NOT NULL UNIQUE,
      title            VARCHAR(255) NOT NULL,
      subtitle         TEXT,
      description      TEXT,
      category_id      INT UNSIGNED,
      age_min          TINYINT UNSIGNED,
      age_max          TINYINT UNSIGNED,
      total_modules    TINYINT UNSIGNED,
      total_hours      SMALLINT UNSIGNED,
      rating           DECIMAL(3,2) DEFAULT 0.00,
      review_count     INT UNSIGNED DEFAULT 0,
      enrolled_count   INT UNSIGNED DEFAULT 0,
      color_hex        VARCHAR(7),
      icon             VARCHAR(20),
      is_contact_only  TINYINT(1) DEFAULT 0,
      primary_language VARCHAR(50) DEFAULT 'English',
      is_featured      TINYINT(1) DEFAULT 0,
      is_active        TINYINT(1) DEFAULT 1,
      is_islamic       TINYINT(1) DEFAULT 0,
      thumbnail_url    TEXT,
      sort_order       SMALLINT DEFAULT 0,
      deleted_at       DATETIME,
      created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES course_categories(id) ON DELETE SET NULL,
      INDEX idx_category (category_id, is_active)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // ── M05: Events ────────────────────────────────────────────────
  await q(`
    CREATE TABLE IF NOT EXISTS events (
      id                CHAR(36)     NOT NULL PRIMARY KEY,
      slug              VARCHAR(200) NOT NULL UNIQUE,
      title             VARCHAR(255) NOT NULL,
      description       MEDIUMTEXT,
      event_type        VARCHAR(50)  DEFAULT 'workshop',
      event_date        DATE NOT NULL,
      end_date          DATE,
      start_time        VARCHAR(10),
      end_time          VARCHAR(10),
      venue_name        VARCHAR(255),
      banner_url        TEXT,
      registration_link TEXT,
      registration_type VARCHAR(50)  DEFAULT 'external',
      capacity          SMALLINT UNSIGNED DEFAULT 0,
      registered_count  SMALLINT UNSIGNED DEFAULT 0,
      is_featured       TINYINT(1)   DEFAULT 0,
      is_free           TINYINT(1)   DEFAULT 1,
      status            ENUM('draft','published','unpublished','cancelled','completed') DEFAULT 'draft',
      created_by        CHAR(36),
      deleted_at        DATETIME,
      created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_date     (event_date, status),
      INDEX idx_featured (is_featured, status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  await q(`
    CREATE TABLE IF NOT EXISTS event_gallery_images (
      id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      event_id   CHAR(36)  NOT NULL,
      image_url  TEXT      NOT NULL,
      caption    VARCHAR(255),
      sort_order SMALLINT  DEFAULT 0,
      created_at DATETIME  DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  await q(`
    CREATE TABLE IF NOT EXISTS event_attachments (
      id              CHAR(36)     NOT NULL PRIMARY KEY,
      event_id        CHAR(36)     NOT NULL,
      file_name       VARCHAR(255) NOT NULL,
      original_name   VARCHAR(255) NOT NULL,
      file_url        TEXT         NOT NULL,
      file_type       VARCHAR(50)  NOT NULL,
      mime_type       VARCHAR(100) NOT NULL,
      file_size_bytes INT UNSIGNED DEFAULT 0,
      uploaded_by     CHAR(36),
      created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (event_id)    REFERENCES events(id) ON DELETE CASCADE,
      FOREIGN KEY (uploaded_by) REFERENCES users(id)  ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // ── M06: Blog / CMS ────────────────────────────────────────────
  await q(`
    CREATE TABLE IF NOT EXISTS blog_categories (
      id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      slug       VARCHAR(100) NOT NULL UNIQUE,
      name       VARCHAR(100) NOT NULL,
      sort_order SMALLINT DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  await q(`
    CREATE TABLE IF NOT EXISTS blog_posts (
      id                 CHAR(36)     NOT NULL PRIMARY KEY,
      slug               VARCHAR(255) NOT NULL UNIQUE,
      title              VARCHAR(255) NOT NULL,
      content            MEDIUMTEXT   NOT NULL,
      excerpt            TEXT,
      category           VARCHAR(100),
      featured_image_url TEXT,
      author_id          CHAR(36),
      author_name        VARCHAR(255),
      status             ENUM('draft','scheduled','published','archived') DEFAULT 'draft',
      published_at       DATETIME,
      scheduled_at       DATETIME,
      views_count        INT UNSIGNED DEFAULT 0,
      meta_title         VARCHAR(255),
      meta_description   TEXT,
      is_featured        TINYINT(1)   DEFAULT 0,
      deleted_at         DATETIME,
      created_at         DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at         DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_slug   (slug),
      INDEX idx_status (status, published_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  await q(`
    CREATE TABLE IF NOT EXISTS blog_post_tags (
      post_id CHAR(36)     NOT NULL,
      tag     VARCHAR(100) NOT NULL,
      PRIMARY KEY (post_id, tag),
      FOREIGN KEY (post_id) REFERENCES blog_posts(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // ── M07: Media Library ─────────────────────────────────────────
  await q(`
    CREATE TABLE IF NOT EXISTS media_folders (
      id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name       VARCHAR(255) NOT NULL,
      slug       VARCHAR(255) NOT NULL UNIQUE,
      parent_id  INT UNSIGNED,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (parent_id) REFERENCES media_folders(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  await q(`
    CREATE TABLE IF NOT EXISTS media_files (
      id              CHAR(36)     NOT NULL PRIMARY KEY,
      file_name       VARCHAR(255) NOT NULL,
      original_name   VARCHAR(255),
      file_url        TEXT         NOT NULL,
      file_type       ENUM('image','video','pdf','document','other') NOT NULL,
      mime_type       VARCHAR(100),
      file_size_bytes BIGINT UNSIGNED,
      folder_name     VARCHAR(100) DEFAULT 'root',
      alt_text        VARCHAR(500),
      uploaded_by     CHAR(36),
      deleted_at      DATETIME,
      created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_folder (folder_name),
      INDEX idx_type   (file_type)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // ── M08: Franchise Enquiries ───────────────────────────────────
  await q(`
    CREATE TABLE IF NOT EXISTS franchise_enquiries (
      id                  CHAR(36)     NOT NULL PRIMARY KEY,
      name                VARCHAR(255) NOT NULL,
      email               VARCHAR(255) NOT NULL,
      phone               VARCHAR(30)  NOT NULL,
      city                VARCHAR(100),
      country             VARCHAR(100) DEFAULT 'Malaysia',
      investment_budget   VARCHAR(100),
      message             TEXT,
      business_background TEXT,
      motivation          TEXT,
      status              ENUM('new','contacted','interested','application_sent','approved','rejected','on_hold') DEFAULT 'new',
      assigned_to         CHAR(36),
      internal_notes      TEXT,
      submitted_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_status (status, submitted_at),
      FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // Patch existing franchise_enquiries tables missing the message column
  await db.query(`ALTER TABLE franchise_enquiries ADD COLUMN message TEXT AFTER investment_budget`).catch(() => {});

  // ── M09: Career Applications ───────────────────────────────────
  await q(`
    CREATE TABLE IF NOT EXISTS career_applications (
      id            CHAR(36)     NOT NULL PRIMARY KEY,
      name          VARCHAR(255) NOT NULL,
      email         VARCHAR(255) NOT NULL,
      phone         VARCHAR(30),
      position      VARCHAR(255) NOT NULL,
      message       TEXT,
      resume_url    TEXT,
      resume_name   VARCHAR(255),
      resume_size   INT UNSIGNED DEFAULT 0,
      resume_type   VARCHAR(100),
      status        ENUM('new','reviewing','interviewed','offered','hired','rejected','on_hold') DEFAULT 'new',
      assigned_to   CHAR(36),
      internal_notes TEXT,
      submitted_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_status (status, submitted_at),
      FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // ── M09b: Admin RBAC ──────────────────────────────────────────
  await q(`
    CREATE TABLE IF NOT EXISTS admin_accounts (
      id               CHAR(36)     NOT NULL PRIMARY KEY,
      user_id          CHAR(36)     NOT NULL UNIQUE,
      approval_status  ENUM('pending','approved','rejected','suspended','deactivated') DEFAULT 'pending',
      created_by       CHAR(36),
      approved_by      CHAR(36),
      approved_at      DATETIME,
      rejection_reason TEXT,
      notes            TEXT,
      created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id)     REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by)  REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_status (approval_status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  await q(`
    CREATE TABLE IF NOT EXISTS admin_permissions (
      user_id    CHAR(36)     NOT NULL,
      permission VARCHAR(100) NOT NULL,
      granted_at DATETIME     DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, permission),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // ── M09c: Content Approval Workflow ────────────────────────────
  // Patch existing content tables with approval workflow columns
  await Promise.all([
    db.query(`ALTER TABLE events ADD COLUMN approval_status ENUM('draft','pending','approved','rejected') DEFAULT 'draft' AFTER status`).catch(()=>{}),
    db.query(`ALTER TABLE events ADD COLUMN submitted_by CHAR(36) AFTER approval_status`).catch(()=>{}),
    db.query(`ALTER TABLE events ADD COLUMN reviewed_by CHAR(36) AFTER submitted_by`).catch(()=>{}),
    db.query(`ALTER TABLE events ADD COLUMN submitted_at DATETIME AFTER reviewed_by`).catch(()=>{}),
    db.query(`ALTER TABLE events ADD COLUMN approved_at DATETIME AFTER submitted_at`).catch(()=>{}),
    db.query(`ALTER TABLE events ADD COLUMN rejection_reason TEXT AFTER approved_at`).catch(()=>{}),
    db.query(`ALTER TABLE blog_posts ADD COLUMN approval_status ENUM('draft','pending','approved','rejected') DEFAULT 'draft' AFTER status`).catch(()=>{}),
    db.query(`ALTER TABLE blog_posts ADD COLUMN submitted_by CHAR(36) AFTER approval_status`).catch(()=>{}),
    db.query(`ALTER TABLE blog_posts ADD COLUMN reviewed_by CHAR(36) AFTER submitted_by`).catch(()=>{}),
    db.query(`ALTER TABLE blog_posts ADD COLUMN submitted_at DATETIME AFTER reviewed_by`).catch(()=>{}),
    db.query(`ALTER TABLE blog_posts ADD COLUMN approved_at DATETIME AFTER submitted_at`).catch(()=>{}),
    db.query(`ALTER TABLE blog_posts ADD COLUMN rejection_reason TEXT AFTER approved_at`).catch(()=>{}),
  ]);

  await q(`
    CREATE TABLE IF NOT EXISTS content_submissions (
      id               CHAR(36)     NOT NULL PRIMARY KEY,
      module           VARCHAR(50)  NOT NULL COMMENT 'events|news',
      content_id       CHAR(36)     NOT NULL,
      content_title    VARCHAR(255) NOT NULL,
      submitted_by     CHAR(36)     NOT NULL,
      reviewed_by      CHAR(36),
      status           ENUM('pending','approved','rejected','changes_requested') DEFAULT 'pending',
      rejection_reason TEXT,
      notes            TEXT,
      submitted_at     DATETIME     DEFAULT CURRENT_TIMESTAMP,
      reviewed_at      DATETIME,
      created_at       DATETIME     DEFAULT CURRENT_TIMESTAMP,
      updated_at       DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (submitted_by) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (reviewed_by)  REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_status    (status, submitted_at),
      INDEX idx_module    (module, status),
      INDEX idx_submitter (submitted_by),
      UNIQUE KEY uq_content (module, content_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  await q(`
    CREATE TABLE IF NOT EXISTS notifications (
      id             CHAR(36)     NOT NULL PRIMARY KEY,
      user_id        CHAR(36)     NOT NULL,
      type           VARCHAR(50)  NOT NULL,
      title          VARCHAR(255) NOT NULL,
      message        TEXT,
      module         VARCHAR(50),
      content_id     CHAR(36),
      submission_id  CHAR(36),
      is_read        TINYINT(1)   DEFAULT 0,
      created_at     DATETIME     DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_user_read (user_id, is_read, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // ── M09d: Countries & Branches ────────────────────────────────
  await q(`
    CREATE TABLE IF NOT EXISTS countries (
      id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name       VARCHAR(100) NOT NULL,
      code       VARCHAR(10)  NOT NULL UNIQUE,
      is_active  TINYINT(1)   DEFAULT 1,
      sort_order SMALLINT     DEFAULT 0,
      created_at DATETIME     DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  await q(`
    CREATE TABLE IF NOT EXISTS branches (
      id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      country_id INT UNSIGNED NOT NULL,
      name       VARCHAR(150) NOT NULL,
      is_active  TINYINT(1)   DEFAULT 1,
      sort_order SMALLINT     DEFAULT 0,
      created_at DATETIME     DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (country_id) REFERENCES countries(id) ON DELETE RESTRICT,
      INDEX idx_country (country_id, is_active)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // Patch users table with country_id and branch_id
  await db.query(`ALTER TABLE users ADD COLUMN country_id INT UNSIGNED NULL AFTER phone`).catch(() => {});
  await db.query(`ALTER TABLE users ADD COLUMN branch_id  INT UNSIGNED NULL AFTER country_id`).catch(() => {});

  // Upsert countries — ON DUPLICATE KEY so data stays current when seeds change
  await db.query(
    `INSERT INTO countries (id, name, code, sort_order) VALUES ?
     ON DUPLICATE KEY UPDATE name=VALUES(name), code=VALUES(code), sort_order=VALUES(sort_order), is_active=1`,
    [[
      [1, 'Malaysia',  'MY', 1],
      [2, 'Vietnam',   'VN', 2],
      [3, 'Cambodia',  'KH', 3],
      [4, 'Bhutan',    'BT', 4],
      [5, 'Mongolia',  'MN', 5],
    ]]
  );

  // Remove branches that belong to countries other than Malaysia (only MY has branches)
  await db.query(`DELETE FROM branches WHERE country_id != 1`).catch(() => {});

  // Upsert Malaysia branches
  await db.query(
    `INSERT INTO branches (id, country_id, name, sort_order) VALUES ?
     ON DUPLICATE KEY UPDATE name=VALUES(name), sort_order=VALUES(sort_order), is_active=1`,
    [[
      [1, 1, 'iTrain',      1],
      [2, 1, 'Bukit Jalil', 2],
      [3, 1, 'Kepong',      3],
    ]]
  );

  // ── M10: Analytics & Audit ─────────────────────────────────────
  await q(`
    CREATE TABLE IF NOT EXISTS page_views (
      id           CHAR(36)     NOT NULL PRIMARY KEY,
      session_id   VARCHAR(64),
      user_id      CHAR(36),
      page_path    VARCHAR(500) NOT NULL,
      page_title   VARCHAR(255),
      referrer     TEXT,
      device_type  ENUM('desktop','tablet','mobile','unknown') DEFAULT 'unknown',
      country_code VARCHAR(5),
      created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_path (page_path(200), created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  await q(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id          CHAR(36)     NOT NULL PRIMARY KEY,
      user_id     CHAR(36),
      action      VARCHAR(100) NOT NULL,
      entity_type VARCHAR(100),
      entity_id   CHAR(36),
      old_values  JSON,
      new_values  JSON,
      ip_address  VARCHAR(45),
      user_agent  TEXT,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_entity (entity_type, entity_id, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // Patch existing audit_logs tables missing user_agent
  await db.query(`ALTER TABLE audit_logs ADD COLUMN user_agent TEXT AFTER ip_address`).catch(() => {});

  await q(`
    CREATE TABLE IF NOT EXISTS system_settings (
      id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      \`key\`     VARCHAR(200) NOT NULL UNIQUE,
      value       TEXT,
      type        ENUM('string','integer','boolean','json','text') DEFAULT 'string',
      category    VARCHAR(50),
      description TEXT,
      is_public   TINYINT(1)   DEFAULT 0,
      updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // ── Seed: Roles ────────────────────────────────────────────────
  await db.query(
    `INSERT IGNORE INTO roles (name, display_name, description, is_system) VALUES ?`,
    [[
      ['super_admin', 'Super Admin',  'Full unrestricted system access', 1],
      ['admin',       'Admin',        'Day-to-day management',           1],
      ['instructor',  'Instructor',   'Manage classes and grade students', 1],
      ['staff',       'Staff',        'Front-desk: enrollments, attendance, leads', 1],
      ['parent',      'Parent',       'View child progress and pay invoices', 1],
      ['student',     'Student',      'Access courses and submit work',   1],
    ]]
  );

  // ── Seed: Super Admin user ────────────────────────────────────
  // Reads from env vars so credentials can be set per environment.
  // Falls back to safe defaults for local dev.
  const SA_EMAIL    = process.env.SUPER_ADMIN_EMAIL    || 'superadmin@itrainkids.com';
  const SA_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || 'iTrainSuperAdmin@2025!';

  const [[saExists]] = await db.execute(
    `SELECT u.id FROM users u
     JOIN user_roles ur ON ur.user_id = u.id
     JOIN roles r       ON r.id = ur.role_id
     WHERE r.name = 'super_admin' AND u.deleted_at IS NULL LIMIT 1`
  );
  if (!saExists) {
    const saId = uuidv4();
    const hash = await bcrypt.hash(SA_PASSWORD, 12);
    await db.execute(
      `INSERT INTO users (id, email, password_hash, first_name, last_name, status) VALUES (?,?,?,?,?,?)`,
      [saId, SA_EMAIL, hash, 'Super', 'Admin', 'active']
    );
    const [[superRole]] = await db.execute(`SELECT id FROM roles WHERE name = 'super_admin'`);
    if (superRole) {
      await db.execute(`INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?,?)`, [saId, superRole.id]);
    }
    console.log(`✅ Seeded Super Admin → ${SA_EMAIL} / ${SA_PASSWORD}`);
    console.log(`   Login at: /super-admin/login`);
  }

  // ── Seed: Course categories ────────────────────────────────────
  await db.query(
    `INSERT IGNORE INTO course_categories (slug, name, sort_order) VALUES ?`,
    [[
      ['coding',           'Coding',           1],
      ['steam',            'STEAM',            2],
      ['innovation',       'Innovation',       3],
      ['digital-literacy', 'Digital Literacy', 4],
      ['islamic',          'Islamic Program',  5],
    ]]
  );

  // ── Seed: Blog categories ──────────────────────────────────────
  await db.query(
    `INSERT IGNORE INTO blog_categories (slug, name, sort_order) VALUES ?`,
    [[
      ['announcements',  'Announcements',   1],
      ['education',      'Education',       2],
      ['events',         'Events',          3],
      ['stem',           'STEM',            4],
      ['success-stories','Success Stories', 5],
      ['updates',        'Updates',         6],
      ['tips-guides',    'Tips & Guides',   7],
    ]]
  );

  // ── Seed: Locations ────────────────────────────────────────────
  await db.query(
    `INSERT IGNORE INTO locations (id, slug, name, type, country, city, address_line1, phone, email, whatsapp_number, operating_hours, maps_url, is_active, sort_order) VALUES ?`,
    [[
      [uuidv4(),'kl-trillion',     'KL Trillion (HQ)',  'headquarters','Malaysia','Kuala Lumpur', 'Level 6, Trillion, Jalan Tun Razak, 50400 KL', '+603-2163 5888','kl@itrainkids.com',      '+60123456789','{"weekday":"9AM–6PM","saturday":"9AM–5PM","sunday":"Closed"}',   'https://maps.google.com/?q=Trillion+KL',     1,1],
      [uuidv4(),'bukit-jalil',     'Bukit Jalil',       'branch',      'Malaysia','Bukit Jalil',  'IOI Mall Puchong, Persiaran Puchong Jaya Selatan','+603-8079 3888','bj@itrainkids.com',       '+60123456790','{"weekday":"10AM–7PM","saturday":"10AM–6PM","sunday":"10AM–5PM"}','https://maps.google.com/?q=IOI+Mall+Puchong',1,2],
      [uuidv4(),'mount-austin-jb', 'Mount Austin JB',   'branch',      'Malaysia','Johor Bahru',  'Mount Austin Plaza, Jalan Austin Perdana',        '+607-354 5888', 'jb@itrainkids.com',       '+60123456791','{"weekday":"10AM–7PM","saturday":"10AM–6PM","sunday":"Closed"}',   'https://maps.google.com/?q=Mount+Austin+Plaza',1,3],
      [uuidv4(),'vietnam',         'Vietnam',           'branch',      'Vietnam', 'Ho Chi Minh City','123 Nguyen Hue, District 1, HCMC',           '+84 28 3822 0000','vietnam@itrainkids.com','+84901234567','{"weekday":"9AM–6PM","saturday":"9AM–5PM","sunday":"Closed"}',   'https://maps.google.com/?q=Ho+Chi+Minh+City',1,4],
      [uuidv4(),'bhutan',          'Bhutan',            'branch',      'Bhutan',  'Thimphu',      'Main Street, Thimphu 11001',                      '+975 2 324 920','bhutan@itrainkids.com',  '+97517234567','{"weekday":"9AM–5PM","saturday":"9AM–1PM","sunday":"Closed"}',    'https://maps.google.com/?q=Thimphu+Bhutan',  1,5],
    ]]
  );

  // ── Seed: System settings ──────────────────────────────────────
  await db.query(
    `INSERT IGNORE INTO system_settings (\`key\`, value, type, category, description, is_public) VALUES ?`,
    [[
      ['site.name',          'iTrainKids',                          'string',  'general', 'Website display name',   1],
      ['site.tagline',       'Code the Future',                     'string',  'general', 'Homepage tagline',        1],
      ['site.currency',      'MYR',                                 'string',  'payment', 'Default currency',        1],
      ['site.timezone',      'Asia/Kuala_Lumpur',                   'string',  'general', 'Default timezone',        0],
      ['site.contact_email', 'hello@itrainkids.com',                'string',  'general', 'Public contact email',    1],
      ['site.phone',         '+603-2163 5888',                      'string',  'general', 'Main phone number',       1],
      ['site.whatsapp',      '+60123456789',                        'string',  'general', 'WhatsApp number',         1],
      ['enrollment.trial_days','7',                                 'integer', 'general', 'Free trial period (days)',0],
      ['payment.tax_rate',   '0',                                   'string',  'payment', 'Tax rate percentage',     0],
      ['email.from',         '"iTrainKids" <noreply@itrainkids.com>','string', 'email',   'Default sender email',    0],
    ]]
  );

  console.log('✅ MySQL database initialised — all tables ready');
}

module.exports = { init };
