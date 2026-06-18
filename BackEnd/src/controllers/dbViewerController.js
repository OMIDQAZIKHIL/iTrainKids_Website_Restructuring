const db   = require('../config/db');
const path = require('path');
const fs   = require('fs');
const { v4: uuidv4 } = require('uuid');

const MODULE_MAP = {
  'users':                  'Identity & Auth',
  'roles':                  'Identity & Auth',
  'user_roles':             'Identity & Auth',
  'refresh_tokens':         'Identity & Auth',
  'password_resets':        'Identity & Auth',
  'contact_submissions':    'Contacts & Newsletter',
  'newsletter_subscribers': 'Contacts & Newsletter',
  'locations':              'Locations',
  'course_categories':      'Courses',
  'courses':                'Courses',
  'events':                 'Events',
  'event_gallery_images':   'Events',
  'event_attachments':      'Events',
  'blog_categories':        'Blog / CMS',
  'blog_tags':              'Blog / CMS',
  'blog_posts':             'Blog / CMS',
  'blog_post_tags':         'Blog / CMS',
  'media_folders':          'Media Library',
  'media_files':            'Media Library',
  'franchise_enquiries':    'Franchise',
  'page_views':             'Analytics & Audit',
  'audit_logs':             'Analytics & Audit',
  'system_settings':        'Analytics & Audit',
};

const MODULE_ICONS = {
  'Identity & Auth':        '🔐',
  'Contacts & Newsletter':  '📬',
  'Locations':              '📍',
  'Courses':                '📚',
  'Events':                 '🎪',
  'Blog / CMS':             '📝',
  'Media Library':          '🖼️',
  'Franchise':              '🏪',
  'Analytics & Audit':      '📊',
};

// ── Helpers ───────────────────────────────────────────────────
function getTableList() {
  return db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name`).all();
}
function getColDefs(name) {
  return db.prepare(`PRAGMA table_info("${name}")`).all();
}
function nowStr() {
  return new Date().toISOString().replace('T', ' ').substring(0, 19);
}

// ── HTML ──────────────────────────────────────────────────────
exports.serveHtml = (_req, res) => {
  res.sendFile(path.join(__dirname, '../../public/db-viewer.html'));
};

// ── Overview ──────────────────────────────────────────────────
exports.overview = (_req, res) => {
  const tables  = getTableList();
  const dbPath  = path.join(__dirname, '../../database.db');
  const dbSize  = fs.existsSync(dbPath) ? (fs.statSync(dbPath).size / 1024).toFixed(1) + ' KB' : 'N/A';

  const tableList = tables.map(({ name }) => {
    const count  = db.prepare(`SELECT COUNT(*) AS n FROM "${name}"`).get().n;
    const module = MODULE_MAP[name] || 'Other';
    return { name, rowCount: count, module, icon: MODULE_ICONS[module] || '📋' };
  });

  const totalRows   = tableList.reduce((s, t) => s + t.rowCount, 0);
  const byModule    = {};
  tableList.forEach(t => {
    if (!byModule[t.module]) byModule[t.module] = [];
    byModule[t.module].push(t);
  });

  res.json({ success: true, data: {
    tableCount: tables.length,
    totalRows,
    moduleCount: Object.keys(byModule).length,
    dbSize,
    tables: tableList,
    byModule,
  }});
};

// ── List tables ───────────────────────────────────────────────
exports.listTables = (_req, res) => {
  const tables = getTableList();
  const list   = tables.map(({ name }) => {
    const count = db.prepare(`SELECT COUNT(*) AS n FROM "${name}"`).get().n;
    return { name, rowCount: count, module: MODULE_MAP[name] || 'Other' };
  });
  res.json({ success: true, data: list });
};

// ── Table schema ──────────────────────────────────────────────
exports.tableSchema = (req, res) => {
  const { name } = req.params;
  const exists = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`).get(name);
  if (!exists) return res.status(404).json({ success: false, message: 'Table not found' });

  const columns  = getColDefs(name);
  const fks      = db.prepare(`PRAGMA foreign_key_list("${name}")`).all();
  const indexes  = db.prepare(`PRAGMA index_list("${name}")`).all().map(idx => ({
    ...idx,
    columns: db.prepare(`PRAGMA index_info("${idx.name}")`).all().map(c => c.name),
  }));
  const rowCount  = db.prepare(`SELECT COUNT(*) AS n FROM "${name}"`).get().n;
  const createSql = db.prepare(`SELECT sql FROM sqlite_master WHERE type='table' AND name=?`).get(name)?.sql || '';

  res.json({ success: true, data: {
    name, columns, foreignKeys: fks, indexes, rowCount, createSql,
    module: MODULE_MAP[name] || 'Other',
  }});
};

