/** Consistent response envelope. Every route returns one of these two shapes. */

function ok(res, data, status = 200) {
  return res.status(status).json({ ok: true, data });
}

function fail(res, status, code, message, fields) {
  const error = { code, message };
  if (fields) error.fields = fields;
  return res.status(status).json({ ok: false, error });
}

module.exports = { ok, fail };
