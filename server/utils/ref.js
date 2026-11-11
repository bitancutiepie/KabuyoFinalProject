/** Human-facing reference numbers, e.g. KBY-R-7K2M9Q. */
const crypto = require('crypto');

// No I/O/0/1 — these end up on receipts people read aloud.
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function makeRef(kind = 'R', length = 6) {
  let out = '';
  const bytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `KBY-${kind}-${out}`;
}

module.exports = { makeRef };
