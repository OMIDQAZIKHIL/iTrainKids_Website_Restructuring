const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host:               process.env.DB_HOST || 'localhost',
  port:    parseInt(process.env.DB_PORT   || '3306'),
  user:               process.env.DB_USER || 'root',
  password:           process.env.DB_PASS || '',
  database:           process.env.DB_NAME || 'itrainkids',
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
  timezone:           'Z',      // store/read all datetimes as UTC
  decimalNumbers:     true,     // return DECIMAL columns as JS numbers
  charset:            'utf8mb4',
});

module.exports = pool;
