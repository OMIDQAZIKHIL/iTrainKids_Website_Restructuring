const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const admins = [
  {
    id: uuidv4(),
    email: 'admin@itrainkids.com',
    name: 'Super Admin',
    passwordHash: bcrypt.hashSync('iTrainAdmin@2025!', 12),
    role: 'super_admin',
    twoFactorEnabled: false,
    createdAt: new Date().toISOString(),
    lastLogin: null,
    loginHistory: [],
    isActive: true,
  },
];

const passwordResetTokens = new Map(); // tokenHash -> { adminId, email, expiresAt }
const refreshTokens = new Set();       // valid refresh token strings
const loginAttempts = new Map();       // email -> { count, lastAttempt }

module.exports = { admins, passwordResetTokens, refreshTokens, loginAttempts };
