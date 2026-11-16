/**
 * Display labels. The database stores short enums; the UI shows the strings
 * the design already uses ("AT", "MPV / AUV", "160-Point Certified").
 */
const BODY = {
  sedan: 'SEDAN',
  suv: 'SUV',
  hatchback: 'HATCHBACK',
  pickup: 'PICKUP',
  mpv: 'MPV / AUV',
  van: 'VAN',
  coupe: 'COUPE',
  wagon: 'WAGON',
};

const TRANSMISSION = { automatic: 'AT', manual: 'MT' };

const FUEL = { gasoline: 'GASOLINE', diesel: 'DIESEL', hybrid: 'HYBRID', electric: 'ELECTRIC' };

const ASSURANCE = {
  '160-point': '160-Point Certified',
  'clean-title': 'Clean Title Only',
  none: 'Standard Listing',
};

const STATUS = {
  available: 'Available',
  reserved: 'Reserved',
  sold: 'Sold',
  hidden: 'Hidden',
};

function peso(value) {
  const n = Number(value) || 0;
  return `₱${n.toLocaleString('en-PH', { maximumFractionDigits: 0 })}`;
}

function mileage(km) {
  return `${Number(km || 0).toLocaleString('en-PH')} KM`;
}

/**
 * Monthly payment estimate: 20% down, 48 months, 12% annual interest.
 * Deliberately simple and documented, so the number is explainable.
 */
function monthlyEstimate(price) {
  const principal = Number(price) * 0.8;
  const r = 0.12 / 12;
  const n = 48;
  return Math.round((principal * r) / (1 - Math.pow(1 + r, -n)));
}

function hoursLeft(date) {
  if (!date) return 0;
  const ms = new Date(date).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 3600000));
}

/** Case-insensitive reverse lookup: "Clean Title Only" → "clean-title". */
function toEnum(map, input) {
  if (!input) return null;
  const needle = String(input).trim().toLowerCase();
  const direct = Object.keys(map).find((key) => key === needle);
  if (direct) return direct;
  const byLabel = Object.keys(map).find((key) => map[key].toLowerCase() === needle);
  return byLabel || null;
}

module.exports = {
  BODY,
  TRANSMISSION,
  FUEL,
  ASSURANCE,
  STATUS,
  peso,
  mileage,
  monthlyEstimate,
  hoursLeft,
  toEnum,
};
