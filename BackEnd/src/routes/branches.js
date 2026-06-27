const express = require('express');
const router  = express.Router();
const db      = require('../config/db');

/* GET /api/branches — public, no auth */
router.get('/', async (req, res) => {
  try {
    const [countries] = await db.execute(
      `SELECT id, name, code FROM countries WHERE is_active = 1 ORDER BY sort_order, name`
    );
    const [branches] = await db.execute(
      `SELECT id, country_id, name FROM branches WHERE is_active = 1 ORDER BY country_id, sort_order, name`
    );
    res.json({ success: true, countries, branches });
  } catch (e) {
    console.error('branches.get:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load branches.' });
  }
});

module.exports = router;
