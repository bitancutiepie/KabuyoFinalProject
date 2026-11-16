/**
 * Consignment commission — computed on the server only.
 *
 * The sell page previews 6.5% in the browser for the user's benefit, but the
 * number stored and shown to the admin always comes from here, so a tampered
 * client can never change what the dealership earns.
 *
 * The arithmetic lives in the domain layer (server/domain/money.js); this file
 * stays as the stable entry point the routes already import.
 */
const { config } = require('../infrastructure/config/env.js');
const { commissionFor } = require('./money.js');

function computeCommission(askingPrice, rate = config.business.commissionRate) {
  return commissionFor(askingPrice, rate);
}

module.exports = { computeCommission };
