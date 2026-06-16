require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const rateLimit  = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const path       = require('path');

const contactRoutes     = require('./routes/contact');
const coursesRoutes     = require('./routes/courses');
const newsletterRoutes  = require('./routes/newsletter');
const publicEventsRoutes = require('./routes/events');
const adminAuthRoutes   = require('./routes/admin/auth');
const adminDashRoutes   = require('./routes/admin/dashboard');
const adminEventsRoutes = require('./routes/admin/events');
const adminNewsRoutes   = require('./routes/admin/news');
const adminMediaRoutes  = require('./routes/admin/media');

const app  = express();
const PORT = process.env.PORT || 5000;

// Security headers (relax for file preview)
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(morgan('dev'));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files as static
app.use('/uploads', express.static(path.join(__dirname, '../../uploads')));

// CORS
app.use(cors({
  origin: [process.env.FRONTEND_URL || 'http://localhost:3000'],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// Global rate limit
app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000, max: 500,
  message: { success: false, message: 'Too many requests, please try again later.' },
}));

// Contact form rate limit
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 5,
  message: { success: false, message: 'Too many contact requests. Try again in an hour.' },
});

// ── Public routes ─────────────────────────────────────────────────
app.use('/api/contact',    contactLimiter, contactRoutes);
app.use('/api/courses',    coursesRoutes);
app.use('/api/newsletter', newsletterRoutes);
app.use('/api/events',     publicEventsRoutes);

// ── Admin routes ──────────────────────────────────────────────────
app.use('/api/admin/auth',      adminAuthRoutes);
app.use('/api/admin/dashboard', adminDashRoutes);
app.use('/api/admin/events',    adminEventsRoutes);
app.use('/api/admin/news',      adminNewsRoutes);
app.use('/api/admin/media',     adminMediaRoutes);

// Health check
app.get('/api/health', (_, res) =>
  res.json({ success: true, message: 'iTrainKids API running', timestamp: new Date().toISOString() })
);

// 404
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  if (err.message?.includes('File type not allowed')) {
    return res.status(415).json({ success: false, message: err.message });
  }
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ success: false, message: 'File too large. Maximum size is 50MB.' });
  }
  res.status(err.status || 500).json({ success: false, message: err.message || 'Internal server error' });
});

app.listen(PORT, () => console.log(`🚀 iTrainKids API → http://localhost:${PORT}`));
module.exports = app;
