const { submissions } = require('../contactController');

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const getStats = (req, res) => {
  const now    = new Date();
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  const dailyVisitors = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now); d.setDate(d.getDate() - (29 - i));
    return { date: d.toLocaleDateString('en-GB', { day:'2-digit', month:'short' }), visitors: rand(140,420), pageViews: rand(380,1100) };
  });

  const weeklyEnrollments = Array.from({ length: 12 }, (_, i) => ({
    week: `W${i + 1}`, visitors: rand(900,2400), enrollments: rand(12,55),
  }));

  const monthlyData = Array.from({ length: 12 }, (_, i) => {
    const m = new Date(now); m.setMonth(m.getMonth() - (11 - i));
    return { month: months[m.getMonth()], visitors: rand(3800,9500), enrollments: rand(55,210) };
  });

  const popularCourses = [
    { name: 'Minecraft Education', views: 3240, enrollments: 142 },
    { name: 'Scratch Animation',   views: 2890, enrollments: 118 },
    { name: 'Robotics & Coding',   views: 2340, enrollments:  95 },
    { name: 'Web Development',     views: 2100, enrollments:  87 },
    { name: '3D Printing',         views: 1780, enrollments:  73 },
    { name: 'MIT App Inventor',    views: 1560, enrollments:  61 },
  ];

  const topPages = [
    { label: 'Home',              path: '/',                              views: 8920 },
    { label: 'Courses',           path: '/courses',                       views: 5640 },
    { label: 'Minecraft Course',  path: '/courses/minecraft-education',   views: 3240 },
    { label: 'About',             path: '/about',                         views: 2180 },
    { label: 'Locations',         path: '/locations',                     views: 1940 },
    { label: 'Contact',           path: '/contact',                       views: 1720 },
    { label: 'Franchise',         path: '/franchise',                     views: 1340 },
    { label: 'Events',            path: '/events',                        views:  980 },
  ];
  const maxViews = topPages[0].views;

  const recentActivities = [
    { type: 'enrollment', text: 'New enrollment: Minecraft Education (Beginner)', time: '2 min ago'  },
    { type: 'contact',    text: 'Contact request from Aishah Rahman',             time: '15 min ago' },
    { type: 'enrollment', text: 'New enrollment: Scratch Animation (Intermediate)', time: '1 hr ago' },
    { type: 'franchise',  text: 'Franchise inquiry from Penang',                  time: '2 hr ago'  },
    { type: 'enrollment', text: 'New enrollment: 3D Printing (Advanced)',          time: '3 hr ago'  },
    { type: 'contact',    text: 'Contact request from Lim Wei Ming',               time: '5 hr ago'  },
    { type: 'enrollment', text: 'New enrollment: Robotics with Coding (Beginner)', time: '6 hr ago'  },
    { type: 'news',       text: 'Blog post published: STEAM Trends 2025',          time: '1 day ago' },
  ];

  const upcomingClasses = [
    { course: 'Minecraft Education', level: 'Beginner',      day: 'Tue', time: '15:00–16:30', students: 8  },
    { course: 'Scratch Animation',   level: 'Intermediate',  day: 'Thu', time: '16:00–17:30', students: 6  },
    { course: '3D Printing',         level: 'Advanced',      day: 'Wed', time: '15:30–17:00', students: 5  },
    { course: 'Robotics & Coding',   level: 'Beginner',      day: 'Sat', time: '10:30–12:00', students: 10 },
  ];

  const upcomingEvents = [
    { name: 'CODELYMPICS 2025',  date: '2025-08-15', location: 'KL Convention Centre', registered: 240 },
    { name: 'STEAM Open Day',    date: '2025-07-20', location: 'All Branches',          registered:  85 },
    { name: 'Robotics Showcase', date: '2025-07-28', location: 'Subang Branch',         registered:  42 },
  ];

  res.json({
    success: true,
    data: {
      stats: {
        totalEnrollments:      12847,
        newEnrollmentsMonth:     284,
        totalVisitors:         48920,
        visitorsToday:         dailyVisitors[29].visitors,
        contactRequests:       submissions.length + 47,
        franchiseRequests:       23,
        upcomingClassesCount:    18,
        activeCourses:           10,
      },
      charts: { dailyVisitors, weeklyEnrollments, monthlyData, popularCourses, topPages: topPages.map(p => ({ ...p, pct: Math.round((p.views / maxViews) * 100) })) },
      recentActivities,
      upcomingClasses,
      upcomingEvents,
    },
  });
};

module.exports = { getStats };
