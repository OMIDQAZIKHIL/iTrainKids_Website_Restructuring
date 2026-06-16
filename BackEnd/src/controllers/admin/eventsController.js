const { v4: uuidv4 } = require('uuid');

const events = [
  {
    id: uuidv4(),
    title: 'iTrainKids Coding Bootcamp 2025',
    description: '<p>Join us for an exciting <strong>3-day coding bootcamp</strong> designed for children aged 7–14. Learn the fundamentals of programming through games and creative projects.</p><ul><li>Hands-on coding sessions</li><li>Build real apps</li><li>Certificate of completion</li></ul>',
    date: '2025-08-15',
    time: '09:00',
    endTime: '17:00',
    venue: 'Kuala Lumpur Convention Centre, Hall 3',
    registrationLink: 'https://forms.itrainkids.com/register',
    banner: null,
    gallery: [],
    status: 'draft',
    featured: false,
    capacity: 50,
    registered: 32,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: uuidv4(),
    title: 'STEM Workshop — Robotics Day',
    description: '<p>A <strong>hands-on robotics workshop</strong> where kids build and program their own robots using LEGO Mindstorms EV3.</p>',
    date: '2025-09-20',
    time: '10:00',
    endTime: '15:00',
    venue: 'Petaling Jaya Branch',
    registrationLink: '',
    banner: null,
    gallery: [],
    status: 'draft',
    featured: false,
    capacity: 30,
    registered: 0,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

function parseGallery(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean);
  if (typeof raw === 'string') {
    try { return JSON.parse(raw); } catch { return raw.split(',').map(s => s.trim()).filter(Boolean); }
  }
  return [];
}

/* Public — only published events, no auth */
exports.listPublic = (req, res) => {
  const { search, limit = 50 } = req.query;
  let data = events.filter(e => e.status === 'published');
  if (search) {
    const q = search.toLowerCase();
    data = data.filter(e => e.title.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q));
  }
  data.sort((a, b) => new Date(a.date) - new Date(b.date)); // soonest first
  res.json({ success: true, data: data.slice(0, Number(limit)), total: data.length });
};

exports.getOnePublic = (req, res) => {
  const ev = events.find(e => e.id === req.params.id && e.status === 'published');
  if (!ev) return res.status(404).json({ success: false, message: 'Event not found' });
  res.json({ success: true, data: ev });
};

/* Admin — all events */
exports.list = (req, res) => {
  const { status, search, page = 1, limit = 20 } = req.query;
  let data = [...events];
  if (status && status !== 'all') data = data.filter(e => e.status === status);
  if (search) {
    const q = search.toLowerCase();
    data = data.filter(e =>
      e.title.toLowerCase().includes(q) ||
      e.venue.toLowerCase().includes(q)
    );
  }
  data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const total  = data.length;
  const offset = (Number(page) - 1) * Number(limit);
  res.json({ success: true, data: data.slice(offset, offset + Number(limit)), total });
};

exports.getOne = (req, res) => {
  const ev = events.find(e => e.id === req.params.id);
  if (!ev) return res.status(404).json({ success: false, message: 'Event not found' });
  res.json({ success: true, data: ev });
};

exports.create = (req, res) => {
  const {
    title, description, date, time, endTime, venue,
    registrationLink, status, featured, capacity, banner: bodyBanner, gallery: bodyGallery,
  } = req.body;
  if (!title || !date) return res.status(400).json({ success: false, message: 'Title and date are required' });

  // Banner: prefer uploaded file, fall back to URL sent in body (from media library)
  const bannerUrl = req.file
    ? `/uploads/images/${req.file.filename}`
    : (bodyBanner || null);

  const ev = {
    id: uuidv4(),
    title,
    description:      description      || '',
    date,
    time:             time             || '',
    endTime:          endTime          || '',
    venue:            venue            || '',
    registrationLink: registrationLink || '',
    banner:           bannerUrl,
    gallery:          parseGallery(bodyGallery),
    status:           status           || 'draft',
    featured:         featured === 'true' || featured === true,
    capacity:         parseInt(capacity) || 0,
    registered:       0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  events.unshift(ev);
  res.status(201).json({ success: true, data: ev });
};

exports.update = (req, res) => {
  const idx = events.findIndex(e => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Event not found' });

  const {
    title, description, date, time, endTime, venue,
    registrationLink, status, featured, capacity, banner: bodyBanner, gallery: bodyGallery,
  } = req.body;

  // Banner: prefer new upload → body URL → keep existing
  const bannerUrl = req.file
    ? `/uploads/images/${req.file.filename}`
    : (bodyBanner !== undefined ? (bodyBanner || null) : events[idx].banner);

  events[idx] = {
    ...events[idx],
    title:            title            ?? events[idx].title,
    description:      description      ?? events[idx].description,
    date:             date             ?? events[idx].date,
    time:             time             ?? events[idx].time,
    endTime:          endTime          ?? events[idx].endTime,
    venue:            venue            ?? events[idx].venue,
    registrationLink: registrationLink ?? events[idx].registrationLink,
    status:           status           ?? events[idx].status,
    featured:         featured !== undefined ? (featured === 'true' || featured === true) : events[idx].featured,
    capacity:         capacity !== undefined ? parseInt(capacity) : events[idx].capacity,
    banner:           bannerUrl,
    gallery:          bodyGallery !== undefined ? parseGallery(bodyGallery) : events[idx].gallery,
    updatedAt: new Date().toISOString(),
  };
  res.json({ success: true, data: events[idx] });
};

/* Add gallery images — accepts both file uploads AND URL array in body */
exports.addGallery = (req, res) => {
  const idx = events.findIndex(e => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Event not found' });

  const fileUrls = (req.files || []).map(f => `/uploads/images/${f.filename}`);
  const bodyUrls = parseGallery(req.body.urls);
  const newImages = [...fileUrls, ...bodyUrls].filter(Boolean);

  events[idx].gallery   = [...events[idx].gallery, ...newImages];
  events[idx].updatedAt = new Date().toISOString();
  res.json({ success: true, data: events[idx] });
};

exports.removeGalleryImage = (req, res) => {
  const idx = events.findIndex(e => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Event not found' });
  const { imageUrl } = req.body;
  events[idx].gallery   = events[idx].gallery.filter(img => img !== imageUrl);
  events[idx].updatedAt = new Date().toISOString();
  res.json({ success: true, data: events[idx] });
};

exports.setStatus = (req, res) => {
  const idx = events.findIndex(e => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Event not found' });
  const { status } = req.body;
  if (!['published', 'draft', 'unpublished'].includes(status))
    return res.status(400).json({ success: false, message: 'Invalid status' });
  events[idx].status    = status;
  events[idx].updatedAt = new Date().toISOString();
  res.json({ success: true, data: events[idx] });
};

exports.deleteEvent = (req, res) => {
  const idx = events.findIndex(e => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Event not found' });
  events.splice(idx, 1);
  res.json({ success: true, message: 'Event deleted' });
};
