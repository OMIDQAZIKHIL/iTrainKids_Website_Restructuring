const Database = require('better-sqlite3');
const path     = require('path');

const dbPath = path.resolve(__dirname, '../../database.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');   // better write performance
db.pragma('foreign_keys = ON');    // enforce FK constraints

module.exports = db;
