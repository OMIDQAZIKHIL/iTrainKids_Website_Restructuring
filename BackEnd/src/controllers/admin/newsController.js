const { v4: uuidv4 } = require('uuid');
const db = require('../../config/db');

const CATEGORIES = ['Announcements','Education','Events','STEM','Success Stories','Updates','Tips & Guides'];

function slugify(t) {
  return t.toLowerCase().replace(/[^a-z0-9\s-]/g,'').replace(/\s+/g,'-').replace(/-+/g,'-').replace(/^-+|-+$/g,'');
}

async function uniqueSlug(base) {
  let slug = base, i = 1;
  while (true) {
    const [rows] = await db.execute(`SELECT id FROM blog_posts WHERE slug=?`, [slug]);
    if (!rows[0]) break;
    slug = `${base}-${i++}`;
  }
  return slug;
}

function parseTags(raw) {
  if (Array.isArray(raw)) return raw.map(t => t.trim()).filter(Boolean);
  if (typeof raw === 'string') return raw.split(',').map(t => t.trim()).filter(Boolean);
  return [];
}

async function getTags(postId) {
  const [rows] = await db.execute(`SELECT tag FROM blog_post_tags WHERE post_id=?`, [postId]);
  return rows.map(r => r.tag);
}

async function rowToPost(row) {
  if (!row) return null;
  return { ...row, tags: await getTags(row.id), featuredImage: row.featured_image_url };
}

exports.getCategories = (_req, res) => res.json({ success:true, data:CATEGORIES });

exports.list = async (req, res) => {
  const { status, category, search, page=1, limit=20 } = req.query;
  const lim = parseInt(limit) || 20;
  const off = Math.max(0, parseInt(page) - 1) * lim;
  const where = [`deleted_at IS NULL`]; const params = [];
  if (status   && status!=='all')   { where.push(`status=?`);    params.push(status); }
  if (category && category!=='all') { where.push(`category=?`);  params.push(category); }
  if (search) { where.push(`(title LIKE ? OR excerpt LIKE ?)`); const q=`%${search}%`; params.push(q,q); }
  const whereStr = where.join(' AND ');
  const [[{ n: total }]] = await db.execute(`SELECT COUNT(*) AS n FROM blog_posts WHERE ${whereStr}`, params);
  const [rawRows] = await db.execute(`SELECT * FROM blog_posts WHERE ${whereStr} ORDER BY created_at DESC LIMIT ${lim} OFFSET ${off}`, params);
  const rows = await Promise.all(rawRows.map(rowToPost));
  res.json({ success:true, data:rows, total, categories:CATEGORIES });
};

exports.getOne = async (req, res) => {
  const [rows] = await db.execute(`SELECT * FROM blog_posts WHERE id=? AND deleted_at IS NULL`, [req.params.id]);
  const row = rows[0];
  if (!row) return res.status(404).json({ success:false, message:'Post not found' });
  res.json({ success:true, data:await rowToPost(row), categories:CATEGORIES });
};

exports.create = async (req, res) => {
  const { title, slug, content, excerpt, category, tags, seoTitle, metaDescription, status, scheduledAt } = req.body;
  if (!title) return res.status(400).json({ success:false, message:'Title is required' });
  const isStaff   = req.admin?.role === 'admin';
  const finalSt   = isStaff ? 'draft' : (status || 'draft');
  const id        = uuidv4();
  const finalSlug = await uniqueSlug(slug || slugify(title));
  const imgUrl    = req.file ? `/uploads/images/${req.file.filename}` : null;
  await db.execute(
    `INSERT INTO blog_posts (id,slug,title,content,excerpt,category,featured_image_url,author_id,author_name,status,approval_status,scheduled_at,published_at,views_count,meta_title,meta_description) VALUES (?,?,?,?,?,?,?,?,?,?,'draft',?,?,0,?,?)`,
    [id, finalSlug, title, content||'', excerpt||'', category||'Uncategorized', imgUrl, req.admin?.id||null, req.admin?.name||'Admin', finalSt, scheduledAt||null, finalSt==='published'?new Date().toISOString():null, seoTitle||title, metaDescription||excerpt||'']
  );
  for (const t of parseTags(tags)) {
    await db.execute(`INSERT IGNORE INTO blog_post_tags (post_id,tag) VALUES (?,?)`, [id, t]);
  }
  const [newRows] = await db.execute(`SELECT * FROM blog_posts WHERE id=?`, [id]);
  res.status(201).json({ success:true, data:await rowToPost(newRows[0]) });
};

