/**
 * Money arithmetic — pure.
 *
 * This module is part of the domain layer: it must never require express,
 * mysql2, or config/env. Every number here is supplied by the caller so the
 * same code runs in a pure unit test, in the MySQL adapter and in a Postgres
 * adapter without knowing which database is underneath.
 */

/** Two-decimal rounding, matching what the peso label prints. */
const round2 = (n) => Math.round(Number(n) * 100) / 100;

/** Holding deposit: a share of the list price. 2% of 1,000,000 = 20,000.00 */
function depositFor(price, rate) {
  const amount = Number(price);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error('depositFor requires a non-negative price');
  }
  return round2(amount * rate);
}

/** What the buyer still owes after the hold: price - deposit, never negative. */
function balanceFor(price, deposit) {
  return Math.max(0, round2(Number(price) - Number(deposit)));
}

/**
 * Consignment commission, computed server-side only.
 * Mirrors utils/commission.js so the sell page preview can never drift from
 * what the admin actually earns.
 */
function commissionFor(askingPrice, rate) {
  const price = Number(askingPrice);
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error('commissionFor requires a positive asking price');
  }
  const amount = round2(price * rate);
  return {
    rate,
    ratePercent: round2(rate * 100),
    amount,
    netPayout: round2(price - amount),
  };
}

module.exports = { round2, depositFor, balanceFor, commissionFor };
