require('dotenv').config();

const { init } = require('./config/initDb');

const express     = require('express');
const cors        = require('cors');
const helmet      = require('helmet');
const morgan      = require('morgan');
const rateLimit   = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const path        = require('path');

const branchesPublicRoutes  = require('./routes/branches');
const adminBranchMgmtRoutes = require('./routes/admin/branchManagement');
const contactRoutes      = require('./routes/contact');
const coursesRoutes      = require('./routes/courses');
const newsletterRoutes   = require('./routes/newsletter');
const franchiseRoutes    = require('./routes/franchise');
const careerRoutes       = require('./routes/career');
const publicEventsRoutes = require('./routes/events');
const adminAuthRoutes    = require('./routes/admin/auth');
const adminDashRoutes    = require('./routes/admin/dashboard');
const adminEventsRoutes  = require('./routes/admin/events');
const adminNewsRoutes     = require('./routes/admin/news');
const adminMediaRoutes    = require('./routes/admin/media');
const adminContactsRoutes  = require('./routes/admin/contacts');
const adminFranchiseRoutes = require('./routes/admin/franchise');
const adminCareersRoutes   = require('./routes/admin/careers');
const adminUsersRoutes  = require('./routes/admin/adminUsers');
const adminApprovalsRoutes = require('./routes/admin/approvals');
const staffAuthRoutes   = require('./routes/staff/auth');
const staffApprovalsRoutes = require('./routes/staff/approvals');
const staffDashRoutes   = require('./routes/staff/dashboard');
const staffContactRoutes = require('./routes/staff/contacts');
const staffFranchRoutes  = require('./routes/staff/franchise');
const staffCareerRoutes  = require('./routes/staff/careers');
const staffEventRoutes   = require('./routes/staff/events');
const staffNewsRoutes    = require('./routes/staff/news');
const staffMediaRoutes   = require('./routes/staff/media');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Security headers ───────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // allow uploads to be loaded by the frontend
}));
app.use(morgan('dev'));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Static files ───────────────────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, '../../uploads')));

// ── CORS ───────────────────────────────────────────────────────
app.use(cors({
  origin:         [process.env.FRONTEND_URL || 'http://localhost:3000'],
  methods:        ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
  credentials:    true,
}));

// ── Rate limiting ──────────────────────────────────────────────
app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000, max: 500,
  message:  { success: false, message: 'Too many requests, please try again later.' },
}));
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 5,
  message:  { success: false, message: 'Too many contact requests. Try again in an hour.' },
});
const franchiseLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 3,
  message:  { success: false, message: 'Too many franchise enquiry requests. Try again in an hour.' },
});
const careerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 5,
  message:  { success: false, message: 'Too many career applications. Try again in an hour.' },
});

// ── Public routes ──────────────────────────────────────────────
app.use('/api/branches',   branchesPublicRoutes);
app.use('/api/contact',    contactLimiter,  contactRoutes);
app.use('/api/courses',    coursesRoutes);
app.use('/api/newsletter', newsletterRoutes);
app.use('/api/franchise',  franchiseLimiter, franchiseRoutes);
app.use('/api/careers',    careerLimiter,   careerRoutes);
app.use('/api/events',     publicEventsRoutes);

// ── Admin routes ───────────────────────────────────────────────
app.use('/api/admin/auth',      adminAuthRoutes);
app.use('/api/admin/dashboard', adminDashRoutes);
app.use('/api/admin/events',    adminEventsRoutes);
app.use('/api/admin/news',      adminNewsRoutes);
app.use('/api/admin/media',     adminMediaRoutes);
app.use('/api/admin/contacts',  adminContactsRoutes);
app.use('/api/admin/franchise', adminFranchiseRoutes);
app.use('/api/admin/careers',     adminCareersRoutes);
app.use('/api/admin/admin-users',   adminUsersRoutes);
app.use('/api/admin/approvals',       adminApprovalsRoutes);
app.use('/api/admin/branch-management', adminBranchMgmtRoutes);

// ── Staff Admin Portal routes ──────────────────────────────────
app.use('/api/staff/auth',      staffAuthRoutes);
app.use('/api/staff/approvals', staffApprovalsRoutes);
app.use('/api/staff/dashboard', staffDashRoutes);
app.use('/api/staff/contacts',  staffContactRoutes);
app.use('/api/staff/franchise', staffFranchRoutes);
app.use('/api/staff/careers',   staffCareerRoutes);
app.use('/api/staff/events',    staffEventRoutes);
app.use('/api/staff/news',      staffNewsRoutes);
app.use('/api/staff/media',     staffMediaRoutes);

// ── Health check ───────────────────────────────────────────────
app.get('/api/health', (_req, res) =>
  res.json({ success: true, message: 'iTrainKids API running', timestamp: new Date().toISOString() })
);

// ── 404 & Error handler ────────────────────────────────────────
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  if (err.message?.includes('File type not allowed'))
    return res.status(415).json({ success: false, message: err.message });
  if (err.code === 'LIMIT_FILE_SIZE')
    return res.status(413).json({ success: false, message: 'File too large. Maximum size is 50MB.' });
  res.status(err.status || 500).json({ success: false, message: err.message || 'Internal server error' });
});

init()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`\n🚀 iTrainKids API → http://localhost:${PORT}/api/health`);
      console.log(`📁 Uploads served → http://localhost:${PORT}/uploads\n`);
    });
  })
  .catch((err) => {
    console.error('❌ Database initialization failed:', err.message);
    process.exit(1);
  });

module.exports = app;