exports.submitForApproval = async (req, res) => {
  const { createSubmission, notifySuperAdmins, logAudit } = require('../../utils/workflow');
  try {
    const [rows] = await db.execute(`SELECT * FROM blog_posts WHERE id=? AND deleted_at IS NULL`, [req.params.id]);
    const post = rows[0];
    if (!post) return res.status(404).json({ success:false, message:'Post not found' });
    if (post.approval_status === 'approved')
      return res.status(400).json({ success:false, message:'This post is already approved and published.' });
    if (post.approval_status === 'pending')
      return res.status(400).json({ success:false, message:'This post is already pending review.' });

    await db.execute(
      `UPDATE blog_posts SET approval_status='pending', submitted_by=?, submitted_at=NOW(), updated_at=NOW() WHERE id=?`,
      [req.admin.id, post.id]
    );
    const submissionId = await createSubmission({
      module: 'news', contentId: post.id,
      contentTitle: post.title, submittedBy: req.admin.id,
    });
    await notifySuperAdmins({
      type: 'submission_pending',
      title: 'New Post Awaiting Approval',
      message: `${req.admin.name} submitted "${post.title}" for review.`,
      module: 'news', contentId: post.id, submissionId,
    });
    await logAudit({ userId: req.admin.id, action: 'content.submitted', entityType: 'news', entityId: post.id,
      newValues: { approval_status: 'pending', title: post.title }, ipAddress: req.ip });

    const [updated] = await db.execute(`SELECT * FROM blog_posts WHERE id=?`, [post.id]);
    res.json({ success:true, data:await rowToPost(updated[0]), message:'Post submitted for approval.' });
  } catch (e) {
    console.error('submitForApproval news:', e.message);
    res.status(500).json({ success:false, message:'Failed to submit for approval.' });
  }
};

exports.update = async (req, res) => {
  const [postRows] = await db.execute(`SELECT * FROM blog_posts WHERE id=? AND deleted_at IS NULL`, [req.params.id]);
  const post = postRows[0];
  if (!post) return res.status(404).json({ success:false, message:'Post not found' });

  const { title, slug, content, excerpt, category, tags, seoTitle, metaDescription, status, scheduledAt } = req.body;
  const isStaff = req.admin?.role === 'admin';
  const finalStatus = isStaff && status === 'published' ? 'draft' : status;
  const wasPublished = post.status === 'published';
  const nowPublished = (finalStatus||post.status) === 'published';
  const imgUrl    = req.file ? `/uploads/images/${req.file.filename}` : post.featured_image_url;
  const finalSlug = slug ? await uniqueSlug(slug) : (title ? await uniqueSlug(slugify(title)) : post.slug);

  await db.execute(
    `UPDATE blog_posts SET title=?,slug=?,content=?,excerpt=?,category=?,featured_image_url=?,status=?,scheduled_at=?,published_at=?,meta_title=?,meta_description=?,updated_at=NOW() WHERE id=?`,
    [title??post.title, finalSlug, content??post.content, excerpt??post.excerpt, category??post.category, imgUrl, finalStatus??post.status, scheduledAt??post.scheduled_at, (!wasPublished&&nowPublished)?new Date().toISOString():post.published_at, seoTitle??post.meta_title, metaDescription??post.meta_description, post.id]
  );
  if (tags !== undefined) {
    await db.execute(`DELETE FROM blog_post_tags WHERE post_id=?`, [post.id]);
    for (const t of parseTags(tags)) {
      await db.execute(`INSERT IGNORE INTO blog_post_tags (post_id,tag) VALUES (?,?)`, [post.id, t]);
    }
  }
  const [updatedRows] = await db.execute(`SELECT * FROM blog_posts WHERE id=?`, [post.id]);
  res.json({ success:true, data:await rowToPost(updatedRows[0]) });
};

exports.deletePost = async (req, res) => {
  const [rows] = await db.execute(`SELECT id FROM blog_posts WHERE id=? AND deleted_at IS NULL`, [req.params.id]);
  const post = rows[0];
  if (!post) return res.status(404).json({ success:false, message:'Post not found' });
  await db.execute(`UPDATE blog_posts SET deleted_at=NOW() WHERE id=?`, [post.id]);
  res.json({ success:true, message:'Post deleted' });
};
