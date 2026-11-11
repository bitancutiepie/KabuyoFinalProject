/**
 * Consignment commission — computed on the server only.
 *
 * The sell page previews 6.5% in the browser for the user's benefit, but the
 * number stored and shown to the admin always comes from here, so a tampered
 * client can never change what the dealership earns.
 */
const { config } = require('../config/env');

const round2 = (n) => Math.round(n * 100) / 100;

function computeCommission(askingPrice, rate = config.business.commissionRate) {
  const price = Number(askingPrice);
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error('computeCommission requires a positive asking price');
  }
  const amount = round2(price * rate);
  return {
    rate,
    ratePercent: round2(rate * 100),
    amount,
    netPayout: round2(price - amount),
  };
}

module.exports = { computeCommission };
