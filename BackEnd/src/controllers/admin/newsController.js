const { v4: uuidv4 } = require('uuid');
const db = require('../../config/db');

const CATEGORIES = ['Announcements','Education','Events','STEM','Success Stories','Updates','Tips & Guides'];

function slugify(t) {
  return t.toLowerCase().replace(/[^a-z0-9\s-]/g,'').replace(/\s+/g,'-').replace(/-+/g,'-').replace(/^-+|-+$/g,'');
}
function uniqueSlug(base) {
  let slug = base, i = 1;
  while (db.prepare(`SELECT id FROM blog_posts WHERE slug=?`).get(slug)) slug = `${base}-${i++}`;
  return slug;
}
function parseTags(raw) {
  if (Array.isArray(raw)) return raw.map(t=>t.trim()).filter(Boolean);
  if (typeof raw==='string') return raw.split(',').map(t=>t.trim()).filter(Boolean);
  return [];
}
function getTags(postId) {
  return db.prepare(`SELECT tag FROM blog_post_tags WHERE post_id=?`).all(postId).map(r=>r.tag);
}
function rowToPost(row) {
  if (!row) return null;
  return { ...row, tags: getTags(row.id), featuredImage: row.featured_image_url };
}

exports.getCategories = (_req, res) => res.json({ success:true, data:CATEGORIES });

exports.list = (req, res) => {
  const { status, category, search, page=1, limit=20 } = req.query;
  const where = [`deleted_at IS NULL`]; const params = [];
  if (status   && status!=='all')   { where.push(`status=?`);    params.push(status); }
  if (category && category!=='all') { where.push(`category=?`);  params.push(category); }
  if (search) { where.push(`(title LIKE ? OR excerpt LIKE ?)`); const q=`%${search}%`; params.push(q,q); }
  const whereStr = where.join(' AND ');
  const total = db.prepare(`SELECT COUNT(*) AS n FROM blog_posts WHERE ${whereStr}`).get(...params).n;
  const offset = (Number(page)-1)*Number(limit);
  const rows   = db.prepare(`SELECT * FROM blog_posts WHERE ${whereStr} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, Number(limit), offset).map(rowToPost);
  res.json({ success:true, data:rows, total, categories:CATEGORIES });
};

exports.getOne = (req, res) => {
  const row = db.prepare(`SELECT * FROM blog_posts WHERE id=? AND deleted_at IS NULL`).get(req.params.id);
  if (!row) return res.status(404).json({ success:false, message:'Post not found' });
  res.json({ success:true, data:rowToPost(row), categories:CATEGORIES });
};

exports.create = (req, res) => {
  const { title, slug, content, excerpt, category, tags, seoTitle, metaDescription, status, scheduledAt } = req.body;
  if (!title) return res.status(400).json({ success:false, message:'Title is required' });
  const id           = uuidv4();
  const finalSlug    = uniqueSlug(slug || slugify(title));
  const nowPublished = status==='published';
  const imgUrl       = req.file ? `/uploads/images/${req.file.filename}` : null;
  db.prepare(`INSERT INTO blog_posts (id,slug,title,content,excerpt,category,featured_image_url,author_id,author_name,status,scheduled_at,published_at,views_count,meta_title,meta_description) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,0,?,?)`)
    .run(id, finalSlug, title, content||'', excerpt||'', category||'Uncategorized', imgUrl, req.admin?.id||null, req.admin?.name||'Admin', status||'draft', scheduledAt||null, nowPublished?new Date().toISOString():null, seoTitle||title, metaDescription||excerpt||'');
  parseTags(tags).forEach(t=>db.prepare(`INSERT OR IGNORE INTO blog_post_tags (post_id,tag) VALUES (?,?)`).run(id,t));
  res.status(201).json({ success:true, data:rowToPost(db.prepare(`SELECT * FROM blog_posts WHERE id=?`).get(id)) });
};

exports.update = (req, res) => {
  const post = db.prepare(`SELECT * FROM blog_posts WHERE id=? AND deleted_at IS NULL`).get(req.params.id);
  if (!post) return res.status(404).json({ success:false, message:'Post not found' });
  const { title, slug, content, excerpt, category, tags, seoTitle, metaDescription, status, scheduledAt } = req.body;
  const wasPublished = post.status==='published';
  const nowPublished = (status||post.status)==='published';
  const imgUrl = req.file ? `/uploads/images/${req.file.filename}` : post.featured_image_url;
  const finalSlug = slug ? uniqueSlug(slug) : (title ? uniqueSlug(slugify(title)) : post.slug);
  db.prepare(`UPDATE blog_posts SET title=?,slug=?,content=?,excerpt=?,category=?,featured_image_url=?,status=?,scheduled_at=?,published_at=?,meta_title=?,meta_description=?,updated_at=datetime('now') WHERE id=?`)
    .run(title??post.title, finalSlug, content??post.content, excerpt??post.excerpt, category??post.category, imgUrl, status??post.status, scheduledAt??post.scheduled_at, (!wasPublished&&nowPublished)?new Date().toISOString():post.published_at, seoTitle??post.meta_title, metaDescription??post.meta_description, post.id);
  if (tags!==undefined) {
    db.prepare(`DELETE FROM blog_post_tags WHERE post_id=?`).run(post.id);
    parseTags(tags).forEach(t=>db.prepare(`INSERT OR IGNORE INTO blog_post_tags (post_id,tag) VALUES (?,?)`).run(post.id,t));
  }
  res.json({ success:true, data:rowToPost(db.prepare(`SELECT * FROM blog_posts WHERE id=?`).get(post.id)) });
};

exports.deletePost = (req, res) => {
  const post = db.prepare(`SELECT id FROM blog_posts WHERE id=? AND deleted_at IS NULL`).get(req.params.id);
  if (!post) return res.status(404).json({ success:false, message:'Post not found' });
  db.prepare(`UPDATE blog_posts SET deleted_at=datetime('now') WHERE id=?`).run(post.id);
  res.json({ success:true, message:'Post deleted' });
};
