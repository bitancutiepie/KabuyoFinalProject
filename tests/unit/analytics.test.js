const test = require('node:test');
const assert = require('node:assert/strict');

const {
  computeAtv,
  computeSellThrough,
  computeFunnelRates,
} = require('../../backend/src/shared/domain/analytics.js');

test('computeAtv returns average transaction value rounded to cents', () => {
  const atv = computeAtv(3_810_000, 3);
  assert.equal(atv, 1_270_000);
});

test('computeAtv handles 0 deals safely without NaN or Infinity', () => {
  assert.equal(computeAtv(0, 0), 0);
  assert.equal(computeAtv(1_000_000, 0), 0);
  assert.equal(computeAtv(0, 5), 0);
});

test('computeSellThrough calculates percentage rounded to one decimal', () => {
  assert.equal(computeSellThrough(3, 9), 33.3);
  assert.equal(computeSellThrough(1, 3), 33.3);
  assert.equal(computeSellThrough(4, 8), 50.0);
  assert.equal(computeSellThrough(0, 10), 0);
  assert.equal(computeSellThrough(5, 0), 0);
});

test('computeFunnelRates derives conversion rate from previous step', () => {
  const steps = [
    { key: 'listed', label: 'Vehicles listed', value: 10 },
    { key: 'inquiries', label: 'Inquiries', value: 8 },
    { key: 'test_drives', label: 'Test drives', value: 4 },
    { key: 'reservations', label: 'Reservations', value: 2 },
    { key: 'sold', label: 'Completed sales', value: 1 },
  ];

  const result = computeFunnelRates(steps);
  assert.equal(result.length, 5);
  assert.equal(result[0].rateFromPrevious, null); // First step has no previous
  assert.equal(result[1].rateFromPrevious, 80.0); // 8/10
  assert.equal(result[2].rateFromPrevious, 50.0); // 4/8
  assert.equal(result[3].rateFromPrevious, 50.0); // 2/4
  assert.equal(result[4].rateFromPrevious, 50.0); // 1/2
});
