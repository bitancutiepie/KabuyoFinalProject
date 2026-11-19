/**
 * Human-readable reference numbers: KB-RES-482913, KB-SELL-771204.
 *
 * Six random digits keeps a receipt short enough to read over the phone. The
 * caller retries on the (rare) collision — see the insert loops in the models.
 */
function makeRef(prefix) {
  return `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`;
}

module.exports = { makeRef };
