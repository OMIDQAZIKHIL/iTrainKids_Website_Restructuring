const db = require('../../config/db');

/* ── Countries ──────────────────────────────────────────────── */

exports.listCountries = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT c.id, c.name, c.code, c.is_active, c.sort_order, c.created_at,
              COUNT(b.id) AS branch_count
       FROM countries c
       LEFT JOIN branches b ON b.country_id = c.id
       GROUP BY c.id
       ORDER BY c.sort_order, c.name`
    );
    res.json({ success: true, data: rows });
  } catch (e) {
    console.error('listCountries:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load countries.' });
  }
};

exports.createCountry = async (req, res) => {
  const { name, code, sort_order = 0 } = req.body;
  if (!name || !code) {
    return res.status(422).json({ success: false, message: 'Name and code are required.' });
  }
  try {
    const [result] = await db.execute(
      `INSERT INTO countries (name, code, sort_order) VALUES (?, ?, ?)`,
      [name.trim(), code.trim().toUpperCase(), sort_order]
    );
    const [[row]] = await db.execute(`SELECT * FROM countries WHERE id = ?`, [result.insertId]);
    res.status(201).json({ success: true, data: row });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'A country with this code already exists.' });
    }
    console.error('createCountry:', e.message);
    res.status(500).json({ success: false, message: 'Failed to create country.' });
  }
};

exports.updateCountry = async (req, res) => {
  const { id } = req.params;
  const { name, code, is_active, sort_order } = req.body;
  try {
    const [[existing]] = await db.execute(`SELECT id FROM countries WHERE id = ?`, [id]);
    if (!existing) return res.status(404).json({ success: false, message: 'Country not found.' });

    const fields = [];
    const params = [];
    if (name       !== undefined) { fields.push('name = ?');       params.push(name.trim()); }
    if (code       !== undefined) { fields.push('code = ?');       params.push(code.trim().toUpperCase()); }
    if (is_active  !== undefined) { fields.push('is_active = ?');  params.push(is_active ? 1 : 0); }
    if (sort_order !== undefined) { fields.push('sort_order = ?'); params.push(sort_order); }

    if (fields.length === 0) return res.status(400).json({ success: false, message: 'No fields to update.' });

    params.push(id);
    await db.execute(`UPDATE countries SET ${fields.join(', ')} WHERE id = ?`, params);
    const [[row]] = await db.execute(`SELECT * FROM countries WHERE id = ?`, [id]);
    res.json({ success: true, data: row });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'A country with this code already exists.' });
    }
    console.error('updateCountry:', e.message);
    res.status(500).json({ success: false, message: 'Failed to update country.' });
  }
};

exports.deleteCountry = async (req, res) => {
  const { id } = req.params;
  try {
    const [[existing]] = await db.execute(`SELECT id FROM countries WHERE id = ?`, [id]);
    if (!existing) return res.status(404).json({ success: false, message: 'Country not found.' });

    const [[{ n }]] = await db.execute(`SELECT COUNT(*) AS n FROM branches WHERE country_id = ?`, [id]);
    if (n > 0) {
      return res.status(409).json({ success: false, message: 'Cannot delete country while it has branches. Remove all branches first.' });
    }

    await db.execute(`DELETE FROM countries WHERE id = ?`, [id]);
    res.json({ success: true, message: 'Country deleted.' });
  } catch (e) {
    console.error('deleteCountry:', e.message);
    res.status(500).json({ success: false, message: 'Failed to delete country.' });
  }
};

/* ── Branches ───────────────────────────────────────────────── */

exports.listBranches = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT b.id, b.country_id, b.name, b.is_active, b.sort_order, b.created_at,
              c.name AS country_name,
              (SELECT COUNT(*) FROM users u WHERE u.branch_id = b.id AND u.deleted_at IS NULL) AS staff_count
       FROM branches b
       LEFT JOIN countries c ON c.id = b.country_id
       ORDER BY b.country_id, b.sort_order, b.name`
    );
    res.json({ success: true, data: rows });
  } catch (e) {
    console.error('listBranches:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load branches.' });
  }
};

exports.createBranch = async (req, res) => {
  const { country_id, name, sort_order = 0 } = req.body;
  if (!country_id || !name) {
    return res.status(422).json({ success: false, message: 'Country and name are required.' });
  }
  try {
    const [[country]] = await db.execute(`SELECT id FROM countries WHERE id = ?`, [country_id]);
    if (!country) return res.status(404).json({ success: false, message: 'Country not found.' });

    const [result] = await db.execute(
      `INSERT INTO branches (country_id, name, sort_order) VALUES (?, ?, ?)`,
      [country_id, name.trim(), sort_order]
    );
    const [[row]] = await db.execute(
      `SELECT b.*, c.name AS country_name FROM branches b LEFT JOIN countries c ON c.id = b.country_id WHERE b.id = ?`,
      [result.insertId]
    );
    res.status(201).json({ success: true, data: row });
  } catch (e) {
    console.error('createBranch:', e.message);
    res.status(500).json({ success: false, message: 'Failed to create branch.' });
  }
};

exports.updateBranch = async (req, res) => {
  const { id } = req.params;
  const { name, is_active, sort_order } = req.body;
  try {
    const [[existing]] = await db.execute(`SELECT id FROM branches WHERE id = ?`, [id]);
    if (!existing) return res.status(404).json({ success: false, message: 'Branch not found.' });

    const fields = [];
    const params = [];
    if (name       !== undefined) { fields.push('name = ?');       params.push(name.trim()); }
    if (is_active  !== undefined) { fields.push('is_active = ?');  params.push(is_active ? 1 : 0); }
    if (sort_order !== undefined) { fields.push('sort_order = ?'); params.push(sort_order); }

    if (fields.length === 0) return res.status(400).json({ success: false, message: 'No fields to update.' });

    params.push(id);
    await db.execute(`UPDATE branches SET ${fields.join(', ')} WHERE id = ?`, params);
    const [[row]] = await db.execute(
      `SELECT b.*, c.name AS country_name FROM branches b LEFT JOIN countries c ON c.id = b.country_id WHERE b.id = ?`,
      [id]
    );
    res.json({ success: true, data: row });
  } catch (e) {
    console.error('updateBranch:', e.message);
    res.status(500).json({ success: false, message: 'Failed to update branch.' });
  }
};

exports.deleteBranch = async (req, res) => {
  const { id } = req.params;
  try {
    const [[existing]] = await db.execute(`SELECT id FROM branches WHERE id = ?`, [id]);
    if (!existing) return res.status(404).json({ success: false, message: 'Branch not found.' });

    const [[{ n }]] = await db.execute(
      `SELECT COUNT(*) AS n FROM users WHERE branch_id = ? AND deleted_at IS NULL`, [id]
    );
    if (n > 0) {
      return res.status(409).json({ success: false, message: `Cannot delete branch: ${n} staff member(s) are assigned to it.` });
    }

    await db.execute(`DELETE FROM branches WHERE id = ?`, [id]);
    res.json({ success: true, message: 'Branch deleted.' });
  } catch (e) {
    console.error('deleteBranch:', e.message);
    res.status(500).json({ success: false, message: 'Failed to delete branch.' });
  }
};
