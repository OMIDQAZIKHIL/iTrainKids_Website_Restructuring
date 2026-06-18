// Login attempts remain in-memory (ephemeral, resets on restart — intentional)
const loginAttempts = new Map(); // email -> { count, lastAttempt }

module.exports = { loginAttempts };
