const { v4: uuidv4 } = require('uuid');

function slugify(text) {
  return text.toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseTags(raw) {
  if (Array.isArray(raw)) return raw.map(t => t.trim()).filter(Boolean);
  if (typeof raw === 'string') return raw.split(',').map(t => t.trim()).filter(Boolean);
  return [];
}

const CATEGORIES = [
  'Announcements', 'Education', 'Events', 'STEM', 'Success Stories', 'Updates', 'Tips & Guides',
];

const posts = [
  {
    id: uuidv4(),
    title: 'iTrainKids Launches New AI Coding Programme for Kids',
    slug: 'itrainkids-launches-new-ai-coding-programme',
    content: '<h2>Exciting News!</h2><p>We are thrilled to announce the launch of our brand new <strong>AI and Machine Learning</strong> programme designed specifically for children aged 10–16. This cutting-edge curriculum will teach kids how to build intelligent applications using Python, TensorFlow, and more.</p><p>The programme is available across all our branches starting September 2025.</p>',
    excerpt: 'Discover our new AI & Machine Learning programme designed for children aged 10–16.',
    category: 'Announcements',
    tags: ['AI', 'Coding', 'STEM', 'Kids'],
    seoTitle: 'iTrainKids Launches AI Coding Programme | iTrainKids Malaysia',
    metaDescription: 'iTrainKids Malaysia announces a new AI & Machine Learning programme for children aged 10–16. Enrol today!',
    featuredImage: null,
    status: 'draft',
    scheduledAt: null,
    publishedAt: null,
    author: 'Super Admin',
    views: 342,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: uuidv4(),
    title: '5 Reasons Why Coding is the Most Important Skill for the Next Generation',
    slug: '5-reasons-why-coding-most-important-skill',
    content: '<p>In today\'s rapidly evolving digital landscape, coding has emerged as one of the most critical skills for the next generation. Here are 5 compelling reasons why every child should learn to code.</p><h2>1. Problem-Solving Skills</h2><p>Coding teaches children to break down complex problems into smaller, manageable pieces.</p><h2>2. Creativity</h2><p>Programming is a creative outlet — kids can build games, apps, and websites that express their ideas.</p>',
    excerpt: 'Discover why coding skills are essential for children growing up in a digital world.',
    category: 'Education',
    tags: ['Coding', 'Education', 'Future Skills'],
    seoTitle: '5 Reasons Why Coding is Essential for Kids | iTrainKids',
    metaDescription: 'Learn why coding is one of the most important skills for children and how iTrainKids helps them learn it.',
    featuredImage: null,
    status: 'draft',
    scheduledAt: null,
    publishedAt: null,
    author: 'Super Admin',
    views: 0,
    createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
];

exports.list = (req, res) => {
  const { status, category, search, page = 1, limit = 20 } = req.query;
  let data = [...posts];
  if (status   && status   !== 'all') data = data.filter(p => p.status   === status);
  if (category && category !== 'all') data = data.filter(p => p.category === category);
  if (search) {
    const q = search.toLowerCase();
    data = data.filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.excerpt.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  }
  data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const total  = data.length;
  const offset = (Number(page) - 1) * Number(limit);
  res.json({ success: true, data: data.slice(offset, offset + Number(limit)), total, categories: CATEGORIES });
};

exports.getOne = (req, res) => {
  const post = posts.find(p => p.id === req.params.id);
  if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
  res.json({ success: true, data: post, categories: CATEGORIES });
};

exports.create = (req, res) => {
  const { title, slug, content, excerpt, category, tags, seoTitle, metaDescription, status, scheduledAt } = req.body;
  if (!title) return res.status(400).json({ success: false, message: 'Title is required' });

  const nowPublished = status === 'published';
  const post = {
    id: uuidv4(),
    title,
    slug:            slug            || slugify(title),
    content:         content         || '',
    excerpt:         excerpt         || '',
    category:        category        || 'Uncategorized',
    tags:            parseTags(tags),
    seoTitle:        seoTitle        || title,
    metaDescription: metaDescription || excerpt || '',
    featuredImage:   req.file ? `/uploads/images/${req.file.filename}` : null,
    status:          status          || 'draft',
    scheduledAt:     scheduledAt     || null,
    publishedAt:     nowPublished ? new Date().toISOString() : null,
    author:          req.admin?.name || 'Admin',
    views:           0,
    createdAt:  new Date().toISOString(),
    updatedAt:  new Date().toISOString(),
  };
  posts.unshift(post);
  res.status(201).json({ success: true, data: post });
};

exports.update = (req, res) => {
  const idx = posts.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Post not found' });

  const { title, slug, content, excerpt, category, tags, seoTitle, metaDescription, status, scheduledAt } = req.body;
  const wasPublished = posts[idx].status === 'published';
  const nowPublished = status === 'published';

  posts[idx] = {
    ...posts[idx],
    title:           title           ?? posts[idx].title,
    slug:            slug            || (title ? slugify(title) : posts[idx].slug),
    content:         content         ?? posts[idx].content,
    excerpt:         excerpt         ?? posts[idx].excerpt,
    category:        category        ?? posts[idx].category,
    tags:            tags !== undefined ? parseTags(tags) : posts[idx].tags,
    seoTitle:        seoTitle        ?? posts[idx].seoTitle,
    metaDescription: metaDescription ?? posts[idx].metaDescription,
    featuredImage:   req.file ? `/uploads/images/${req.file.filename}` : posts[idx].featuredImage,
    status:          status          ?? posts[idx].status,
    scheduledAt:     scheduledAt     ?? posts[idx].scheduledAt,
    publishedAt:     (!wasPublished && nowPublished) ? new Date().toISOString() : posts[idx].publishedAt,
    updatedAt:       new Date().toISOString(),
  };
  res.json({ success: true, data: posts[idx] });
};

exports.deletePost = (req, res) => {
  const idx = posts.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Post not found' });
  posts.splice(idx, 1);
  res.json({ success: true, message: 'Post deleted' });
};

exports.getCategories = (req, res) => {
  res.json({ success: true, data: CATEGORIES });
};
