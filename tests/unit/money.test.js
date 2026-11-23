/**
 * Domain money rules. No database, no Express, no .env — if this file ever
 * needs one of those to run, the layering has been broken.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const {
  round2,
  depositFor,
  balanceFor,
  commissionFor,
} = require('../../backend/src/shared/domain/money.js');

test('round2 keeps two decimals', () => {
  assert.equal(round2(19.99998), 20);
  assert.equal(round2(24691.34), 24691.34);
  assert.equal(round2(0.005), 0.01);
});

test('depositFor applies the hold rate to the list price', () => {
  assert.equal(depositFor(1_000_000, 0.02), 20_000);
  assert.equal(depositFor(1_234_567, 0.02), 24_691.34);
  assert.equal(depositFor(0, 0.02), 0);
});

test('depositFor rejects nonsense prices', () => {
  assert.throws(() => depositFor(-1, 0.02), /non-negative price/);
  assert.throws(() => depositFor('abc', 0.02), /non-negative price/);
});

test('balanceFor never goes negative', () => {
  assert.equal(balanceFor(1_000_000, 20_000), 980_000);
  assert.equal(balanceFor(20_000, 20_000), 0);
  assert.equal(balanceFor(10, 20_000), 0);
});

test('commissionFor matches the 6.5% shown on the sell page', () => {
  assert.deepEqual(commissionFor(500_000, 0.065), {
    rate: 0.065,
    ratePercent: 6.5,
    amount: 32_500,
    netPayout: 467_500,
  });
});

test('commissionFor rejects a non-positive asking price', () => {
  assert.throws(() => commissionFor(0, 0.065), /positive asking price/);
  assert.throws(() => commissionFor(-5, 0.065), /positive asking price/);
});
