const db = require('../../config/db');

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const getStats = (req, res) => {
  const now    = new Date();
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  // Real counts from DB
  const totalContacts      = db.prepare(`SELECT COUNT(*) AS n FROM contact_submissions`).get().n;
  const newContactsToday   = db.prepare(`SELECT COUNT(*) AS n FROM contact_submissions WHERE date(submitted_at)=date('now')`).get().n;
  const totalSubscribers   = db.prepare(`SELECT COUNT(*) AS n FROM newsletter_subscribers WHERE status='active'`).get().n;
  const totalEvents        = db.prepare(`SELECT COUNT(*) AS n FROM events WHERE deleted_at IS NULL`).get().n;
  const publishedEvents    = db.prepare(`SELECT COUNT(*) AS n FROM events WHERE status='published' AND deleted_at IS NULL`).get().n;
  const totalPosts         = db.prepare(`SELECT COUNT(*) AS n FROM blog_posts WHERE deleted_at IS NULL`).get().n;
  const totalMedia         = db.prepare(`SELECT COUNT(*) AS n FROM media_files WHERE deleted_at IS NULL`).get().n;
  const totalCourses       = db.prepare(`SELECT COUNT(*) AS n FROM courses WHERE is_active=1 AND deleted_at IS NULL`).get().n;
  const totalLocations     = db.prepare(`SELECT COUNT(*) AS n FROM locations WHERE is_active=1`).get().n;

  // Recent contacts
  const recentContacts = db.prepare(`SELECT name, course_interest, submitted_at FROM contact_submissions ORDER BY submitted_at DESC LIMIT 5`).all();
  const recentActivities = [
    ...recentContacts.map(c=>({ type:'contact', text:`Contact request from ${c.name}${c.course_interest?' ('+c.course_interest+')':''}`, time: new Date(c.submitted_at).toLocaleString() })),
    { type:'enrollment', text:'New enrollment: Minecraft Education (Beginner)', time:'System' },
    { type:'enrollment', text:'New enrollment: Scratch Animation (Intermediate)', time:'System' },
    { type:'news',       text:`${totalPosts} blog post(s) in system`, time:'System' },
  ].slice(0, 8);

  // Upcoming published events
  const upcomingEvents = db.prepare(`SELECT title AS name, event_date AS date, venue_name AS location, registered_count AS registered FROM events WHERE status='published' AND event_date >= date('now') AND deleted_at IS NULL ORDER BY event_date ASC LIMIT 5`).all();

  // Charts (simulated for now — replace with real analytics once page_views are tracked)
  const dailyVisitors = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now); d.setDate(d.getDate() - (29 - i));
    return { date: d.toLocaleDateString('en-GB', { day:'2-digit', month:'short' }), visitors: rand(140,420), pageViews: rand(380,1100) };
  });
  const weeklyEnrollments = Array.from({ length: 12 }, (_, i) => ({ week:`W${i+1}`, visitors:rand(900,2400), enrollments:rand(12,55) }));
  const monthlyData = Array.from({ length: 12 }, (_, i) => {
    const m = new Date(now); m.setMonth(m.getMonth()-(11-i));
    return { month:months[m.getMonth()], visitors:rand(3800,9500), enrollments:rand(55,210) };
  });

  const popularCourses = db.prepare(`SELECT title AS name, enrolled_count AS enrollments, review_count AS views FROM courses WHERE is_active=1 AND deleted_at IS NULL ORDER BY enrolled_count DESC LIMIT 6`).all();
  const topPages = [
    { label:'Home',            path:'/',                            views:8920 },
    { label:'Courses',         path:'/courses',                     views:5640 },
    { label:'Minecraft Course',path:'/courses/minecraft-education', views:3240 },
    { label:'About',           path:'/about',                       views:2180 },
    { label:'Locations',       path:'/locations',                   views:1940 },
    { label:'Contact',         path:'/contact',                     views:1720 },
    { label:'Franchise',       path:'/franchise',                   views:1340 },
    { label:'Events',          path:'/events',                      views: 980 },
  ];
  const maxViews = topPages[0].views;

  const upcomingClasses = [
    { course:'Minecraft Education', level:'Beginner',     day:'Tue', time:'15:00–16:30', students:8 },
    { course:'Scratch Animation',   level:'Intermediate', day:'Thu', time:'16:00–17:30', students:6 },
    { course:'3D Printing',         level:'Advanced',     day:'Wed', time:'15:30–17:00', students:5 },
    { course:'Robotics & Coding',   level:'Beginner',     day:'Sat', time:'10:30–12:00', students:10 },
  ];

  res.json({
    success: true,
    data: {
      stats: {
        totalEnrollments:    12847,
        newEnrollmentsMonth: 284,
        totalVisitors:       48920,
        visitorsToday:       dailyVisitors[29].visitors,
        contactRequests:     totalContacts,
        newContactsToday,
        newsletterSubscribers: totalSubscribers,
        totalEvents,
        publishedEvents,
        totalPosts,
        totalMedia,
        activeCourses:       totalCourses,
        totalLocations,
        franchiseRequests:   23,
        upcomingClassesCount:18,
      },
      charts: {
        dailyVisitors, weeklyEnrollments, monthlyData, popularCourses,
        topPages: topPages.map(p=>({ ...p, pct:Math.round((p.views/maxViews)*100) })),
      },
      recentActivities,
      upcomingClasses,
      upcomingEvents,
    },
  });
};

module.exports = { getStats };