// ── Table data (with sort + search + pagination) ───────────────
exports.tableData = (req, res) => {
  const { name } = req.params;
  const exists = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`).get(name);
  if (!exists) return res.status(404).json({ success: false, message: 'Table not found' });

  const { page=1, limit=25, search='', col='', sortBy='', sortDir='asc' } = req.query;
  const offset = (Number(page) - 1) * Number(limit);

  const allCols = getColDefs(name);
  const colNames = allCols.map(c => c.name);
  const safeSort  = sortBy && colNames.includes(sortBy) ? `"${sortBy}"` : 'rowid';
  const dir       = sortDir.toLowerCase() === 'desc' ? 'DESC' : 'ASC';

  let whereSql = '';
  const params = [];
  if (search) {
    if (col && colNames.includes(col)) {
      whereSql = `WHERE CAST("${col}" AS TEXT) LIKE ?`;
      params.push(`%${search}%`);
    } else {
      // Search across all columns
      const clauses = colNames.map(c => `CAST("${c}" AS TEXT) LIKE ?`);
      whereSql = `WHERE (${clauses.join(' OR ')})`;
      colNames.forEach(() => params.push(`%${search}%`));
    }
  }

  const total = db.prepare(`SELECT COUNT(*) AS n FROM "${name}" ${whereSql}`).get(...params).n;
  const rows  = db.prepare(`SELECT * FROM "${name}" ${whereSql} ORDER BY ${safeSort} ${dir} LIMIT ? OFFSET ?`)
    .all(...params, Number(limit), offset);

  res.json({ success: true, data: {
    rows, columns: colNames, columnDefs: allCols, total,
    page: Number(page), limit: Number(limit), sortBy, sortDir: dir,
  }});
};

// ── INSERT row ────────────────────────────────────────────────
exports.insertRow = (req, res) => {
  const { name } = req.params;
  const exists = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`).get(name);
  if (!exists) return res.status(404).json({ success: false, message: 'Table not found' });

  const schema   = getColDefs(name);
  const pkCols   = schema.filter(c => c.pk > 0);
  const colMap   = Object.fromEntries(schema.map(c => [c.name, c]));
  const rowData  = { ...req.body };
  const now      = nowStr();

  // Auto-generate UUID for TEXT PKs
  for (const pk of pkCols) {
    if (!rowData[pk.name] || rowData[pk.name] === '') {
      if (pk.type.toUpperCase() === 'TEXT' || pk.type === '') {
        rowData[pk.name] = uuidv4();
      }
    }
  }

  // Auto-set timestamps
  if (colMap['created_at'] && !rowData['created_at']) rowData['created_at'] = now;
  if (colMap['updated_at'] && !rowData['updated_at']) rowData['updated_at'] = now;
  if (colMap['submitted_at'] && !rowData['submitted_at']) rowData['submitted_at'] = now;

  // Build INSERT (skip empty optional fields so defaults apply)
  const keys = Object.keys(rowData).filter(k => {
    const v = rowData[k];
    if (v === undefined) return false;
    // Keep if it's a PK, required, or has a value
    const col = colMap[k];
    if (!col) return false;
    if (col.pk > 0) return true;
    if (col.notnull && !col.dflt_value) return true;
    return v !== '';
  });

  if (!keys.length) return res.status(400).json({ success: false, message: 'No data to insert' });

  const vals = keys.map(k => {
    const v = rowData[k];
    if (v === '' || v === undefined) return null;
    return v;
  });

  try {
    const sql    = `INSERT INTO "${name}" (${keys.map(k=>`"${k}"`).join(',')}) VALUES (${keys.map(()=>'?').join(',')})`;
    const result = db.prepare(sql).run(...vals);
    let inserted = null;
    if (pkCols.length > 0) {
      const wh = pkCols.map(c => `"${c.name}" = ?`).join(' AND ');
      inserted = db.prepare(`SELECT * FROM "${name}" WHERE ${wh}`).get(...pkCols.map(c => rowData[c.name]));
    }
    if (!inserted && result.lastInsertRowid) {
      inserted = db.prepare(`SELECT * FROM "${name}" WHERE rowid = ?`).get(result.lastInsertRowid);
    }
    res.status(201).json({ success: true, data: inserted || rowData, message: 'Record inserted successfully' });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// ── UPDATE row ────────────────────────────────────────────────
exports.updateRow = (req, res) => {
  const { name } = req.params;
  const exists = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`).get(name);
  if (!exists) return res.status(404).json({ success: false, message: 'Table not found' });

  const { pk, data } = req.body;
  if (!pk || !Object.keys(pk).length)
    return res.status(400).json({ success: false, message: 'Primary key is required' });

  const schema   = getColDefs(name);
  const colNames = schema.map(c => c.name);
  const pkCols   = Object.keys(pk);
  const now      = nowStr();

  const updateData = { ...data };
  if (colNames.includes('updated_at')) updateData['updated_at'] = now;

  const setCols = Object.keys(updateData).filter(k => !pkCols.includes(k) && colNames.includes(k));
  if (!setCols.length) return res.status(400).json({ success: false, message: 'Nothing to update' });

  const setClause   = setCols.map(k => `"${k}" = ?`).join(', ');
  const whereClause = pkCols.map(k => `"${k}" = ?`).join(' AND ');
  const values      = [
    ...setCols.map(k => updateData[k] === '' ? null : updateData[k]),
    ...pkCols.map(k => pk[k]),
  ];

  try {
    db.prepare(`UPDATE "${name}" SET ${setClause} WHERE ${whereClause}`).run(...values);
    const updated = db.prepare(`SELECT * FROM "${name}" WHERE ${whereClause}`)
      .get(...pkCols.map(k => pk[k]));
    res.json({ success: true, data: updated, message: 'Record updated successfully' });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// ── DELETE row ────────────────────────────────────────────────
exports.deleteRow = (req, res) => {
  const { name } = req.params;
  const exists = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`).get(name);
  if (!exists) return res.status(404).json({ success: false, message: 'Table not found' });

  const pk = req.body;
  if (!pk || !Object.keys(pk).length)
    return res.status(400).json({ success: false, message: 'Primary key is required' });

  const pkCols      = Object.keys(pk);
  const whereClause = pkCols.map(k => `"${k}" = ?`).join(' AND ');

  try {
    db.prepare(`DELETE FROM "${name}" WHERE ${whereClause}`).run(...pkCols.map(k => pk[k]));
    res.json({ success: true, message: 'Record deleted successfully' });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// ── SQL Query (read-only) ─────────────────────────────────────
exports.runQuery = (req, res) => {
  const { sql } = req.body;
  if (!sql) return res.status(400).json({ success: false, message: 'SQL is required' });
  const trimmed = sql.trim().toUpperCase();
  if (!trimmed.startsWith('SELECT') && !trimmed.startsWith('PRAGMA')) {
    return res.status(403).json({ success: false, message: 'Only SELECT and PRAGMA queries are allowed.' });
  }
  try {
    const rows    = db.prepare(sql).all();
    const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
    res.json({ success: true, data: { rows, columns, total: rows.length } });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};
