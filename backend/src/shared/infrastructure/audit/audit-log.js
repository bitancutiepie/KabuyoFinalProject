/**
 * Audit trail. Deliberately fire-and-forget: a failed log line must never
 * break the action the user asked for.
 */
const db = require('../persistence/mysql/pool.js');

async function log(userId, action, entity, entityId = null, detail = null) {
  try {
    await db.execute(
      'INSERT INTO audit_log (user_id, action, entity, entity_id, detail) VALUES (?, ?, ?, ?, ?)',
      [
        userId || null,
        action,
        entity,
        entityId || null,
        detail ? String(detail).slice(0, 2000) : null,
      ]
    );
  } catch (err) {
    console.warn('[audit] could not record entry:', err.message);
  }
}

module.exports = { log };
