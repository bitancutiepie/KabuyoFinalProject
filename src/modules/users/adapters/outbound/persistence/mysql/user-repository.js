/**
 * User queries + password hashing.
 *
 * bcryptjs (pure JS) is used instead of the native `bcrypt` so nobody's
 * Windows machine fails to install it.
 */
const bcrypt = require('bcryptjs');
const db = require('../../../../../../shared/infrastructure/persistence/mysql/pool.js');

const SALT_ROUNDS = 10;

const PUBLIC_COLUMNS = 'id, full_name, email, phone, role, is_active, created_at';

async function findByEmail(email) {
  return db.one('SELECT * FROM users WHERE email = ?', [email]);
}

async function findById(id) {
  return db.one(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = ?`, [id]);
}

async function create({ fullName, email, phone, password, role = 'buyer' }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const result = await db.execute(
    `INSERT INTO users (full_name, email, phone, password_hash, role)
     VALUES (?, ?, ?, ?, ?)`,
    [fullName, email, phone || null, passwordHash, role]
  );
  return findById(result.insertId);
}

function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

async function touchLogin(id) {
  await db.execute('UPDATE users SET last_login_at = NOW() WHERE id = ?', [id]);
}

function toPublic(user) {
  if (!user) return null;
  return {
    id: Number(user.id),
    fullName: user.full_name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.created_at,
  };
}

module.exports = {
  SALT_ROUNDS,
  findByEmail,
  findById,
  create,
  verifyPassword,
  touchLogin,
  toPublic,
};
