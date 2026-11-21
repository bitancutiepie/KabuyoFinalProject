/**
 * Business Analytics domain calculations.
 *
 * Pure domain logic: no database, no HTTP. Used by analytics queries and dashboards.
 */

/**
 * Average Transaction Value (ATV).
 * Calculates average revenue per closed deal, safely rounded to cents.
 */
function computeAtv(revenue, deals) {
  const rev = Number(revenue) || 0;
  const count = Number(deals) || 0;
  if (count <= 0 || rev <= 0) return 0;
  return Math.round((rev / count) * 100) / 100;
}

/**
 * Sell-Through Rate.
 * Measures the percentage of total inventory successfully sold (rounded to 1 decimal).
 */
function computeSellThrough(sold, listed) {
  const s = Number(sold) || 0;
  const l = Number(listed) || 0;
  if (l <= 0 || s <= 0) return 0;
  return Math.round((s / l) * 1000) / 10;
}

/**
 * Step conversion rates across the marketing & sales funnel.
 * Measures conversion against the preceding milestone.
 */
function computeFunnelRates(steps) {
  if (!Array.isArray(steps)) return [];
  return steps.map((step, index) => {
    if (index === 0) {
      return { ...step, rateFromPrevious: null };
    }
    const previous = steps[index - 1].value;
    const rate = previous ? Math.round((step.value / previous) * 1000) / 10 : null;
    return {
      ...step,
      rateFromPrevious: rate,
    };
  });
}

module.exports = {
  computeAtv,
  computeSellThrough,
  computeFunnelRates,
};
