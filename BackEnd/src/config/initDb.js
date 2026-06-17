const db     = require('./db');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

function slugify(t) {
  return t.toLowerCase().replace(/[^a-z0-9\s-]/g,'').replace(/\s+/g,'-').replace(/-+/g,'-').replace(/^-+|-+$/g,'');
}

function init() {
  // ── Create all tables ────────────────────────────────────────
  db.exec(`
    -- M01: Users & Auth
    CREATE TABLE IF NOT EXISTS users (
      id            TEXT PRIMARY KEY,
      email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT,
      first_name    TEXT NOT NULL,
      last_name     TEXT NOT NULL,
      phone         TEXT,
      avatar_url    TEXT,
      status        TEXT DEFAULT 'active' CHECK(status IN ('active','inactive','suspended','pending_verification')),
      last_login_at TEXT,
      login_attempts INTEGER DEFAULT 0,
      locked_until  TEXT,
      deleted_at    TEXT,
      created_at    TEXT DEFAULT (datetime('now')),
      updated_at    TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS roles (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      name         TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      description  TEXT,
      is_system    INTEGER DEFAULT 0,
      created_at   TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_roles (
      user_id    TEXT REFERENCES users(id) ON DELETE CASCADE,
      role_id    INTEGER REFERENCES roles(id) ON DELETE CASCADE,
      assigned_at TEXT DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, role_id)
    );

    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id          TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash  TEXT NOT NULL UNIQUE,
      ip_address  TEXT,
      expires_at  TEXT NOT NULL,
      revoked_at  TEXT,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id          TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash  TEXT NOT NULL UNIQUE,
      expires_at  TEXT NOT NULL,
      used_at     TEXT,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    -- M02: Contact & Newsletter
    CREATE TABLE IF NOT EXISTS contact_submissions (
      id              TEXT PRIMARY KEY,
      name            TEXT NOT NULL,
      email           TEXT NOT NULL,
      phone           TEXT,
      course_interest TEXT,
      message         TEXT NOT NULL,
      source_page     TEXT DEFAULT 'contact_page',
      status          TEXT DEFAULT 'new' CHECK(status IN ('new','read','responded','spam','converted')),
      assigned_to     TEXT,
      internal_notes  TEXT,
      submitted_at    TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id               TEXT PRIMARY KEY,
      email            TEXT NOT NULL UNIQUE COLLATE NOCASE,
      first_name       TEXT,
      status           TEXT DEFAULT 'active' CHECK(status IN ('active','unsubscribed','bounced')),
      source           TEXT DEFAULT 'website',
      subscribed_at    TEXT DEFAULT (datetime('now')),
      unsubscribed_at  TEXT
    );

    -- M03: Locations
    CREATE TABLE IF NOT EXISTS locations (
      id              TEXT PRIMARY KEY,
      slug            TEXT NOT NULL UNIQUE,
      name            TEXT NOT NULL,
      type            TEXT DEFAULT 'branch',
      country         TEXT,
      state_province  TEXT,
      city            TEXT,
      address_line1   TEXT,
      phone           TEXT,
      email           TEXT,
      whatsapp_number TEXT,
      operating_hours TEXT,
      timezone        TEXT DEFAULT 'Asia/Kuala_Lumpur',
      maps_url        TEXT,
      is_active       INTEGER DEFAULT 1,
      sort_order      INTEGER DEFAULT 0,
      created_at      TEXT DEFAULT (datetime('now')),
      updated_at      TEXT DEFAULT (datetime('now'))
    );

    -- M04: Courses & Curriculum
    CREATE TABLE IF NOT EXISTS course_categories (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      slug       TEXT NOT NULL UNIQUE,
      name       TEXT NOT NULL,
      description TEXT,
      icon       TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active  INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS courses (
      id               TEXT PRIMARY KEY,
      slug             TEXT NOT NULL UNIQUE,
      title            TEXT NOT NULL,
      subtitle         TEXT,
      description      TEXT,
      category_id      INTEGER REFERENCES course_categories(id),
      age_min          INTEGER,
      age_max          INTEGER,
      total_modules    INTEGER,
      total_hours      INTEGER,
      rating           REAL DEFAULT 0,
      review_count     INTEGER DEFAULT 0,
      enrolled_count   INTEGER DEFAULT 0,
      color_hex        TEXT,
      icon             TEXT,
      is_contact_only  INTEGER DEFAULT 0,
      primary_language TEXT DEFAULT 'English',
      is_featured      INTEGER DEFAULT 0,
      is_active        INTEGER DEFAULT 1,
      is_islamic       INTEGER DEFAULT 0,
      thumbnail_url    TEXT,
      sort_order       INTEGER DEFAULT 0,
      deleted_at       TEXT,
      created_at       TEXT DEFAULT (datetime('now')),
      updated_at       TEXT DEFAULT (datetime('now'))
    );

    -- M05: Events & Workshops
    CREATE TABLE IF NOT EXISTS events (
      id                TEXT PRIMARY KEY,
      slug              TEXT UNIQUE,
      title             TEXT NOT NULL,
      description       TEXT,
      event_type        TEXT DEFAULT 'workshop',
      event_date        TEXT NOT NULL,
      end_date          TEXT,
      start_time        TEXT,
      end_time          TEXT,
      venue_name        TEXT,
      banner_url        TEXT,
      registration_link TEXT,
      registration_type TEXT DEFAULT 'external',
      capacity          INTEGER DEFAULT 0,
      registered_count  INTEGER DEFAULT 0,
      is_featured       INTEGER DEFAULT 0,
      is_free           INTEGER DEFAULT 1,
      status            TEXT DEFAULT 'draft' CHECK(status IN ('draft','published','unpublished','cancelled','completed')),
      created_by        TEXT REFERENCES users(id),
      deleted_at        TEXT,
      created_at        TEXT DEFAULT (datetime('now')),
      updated_at        TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS event_gallery_images (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id   TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      image_url  TEXT NOT NULL,
      caption    TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS event_attachments (
      id              TEXT PRIMARY KEY,
      event_id        TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      file_name       TEXT NOT NULL,
      original_name   TEXT NOT NULL,
      file_url        TEXT NOT NULL,
      file_type       TEXT NOT NULL,
      mime_type       TEXT NOT NULL,
      file_size_bytes INTEGER DEFAULT 0,
      uploaded_by     TEXT REFERENCES users(id),
      created_at      TEXT DEFAULT (datetime('now'))
    );

    -- M06: Blog / CMS
    CREATE TABLE IF NOT EXISTS blog_categories (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      slug       TEXT NOT NULL UNIQUE,
      name       TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS blog_tags (
      id   INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS blog_posts (
      id                 TEXT PRIMARY KEY,
      slug               TEXT NOT NULL UNIQUE,
      title              TEXT NOT NULL,
      content            TEXT NOT NULL,
      excerpt            TEXT,
      category           TEXT,
      featured_image_url TEXT,
      author_id          TEXT REFERENCES users(id),
      author_name        TEXT,
      status             TEXT DEFAULT 'draft' CHECK(status IN ('draft','scheduled','published','archived')),
      published_at       TEXT,
      scheduled_at       TEXT,
      views_count        INTEGER DEFAULT 0,
      meta_title         TEXT,
      meta_description   TEXT,
      is_featured        INTEGER DEFAULT 0,
      deleted_at         TEXT,
      created_at         TEXT DEFAULT (datetime('now')),
      updated_at         TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS blog_post_tags (
      post_id TEXT NOT NULL REFERENCES blog_posts(id) ON DELETE CASCADE,
      tag     TEXT NOT NULL,
      PRIMARY KEY (post_id, tag)
    );

    -- M07: Media Library
    CREATE TABLE IF NOT EXISTS media_folders (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL,
      slug       TEXT NOT NULL UNIQUE,
      parent_id  INTEGER REFERENCES media_folders(id),
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS media_files (
      id              TEXT PRIMARY KEY,
      file_name       TEXT NOT NULL,
      original_name   TEXT,
      file_url        TEXT NOT NULL,
      file_type       TEXT NOT NULL CHECK(file_type IN ('image','video','pdf','document','other')),
      mime_type       TEXT,
      file_size_bytes INTEGER,
      folder_name     TEXT DEFAULT 'root',
      alt_text        TEXT,
      uploaded_by     TEXT REFERENCES users(id),
      deleted_at      TEXT,
      created_at      TEXT DEFAULT (datetime('now'))
    );

    -- M08: Franchise Enquiries
    CREATE TABLE IF NOT EXISTS franchise_enquiries (
      id                  TEXT PRIMARY KEY,
      name                TEXT NOT NULL,
      email               TEXT NOT NULL,
      phone               TEXT NOT NULL,
      city                TEXT,
      country             TEXT DEFAULT 'Malaysia',
      investment_budget   TEXT,
      business_background TEXT,
      motivation          TEXT,
      status              TEXT DEFAULT 'new',
      internal_notes      TEXT,
      submitted_at        TEXT DEFAULT (datetime('now'))
    );

    -- M09: Analytics & Audit
    CREATE TABLE IF NOT EXISTS page_views (
      id           TEXT PRIMARY KEY,
      session_id   TEXT,
      user_id      TEXT,
      page_path    TEXT NOT NULL,
      page_title   TEXT,
      referrer     TEXT,
      device_type  TEXT DEFAULT 'unknown',
      country_code TEXT,
      created_at   TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id          TEXT PRIMARY KEY,
      user_id     TEXT,
      action      TEXT NOT NULL,
      entity_type TEXT,
      entity_id   TEXT,
      old_values  TEXT,
      new_values  TEXT,
      ip_address  TEXT,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      key         TEXT NOT NULL UNIQUE,
      value       TEXT,
      type        TEXT DEFAULT 'string',
      category    TEXT,
      description TEXT,
      is_public   INTEGER DEFAULT 0,
      updated_at  TEXT DEFAULT (datetime('now'))
    );

    -- ── Indexes ───────────────────────────────────────────────
    CREATE INDEX IF NOT EXISTS idx_users_email       ON users(email);
    CREATE INDEX IF NOT EXISTS idx_users_status      ON users(status);
    CREATE INDEX IF NOT EXISTS idx_rt_user           ON refresh_tokens(user_id);
    CREATE INDEX IF NOT EXISTS idx_rt_hash           ON refresh_tokens(token_hash);
    CREATE INDEX IF NOT EXISTS idx_pr_hash           ON password_resets(token_hash);
    CREATE INDEX IF NOT EXISTS idx_contacts_status   ON contact_submissions(status, submitted_at);
    CREATE INDEX IF NOT EXISTS idx_events_date            ON events(event_date, status);
    CREATE INDEX IF NOT EXISTS idx_events_status          ON events(status);
    CREATE INDEX IF NOT EXISTS idx_event_attachments      ON event_attachments(event_id);
    CREATE INDEX IF NOT EXISTS idx_posts_slug        ON blog_posts(slug);
    CREATE INDEX IF NOT EXISTS idx_posts_status      ON blog_posts(status, published_at);
    CREATE INDEX IF NOT EXISTS idx_media_folder      ON media_files(folder_name);
    CREATE INDEX IF NOT EXISTS idx_audit_entity      ON audit_logs(entity_type, entity_id);
    CREATE INDEX IF NOT EXISTS idx_page_views_path   ON page_views(page_path, created_at);
  `);

  // ── Seed roles ───────────────────────────────────────────────
  const seedRoles = db.prepare(`INSERT OR IGNORE INTO roles (name, display_name, description, is_system) VALUES (?,?,?,1)`);
  [
    ['super_admin', 'Super Admin',  'Full unrestricted system access'],
    ['admin',       'Admin',        'Day-to-day management'],
    ['instructor',  'Instructor',   'Manage classes and grade students'],
    ['staff',       'Staff',        'Front-desk: enrollments, attendance, leads'],
    ['parent',      'Parent',       'View child progress and pay invoices'],
    ['student',     'Student',      'Access courses and submit work'],
  ].forEach(r => seedRoles.run(...r));

  // ── Seed admin user ──────────────────────────────────────────
  const adminExists = db.prepare(`SELECT id FROM users WHERE email = ?`).get('admin@itrainkids.com');
  if (!adminExists) {
    const adminId   = uuidv4();
    const hash      = bcrypt.hashSync('iTrainAdmin@2025!', 12);
    const superRole = db.prepare(`SELECT id FROM roles WHERE name = 'super_admin'`).get();
    db.prepare(`INSERT INTO users (id, email, password_hash, first_name, last_name, status) VALUES (?,?,?,?,?,?)`).run(adminId, 'admin@itrainkids.com', hash, 'Super', 'Admin', 'active');
    if (superRole) db.prepare(`INSERT OR IGNORE INTO user_roles (user_id, role_id) VALUES (?,?)`).run(adminId, superRole.id);
    console.log('✅ Seeded default admin: admin@itrainkids.com / iTrainAdmin@2025!');
  }

  // ── Seed course categories ────────────────────────────────────
  const seedCat = db.prepare(`INSERT OR IGNORE INTO course_categories (slug, name, sort_order) VALUES (?,?,?)`);
  [
    ['coding','Coding',1], ['steam','STEAM',2], ['innovation','Innovation',3],
    ['digital-literacy','Digital Literacy',4], ['islamic','Islamic Program',5],
  ].forEach(c => seedCat.run(...c));

  // ── Seed blog categories ──────────────────────────────────────
  const seedBlogCat = db.prepare(`INSERT OR IGNORE INTO blog_categories (slug, name, sort_order) VALUES (?,?,?)`);
  [
    ['announcements','Announcements',1], ['education','Education',2], ['events','Events',3],
    ['stem','STEM',4], ['success-stories','Success Stories',5], ['updates','Updates',6], ['tips-guides','Tips & Guides',7],
  ].forEach(c => seedBlogCat.run(...c));

  // ── Seed locations ────────────────────────────────────────────
  const seedLoc = db.prepare(`INSERT OR IGNORE INTO locations (id, slug, name, type, country, city, address_line1, phone, email, whatsapp_number, operating_hours, maps_url, is_active, sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1,?)`);
  [
    [uuidv4(),'kl-trillion','KL Trillion (HQ)','headquarters','Malaysia','Kuala Lumpur','Level 6, Trillion, Jalan Tun Razak, 50400 KL','+603-2163 5888','kl@itrainkids.com','+60123456789','{"weekday":"9AM–6PM","saturday":"9AM–5PM","sunday":"Closed"}','https://maps.google.com/?q=Trillion+KL',1],
    [uuidv4(),'bukit-jalil','Bukit Jalil','branch','Malaysia','Bukit Jalil','IOI Mall Puchong, Persiaran Puchong Jaya Selatan','+603-8079 3888','bj@itrainkids.com','+60123456790','{"weekday":"10AM–7PM","saturday":"10AM–6PM","sunday":"10AM–5PM"}','https://maps.google.com/?q=IOI+Mall+Puchong',2],
    [uuidv4(),'mount-austin-jb','Mount Austin JB','branch','Malaysia','Johor Bahru','Mount Austin Plaza, Jalan Austin Perdana','+607-354 5888','jb@itrainkids.com','+60123456791','{"weekday":"10AM–7PM","saturday":"10AM–6PM","sunday":"Closed"}','https://maps.google.com/?q=Mount+Austin+Plaza',3],
    [uuidv4(),'vietnam','Vietnam','branch','Vietnam','Ho Chi Minh City','123 Nguyen Hue, District 1, HCMC','+84 28 3822 0000','vietnam@itrainkids.com','+84901234567','{"weekday":"9AM–6PM","saturday":"9AM–5PM","sunday":"Closed"}','https://maps.google.com/?q=Ho+Chi+Minh+City',4],
    [uuidv4(),'bhutan','Bhutan','branch','Bhutan','Thimphu','Main Street, Thimphu 11001','+975 2 324 920','bhutan@itrainkids.com','+97517234567','{"weekday":"9AM–5PM","saturday":"9AM–1PM","sunday":"Closed"}','https://maps.google.com/?q=Thimphu+Bhutan',5],
  ].forEach(l => seedLoc.run(...l));

  // ── Seed 10 courses ───────────────────────────────────────────
  const codingCat   = db.prepare(`SELECT id FROM course_categories WHERE slug='coding'`).get();
  const steamCat    = db.prepare(`SELECT id FROM course_categories WHERE slug='steam'`).get();
  const innovCat    = db.prepare(`SELECT id FROM course_categories WHERE slug='innovation'`).get();
  const dlCat       = db.prepare(`SELECT id FROM course_categories WHERE slug='digital-literacy'`).get();
  const islamicCat  = db.prepare(`SELECT id FROM course_categories WHERE slug='islamic'`).get();

  const seedCourse = db.prepare(`INSERT OR IGNORE INTO courses (id,slug,title,subtitle,category_id,age_min,age_max,total_modules,total_hours,rating,review_count,enrolled_count,color_hex,icon,primary_language,is_featured,is_active,sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`);
  [
    [uuidv4(),'innovation-3d-printing','Innovation 3D Printing','Design & Print Your Ideas',innovCat?.id,8,16,3,54,5.0,1200,3200,'#FF6B35','🖨️','English',1,1],
    [uuidv4(),'minecraft-education','Minecraft Education','Code & Build in Minecraft',codingCat?.id,7,14,3,54,5.0,2000,4100,'#5DB85C','⛏️','English',1,2],
    [uuidv4(),'mit-app-inventor','MIT App Inventor','Build Real Mobile Apps',codingCat?.id,10,16,3,54,4.9,980,2800,'#FF4757','📱','English',0,3],
    [uuidv4(),'scratch-animation','Scratch Animation','Animate Stories & Games',codingCat?.id,6,12,3,54,5.0,2000,5200,'#845EF7','🎮','English',1,4],
    [uuidv4(),'web-development','Web Development','HTML, CSS & JavaScript',codingCat?.id,10,17,3,54,4.8,750,1900,'#339AF0','🌐','English',0,5],
    [uuidv4(),'robotics-with-coding','Robotics with Coding','Build & Code Real Robots',steamCat?.id,8,16,3,54,5.0,1400,3600,'#FF6B6B','🤖','English',1,6],
    [uuidv4(),'steam-science-kit','STEAM Science Kit','Science, Tech & Engineering',steamCat?.id,6,14,3,54,4.9,860,2400,'#20C997','🔬','English',0,7],
    [uuidv4(),'data-science-kids','Data Science For Kids','Charts, AI & Big Data Basics',codingCat?.id,12,17,3,54,4.8,420,1100,'#F59F00','📊','English',0,8],
    [uuidv4(),'generation-ai-cybersafe','Generation AI & Cybersafe','AI Literacy & Online Safety',dlCat?.id,10,16,3,54,5.0,680,1800,'#7048E8','🛡️','English',0,9],
    [uuidv4(),'google-microsoft-literacy','Google & Microsoft Literacy','Digital Skills for Life',dlCat?.id,8,16,3,54,4.7,540,2200,'#1C7ED6','💻','English',0,10],
  ].forEach(c => seedCourse.run(...c));

  // ── Seed sample events ────────────────────────────────────────
  const adminUser = db.prepare(`SELECT id FROM users WHERE email='admin@itrainkids.com'`).get();
  const seedEvent = db.prepare(`INSERT OR IGNORE INTO events (id,slug,title,description,event_type,event_date,start_time,end_time,venue_name,status,capacity,registered_count,is_featured,is_free,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  [
    [uuidv4(),'coding-bootcamp-2025','iTrainKids Coding Bootcamp 2025','<p>Join us for an exciting <strong>3-day coding bootcamp</strong> designed for children aged 7–14.</p>','bootcamp','2025-08-15','09:00','17:00','Kuala Lumpur Convention Centre, Hall 3','published',50,32,1,0,adminUser?.id||null],
    [uuidv4(),'stem-robotics-day','STEM Workshop — Robotics Day','<p>A <strong>hands-on robotics workshop</strong> where kids build and program their own robots.</p>','workshop','2025-09-20','10:00','15:00','Petaling Jaya Branch','draft',30,0,0,1,adminUser?.id||null],
    [uuidv4(),'codelympics-2025','CODELYMPICS 2025','<p>Malaysia\'s biggest kids coding competition. Teams battle with Scratch, Python, and Web Dev projects.</p>','competition','2025-10-12','08:00','18:00','KLCC Convention Centre','published',500,240,1,0,adminUser?.id||null],
    [uuidv4(),'steam-open-day','STEAM Open Day','<p>Free trial sessions for all ages. Come and experience iTrainKids programmes with no commitment.</p>','free_trial','2025-07-20','09:00','17:00','All Branches','published',200,85,0,1,adminUser?.id||null],
  ].forEach(e => seedEvent.run(...e));

  // ── Seed sample blog posts ────────────────────────────────────
  const seedPost = db.prepare(`INSERT OR IGNORE INTO blog_posts (id,slug,title,content,excerpt,category,author_id,author_name,status,views_count,meta_title,meta_description) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);
  const aid = adminUser?.id || null;
  [
    [uuidv4(),'itrainkids-launches-new-ai-coding-programme','iTrainKids Launches New AI Coding Programme for Kids','<h2>Exciting News!</h2><p>We are thrilled to announce the launch of our brand new <strong>AI and Machine Learning</strong> programme designed specifically for children aged 10–16.</p>','Discover our new AI & Machine Learning programme designed for children aged 10–16.','Announcements',aid,'Super Admin','draft',342,'iTrainKids Launches AI Coding Programme','iTrainKids Malaysia announces a new AI & Machine Learning programme for children aged 10–16.'],
    [uuidv4(),'5-reasons-why-coding-most-important-skill','5 Reasons Why Coding is the Most Important Skill for the Next Generation','<p>In today\'s rapidly evolving digital landscape, coding has emerged as one of the most critical skills.</p>','Discover why coding skills are essential for children growing up in a digital world.','Education',aid,'Super Admin','draft',0,'5 Reasons Why Coding is Essential for Kids','Learn why coding is one of the most important skills for children.'],
    [uuidv4(),'itrainkids-wins-education-award-2025','iTrainKids Wins Best EdTech Award 2025','<p>We are proud to announce that iTrainKids has been awarded the <strong>Best Educational Technology Platform 2025</strong> by the Malaysian Digital Economy Corporation (MDEC).</p>','iTrainKids recognized as the best EdTech platform in Malaysia for 2025.','Announcements',aid,'Super Admin','published',1240,'iTrainKids Wins Best EdTech Award 2025','iTrainKids awarded Best Educational Technology Platform 2025 by MDEC.'],
  ].forEach(p => seedPost.run(...p));

  // ── Seed system settings ──────────────────────────────────────
  const seedSetting = db.prepare(`INSERT OR IGNORE INTO system_settings (key, value, type, category, description, is_public) VALUES (?,?,?,?,?,?)`);
  [
    ['site.name','iTrainKids','string','general','Website display name',1],
    ['site.tagline','Code the Future','string','general','Homepage tagline',1],
    ['site.currency','MYR','string','payment','Default currency',1],
    ['site.timezone','Asia/Kuala_Lumpur','string','general','Default timezone',0],
    ['site.contact_email','hello@itrainkids.com','string','general','Public contact email',1],
    ['site.phone','+603-2163 5888','string','general','Main phone number',1],
    ['site.whatsapp','+60123456789','string','general','WhatsApp number',1],
    ['enrollment.trial_days','7','integer','enrollment','Free trial period in days',0],
    ['payment.tax_rate','0','string','payment','Tax rate percentage (SST)',0],
    ['email.from','"iTrainKids" <noreply@itrainkids.com>','string','email','Default sender email',0],
    ['feature.forum_enabled','false','boolean','features','Enable community forum',0],
    ['feature.gamification_enabled','false','boolean','features','Enable points & badges',0],
  ].forEach(s => seedSetting.run(...s));

  console.log('✅ Database initialised — 21 tables, all seed data loaded');
}

module.exports = { init };
