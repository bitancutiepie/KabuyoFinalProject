/**
 * KaBuyo — Sell Your Car page
 *
 * Page-specific behaviour:
 *  - cascading brand -> model selectors with a manual "Other" fallback
 *  - live 6.5% commission breakdown
 *  - required photo-angle checklist with previews
 *  - live submission dossier for review + submit gate
 *  - local draft (text fields only) and print-to-PDF
 *
 * Shared files (styles.css / main.js) are intentionally untouched.
 */

(function () {
  'use strict';

  const VEHICLE_DATA = {
  Toyota: [
    'Vios',
    'Innova',
    'Fortuner',
    'Hilux',
    'Wigo',
    'Raize',
    'Avanza',
    'Rush',
    'Corolla Altis',
    'Camry',
    'Hiace',
    'Land Cruiser Prado',
  ],
  Mitsubishi: [
    'Montero Sport',
    'Adventure',
    'Xpander',
    'Mirage',
    'L300',
    'Strada',
    'Pajero',
    'Outlander',
  ],
  Isuzu: ['Sportivo', 'D-Max', 'mu-X', 'Crosswind', 'Trooper'],
  Honda: ['City', 'Civic', 'CR-V', 'BR-V', 'Brio', 'HR-V', 'Accord', 'Jazz'],
  Nissan: ['Navara', 'Terra', 'Almera', 'Urvan', 'Kicks', 'X-Trail'],
  Ford: ['Ranger', 'Everest', 'Territory', 'EcoSport', 'Fiesta', 'Focus'],
  Hyundai: ['Starex', 'Tucson', 'Accent', 'Santa Fe', 'Creta', 'Kona'],
  Kia: ['Seltos', 'Sportage', 'Stonic', 'Soluto', 'Carnival', 'Picanto'],
  Suzuki: ['Ertiga', 'Vitara', 'Jimny', 'Swift', 'Dzire', 'Celerio', 'APV'],
  Mazda: ['Mazda2', 'Mazda3', 'CX-3', 'CX-5', 'CX-8', 'BT-50'],
  Chevrolet: ['Trailblazer', 'Colorado', 'Spark', 'Sail', 'Captiva'],
  Subaru: ['Forester', 'XV', 'Outback', 'Impreza', 'WRX'],
  MG: ['ZS', 'HS', '5', 'RX5'],
  Geely: ['Coolray', 'Azkarra', 'Okavango', 'Emgrand'],
  BYD: ['Atto 3', 'Dolphin', 'Seal', 'Tang'],
};

// Ordered as a walk-around: front corner -> front -> hood -> cabin -> side -> rear -> wheels.
// `guide` values are percentages over the top-down car image (front of the car at the top).
const PHOTO_SHOTS = [
  {
    id: 'front-three-quarter',
    title: 'Front three-quarter',
    guide: { x: 15, y: 9 },
    tip: 'Stand about 3 m off the front corner at eye level and keep the whole front and one side in frame.',
  },
  {
    id: 'front-straight',
    title: 'Front straight-on',
    guide: { x: 50, y: 6 },
    tip: 'Center the car and fill the frame with its full width, headlights clearly visible.',
  },
  {
    id: 'engine-bay',
    title: 'Engine bay',
    guide: { x: 50, y: 18 },
    tip: 'Open the hood and frame the whole engine bay from above the grille.',
  },
  {
    id: 'dashboard',
    title: 'Dashboard + odometer',
    guide: { x: 50, y: 33 },
    tip: 'Turn the ignition on, avoid glare, and make sure the odometer digits are readable.',
  },
  {
    id: 'interior',
    title: 'Interior / seats',
    guide: { x: 50, y: 47 },
    tip: 'Open a door, use daylight, and show the front and rear seats.',
  },
  {
    id: 'driver-side',
    title: 'Driver side profile',
    guide: { x: 8, y: 56 },
    tip: 'Step back until both wheels and the whole side are in frame; hold the camera level.',
  },
  {
    id: 'passenger-side',
    title: 'Passenger side profile',
    guide: { x: 92, y: 56 },
    tip: 'Repeat from the other side, showing both wheels and the full length.',
  },
  {
    id: 'rear-three-quarter',
    title: 'Rear three-quarter',
    guide: { x: 85, y: 88 },
    tip: 'Shoot from a rear corner so the tail lights, bumper, and one side are visible.',
  },
  {
    id: 'rear-straight',
    title: 'Rear straight-on',
    guide: { x: 50, y: 94 },
    tip: 'Face the rear squarely, keep the camera level, and show the plate area.',
  },
  {
    id: 'wheels',
    title: 'Wheels / tires',
    guide: { x: 22, y: 76 },
    tip: 'Take a close-up of the tread and rim; repeat for each wheel if possible.',
  },
];

const DRAFT_KEY = 'kabuyo-sell-draft-v1';
const DRAFT_FIELDS = [
  'car-brand',
  'car-brand-other',
  'car-model',
  'car-model-other',
  'car-year',
  'car-mileage',
  'car-transmission',
  'car-transmission-other',
  'car-fuel',
  'car-fuel-other',
  'car-body-type',
  'car-seating',
  'car-condition',
  'car-accident',
  'car-owners',
  'car-records',
  'car-issues',
  'sell-price',
  'seller-name',
  'seller-contact',
  'seller-email',
];

const photos = {};
let refId = makeRef();
const preparedDate = new Date().toLocaleDateString('en-PH', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

const $ = (selector) => document.querySelector(selector);

const esc = KabuyoApi.escapeHtml;

function makeRef() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `KBY-${ymd}-${rand}`;
}

function fieldValue(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}

function brandValue() {
  const b = fieldValue('car-brand');
  return b === '__other' ? fieldValue('car-brand-other') : b;
}

function modelValue() {
  if (fieldValue('car-brand') === '__other') return fieldValue('car-model-other');
  const m = fieldValue('car-model');
  return m === '__other' ? fieldValue('car-model-other') : m;
}

function pickOrOther(selectId, otherId) {
  const value = fieldValue(selectId);
  return value === '__other' ? fieldValue(otherId) : value;
}

function priceValue() {
  const raw = fieldValue('sell-price').replace(/[^\d]/g, '');
  return raw ? Number(raw) : 0;
}

const peso = KabuyoApi.formatPeso;

function updateModels(brand) {
  const modelSelect = $('#car-model');
  const modelOther = $('#car-model-other');
  const brandOther = $('#car-brand-other');

  if (brand === '__other') {
    brandOther.hidden = false;
    modelSelect.hidden = true;
    modelSelect.disabled = true;
    modelSelect.value = '';
    modelOther.hidden = false;
    return;
  }

  brandOther.hidden = true;
  brandOther.value = '';
  modelOther.hidden = true;
  modelOther.value = '';
  modelSelect.hidden = false;
  modelSelect.innerHTML = '';

  if (!brand) {
    modelSelect.disabled = true;
    modelSelect.add(new Option('Select brand first', ''));
    return;
  }

  modelSelect.disabled = false;
  modelSelect.add(new Option('Select model', ''));
  (VEHICLE_DATA[brand] || []).forEach((model) => modelSelect.add(new Option(model, model)));
  modelSelect.add(new Option('Other (not listed)', '__other'));
}

function syncModelOther() {
  const modelSelect = $('#car-model');
  const modelOther = $('#car-model-other');
  if (modelSelect.hidden) return;
  const isOther = modelSelect.value === '__other';
  modelOther.hidden = !isOther;
  if (!isOther) modelOther.value = '';
}

function bindOtherSelect(selectId, otherId) {
  const select = document.getElementById(selectId);
  const other = document.getElementById(otherId);
  select.addEventListener('change', () => {
    const isOther = select.value === '__other';
    other.hidden = !isOther;
    if (!isOther) other.value = '';
    renderReview();
  });
}

function updatePrice() {
  const rate =
    (window.KabuyoApi && window.KabuyoApi.business && window.KabuyoApi.business.commissionRate) ||
    0.065;
  const gross = priceValue();
  const commission = gross * rate;
  const net = gross - commission;
  // The frame has no commission breakdown; these nodes may be absent.
  const grossEl = $('#price-gross');
  const commissionEl = $('#price-commission');
  const netEl = $('#price-net');
  if (grossEl) grossEl.textContent = peso(gross);
  if (commissionEl) commissionEl.textContent = '− ' + peso(commission);
  if (netEl) netEl.textContent = peso(net);
}

function buildAngleGuide() {
  const host = $('#angle-guide');
  if (!host) return;

  const markers = PHOTO_SHOTS.map(
    (shot, index) => `
    <button type="button" class="angle-marker" style="left:${shot.guide.x}%;top:${shot.guide.y}%"
      data-shot="${shot.id}" title="${esc(shot.title)}"
      aria-label="Add ${esc(shot.title)} photo">${index + 1}</button>`
  ).join('');

  const rows = PHOTO_SHOTS.map(
    (shot, index) => `
    <li class="angle-shot" data-shot="${shot.id}" title="${esc(shot.tip)}">
      <span class="angle-legend-num">${index + 1}</span>
      <span class="angle-shot-title">${esc(shot.title)}</span>
      <span class="angle-shot-thumb" hidden></span>
      <button type="button" class="angle-remove" aria-label="Remove ${esc(shot.title)} photo" hidden>
        <span class="angle-remove-glyph" aria-hidden="true">&times;</span>
      </button>
      <button type="button" class="angle-add" aria-label="Add ${esc(shot.title)} photo">
        <span class="angle-add-glyph" aria-hidden="true">+</span>
      </button>
      <input type="file" accept="image/*" hidden>
    </li>`
  ).join('');

  host.innerHTML = `
    <div class="angle-guide-head">
      <h4>Where to take each photo</h4>
      <p>Tap the + beside an angle to upload that shot, or tap its number on the car.</p>
    </div>
    <div class="angle-guide-body">
      <div class="angle-guide-stage">
        <div class="angle-guide-frame">
          <img src="assets/ui/sell-angle-guide.png" alt="Top-down view of a car showing where to stand for each required photo">
          ${markers}
        </div>
      </div>
      <ol class="angle-legend">${rows}</ol>
    </div>`;

  host.querySelectorAll('.angle-shot').forEach((row) => {
    const shotId = row.dataset.shot;
    const input = row.querySelector('input[type="file"]');
    const addButton = row.querySelector('.angle-add');
    const removeButton = row.querySelector('.angle-remove');

    addButton.addEventListener('click', () => input.click());
    input.addEventListener('change', () => handlePhoto(shotId, row, input));
    removeButton.addEventListener('click', () => removePhoto(shotId, row, input));
  });

  host.querySelectorAll('.angle-marker').forEach((marker) => {
    marker.addEventListener('click', () => {
      const row = host.querySelector(`.angle-shot[data-shot="${marker.dataset.shot}"]`);
      if (!row) return;
      row.classList.add('is-target');
      setTimeout(() => row.classList.remove('is-target'), 1200);
      row.querySelector('.angle-add').click();
    });
  });
}

function handlePhoto(shotId, row, input) {
  const file = input.files && input.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    setDraftStatus('Please choose an image file.');
    input.value = '';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    setDraftStatus('That photo is over 5 MB. Please choose a smaller one.');
    input.value = '';
    return;
  }

  if (photos[shotId]) URL.revokeObjectURL(photos[shotId].url);
  const url = URL.createObjectURL(file);
  photos[shotId] = { file, url };

  const thumb = row.querySelector('.angle-shot-thumb');
  thumb.innerHTML = `<img src="${url}" alt="Uploaded photo">`;
  thumb.hidden = false;
  row.classList.add('has-photo');
  row.querySelector('.angle-remove').hidden = false;

  setDraftStatus('');
  updatePhotoProgress();
  renderReview();
}

function removePhoto(shotId, row, input) {
  if (photos[shotId]) {
    URL.revokeObjectURL(photos[shotId].url);
    delete photos[shotId];
  }
  input.value = '';
  const thumb = row.querySelector('.angle-shot-thumb');
  thumb.innerHTML = '';
  thumb.hidden = true;
  row.classList.remove('has-photo');
  row.querySelector('.angle-remove').hidden = true;

  updatePhotoProgress();
  renderReview();
}

function updatePhotoProgress() {
  $('#photo-count').textContent = Object.keys(photos).length;
  $('#photo-total').textContent = PHOTO_SHOTS.length;
}

function missingItems() {
  const items = [];
  if (!brandValue()) items.push('Car brand');
  if (!modelValue()) items.push('Car model');
  if (!fieldValue('car-year')) items.push('Model year');
  if (!fieldValue('car-mileage')) items.push('Mileage');
  if (!pickOrOther('car-transmission', 'car-transmission-other')) items.push('Transmission');
  if (!pickOrOther('car-fuel', 'car-fuel-other')) items.push('Fuel type');
  if (!fieldValue('car-body-type')) items.push('Body architecture');
  if (!fieldValue('car-seating')) items.push('Seating capacity');
  if (priceValue() <= 0) items.push('Desired selling price');
  const missingPhotos = PHOTO_SHOTS.filter((shot) => !photos[shot.id]).length;
  if (missingPhotos) items.push(`${missingPhotos} required photo${missingPhotos > 1 ? 's' : ''}`);
  if (!fieldValue('seller-name')) items.push('Full name');
  if (!fieldValue('seller-contact')) items.push('Contact number');
  if (!fieldValue('seller-email')) items.push('Email address');
  if (!$('#sell-consent').checked) items.push('Consent confirmation');
  return items;
}

function updateGate() {
  const missing = missingItems();
  $('#sell-submit').disabled = missing.length > 0;

  const list = $('#missing-list');
  if (missing.length) {
    list.hidden = false;
    list.innerHTML = `<strong>Still missing:</strong> ${missing.map(esc).join(' · ')}`;
  } else {
    list.hidden = true;
    list.innerHTML = '';
  }
}

function dossierRow(label, value) {
  return `<div class="dossier-row"><dt>${label}</dt><dd>${value || '—'}</dd></div>`;
}

function editButton(target) {
  return `<button type="button" class="dossier-edit" data-target="${target}">
      <svg class="dossier-edit-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
      </svg>
      <span>Edit</span>
    </button>`;
}

function renderReview() {
  const dossier = $('#review-dossier');
  if (!dossier) return;

  const gross = priceValue();
  const commRate =
    (window.KabuyoApi && window.KabuyoApi.business && window.KabuyoApi.business.commissionRate) ||
    0.065;
  const commission = gross * commRate;
  const net = gross - commission;
  const missing = missingItems();

  const thumbs = PHOTO_SHOTS.map((shot) => {
    const photo = photos[shot.id];
    if (photo) {
      return `<figure class="dossier-thumb"><img src="${photo.url}" alt="${esc(shot.title)}"><figcaption>${esc(shot.title)}</figcaption></figure>`;
    }
    return `<figure class="dossier-thumb is-missing"><span class="dossier-missing-glyph" aria-hidden="true">&mdash;</span><figcaption>${esc(shot.title)}</figcaption></figure>`;
  }).join('');

  dossier.innerHTML = `
    <div class="dossier-head">
      <div>
        <div class="dossier-eyebrow">Seller submission summary</div>
        <div class="dossier-ref">Ref: <strong>${refId}</strong> &middot; Prepared ${preparedDate}</div>
      </div>
      <div class="dossier-status${missing.length ? '' : ' is-ready'}">${missing.length ? 'Draft' : 'Ready for review'}</div>
    </div>

    <section class="dossier-section">
      <div class="dossier-section-head">
        <h4>Vehicle</h4>
        ${editButton('section-vehicle')}
      </div>
      <dl class="dossier-rows">
        ${dossierRow('Brand / model', esc(`${brandValue()} ${modelValue()}`.trim()))}
        ${dossierRow('Model year', esc(fieldValue('car-year')))}
        ${dossierRow('Mileage', fieldValue('car-mileage') ? esc(`${fieldValue('car-mileage')} km`) : '')}
        ${dossierRow('Transmission', esc(pickOrOther('car-transmission', 'car-transmission-other')))}
        ${dossierRow('Fuel type', esc(pickOrOther('car-fuel', 'car-fuel-other')))}
        ${dossierRow('Body type', esc(fieldValue('car-body-type')))}
        ${dossierRow('Seating capacity', fieldValue('car-seating') ? esc(`${fieldValue('car-seating')} Seats`) : '')}
        ${dossierRow('Overall condition', esc(fieldValue('car-condition')))}
        ${dossierRow('Accident history', esc(fieldValue('car-accident')))}
        ${dossierRow('Previous owners', esc(fieldValue('car-owners')))}
        ${dossierRow('Maintenance records', esc(fieldValue('car-records')))}
        ${fieldValue('car-issues') ? dossierRow('Known issues', esc(fieldValue('car-issues'))) : ''}
      </dl>
    </section>

    <section class="dossier-section">
      <div class="dossier-section-head">
        <h4>Pricing</h4>
        ${editButton('section-pricing')}
      </div>
      <dl class="dossier-rows">
        ${dossierRow('Desired selling price', peso(gross))}
        ${dossierRow('KaBuyo commission (' + Number((commRate * 100).toFixed(1)) + '%)', '− ' + peso(commission))}
        ${dossierRow('You receive', peso(net))}
      </dl>
    </section>

    <section class="dossier-section">
      <div class="dossier-section-head">
        <h4>Photos (${Object.keys(photos).length}/${PHOTO_SHOTS.length})</h4>
        ${editButton('section-photos')}
      </div>
      <div class="dossier-thumbs">${thumbs}</div>
    </section>

    <section class="dossier-section">
      <div class="dossier-section-head">
        <h4>Seller</h4>
        ${editButton('section-seller')}
      </div>
      <dl class="dossier-rows">
        ${dossierRow('Full name', esc(fieldValue('seller-name')))}
        ${dossierRow('Contact number', esc(fieldValue('seller-contact')))}
        ${dossierRow('Email address', esc(fieldValue('seller-email')))}
      </dl>
    </section>`;

  dossier.querySelectorAll('.dossier-edit').forEach((button) => {
    button.addEventListener('click', () => {
      const target = document.getElementById(button.dataset.target);
      if (!target) return;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      target.classList.add('is-highlight');
      setTimeout(() => target.classList.remove('is-highlight'), 1200);
    });
  });

  updateGate();
}

function setDraftStatus(message) {
  const el = $('#draft-status');
  if (el) el.textContent = message || '';
}

function saveDraft() {
  const data = {};
  DRAFT_FIELDS.forEach((id) => {
    const el = document.getElementById(id);
    if (el) data[id] = el.value;
  });
  data.consent = $('#sell-consent').checked;

  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
    setDraftStatus(
      'Draft saved in this browser. Photos are not stored — re-add them if you reload.'
    );
  } catch (err) {
    setDraftStatus('This browser could not save the draft.');
  }
}

function loadDraft() {
  let data = null;
  try {
    data = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
  } catch (err) {
    data = null;
  }
  if (!data) return;

  const brand = data['car-brand'] || '';
  $('#car-brand').value = brand;
  updateModels(brand);

  DRAFT_FIELDS.forEach((id) => {
    if (id === 'car-brand' || id === 'car-model') return;
    const el = document.getElementById(id);
    if (el && data[id] !== undefined) el.value = data[id];
  });

  if (!$('#car-model').hidden) $('#car-model').value = data['car-model'] || '';
  syncModelOther();

  ['car-transmission', 'car-fuel'].forEach((selectId) => {
    const other = document.getElementById(`${selectId}-other`);
    other.hidden = document.getElementById(selectId).value !== '__other';
  });

  $('#sell-consent').checked = !!data.consent;

  if (fieldValue('sell-price')) {
    const raw = fieldValue('sell-price').replace(/[^\d]/g, '');
    $('#sell-price').value = raw ? Number(raw).toLocaleString('en-PH') : '';
  }

  setDraftStatus('Draft restored. Photos must be added again.');
}

function downloadDossier() {
  const body = $('#sell-form-body');
  const wasHidden = body.hidden;
  if (wasHidden) body.hidden = false;
  window.print();
  if (wasHidden) body.hidden = true;
}

/* ---------------------------------------------------------------------------
   Submission
   ------------------------------------------------------------------------- */

function showAlert(message) {
  const box = $('#sell-alert');
  if (!box) return;
  box.textContent = message || '';
  box.className = message ? 'sell-alert is-visible is-error' : 'sell-alert';
}

function clearFieldErrors() {
  document
    .querySelectorAll('#sell-form .has-error')
    .forEach((node) => node.classList.remove('has-error'));
}

const FIELD_INPUT = {
  brand: 'car-brand',
  brandOther: 'car-brand-other',
  model: 'car-model',
  modelOther: 'car-model-other',
  year: 'car-year',
  mileage: 'car-mileage',
  price: 'sell-price',
  sellerName: 'seller-name',
  sellerContact: 'seller-contact',
  sellerEmail: 'seller-email',
  consent: 'sell-consent',
  photos: 'photo-count',
};

function paintFieldErrors(error) {
  const fields = (error && error.fields) || {};
  let first = null;

  Object.keys(fields).forEach((name) => {
    const id = FIELD_INPUT[name];
    const node = id ? document.getElementById(id) : null;
    if (node) node.classList.add('has-error');
    if (!first) first = fields[name];
  });

  return first;
}

/** Downscale large photos on the client so mobile/Render uploads stay fast. */
function compressImageFile(file, maxWidth = 1200, quality = 0.78) {
  if (!file || !file.type || !file.type.startsWith('image/') || file.size <= 200 * 1024) {
    return Promise.resolve(file);
  }
  return new Promise((resolve) => {
    const img = new Image();
    const tmpUrl = URL.createObjectURL(file);
    img.onload = () => {
      const w = img.naturalWidth || maxWidth;
      const h = img.naturalHeight || maxWidth;
      const scale = Math.min(1, maxWidth / w);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(tmpUrl);
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(tmpUrl);
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = String(file.name || 'photo').replace(/\.[^.]+$/, '');
          resolve(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(tmpUrl);
      resolve(file);
    };
    img.src = tmpUrl;
  });
}

/** Builds the multipart body: the form's own fields plus compressed photo files. */
async function buildSubmission() {
  const data = new FormData($('#sell-form'));

  const entries = Object.keys(photos)
    .map((shotId) => ({ shotId, entry: photos[shotId] }))
    .filter(({ entry }) => entry && entry.file);

  const compressed = await Promise.all(
    entries.map(async ({ shotId, entry }) => ({
      shotId,
      file: await compressImageFile(entry.file),
    }))
  );

  compressed.forEach(({ shotId, file }) => {
    data.append('photos', file, file.name);
    data.append('shotTypes', shotId);
  });

  return data;
}

async function submitSubmission(button) {
  showAlert('');
  clearFieldErrors();

  if (missingItems().length) {
    updateGate();
    return;
  }

  if (!window.KabuyoApi) {
    showAlert('The KaBuyo service could not be reached. Refresh the page and try again.');
    return;
  }

  const original = button.innerHTML;
  button.disabled = true;
  button.innerHTML = 'SUBMITTING...';

  try {
    const formBody = await buildSubmission();
    const result = await window.KabuyoApi.sell.submit(formBody);
    const submission = result.submission;

    // The printed dossier and the on-screen panel must show the same reference.
    refId = submission.ref;

    $('#success-ref').textContent = submission.ref;
    $('#success-message').textContent =
      'Your ' +
      submission.vehicle.year +
      ' ' +
      submission.vehicle.brand +
      ' ' +
      submission.vehicle.model +
      ' is on file. Our team reviews new sell requests within one business day.';

    const payout = $('#success-payout');
    if (payout) {
      payout.innerHTML =
        'Asking <strong>' +
        peso(submission.pricing.askingPrice) +
        '</strong> &middot; ' +
        'commission <strong>' +
        peso(submission.pricing.commissionAmount) +
        '</strong> (' +
        submission.pricing.commissionRateLabel +
        ') &middot; ' +
        'your net payout <strong>' +
        peso(submission.pricing.netPayout) +
        '</strong>';
    }

    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch (err) {
      /* ignore */
    }

    $('#sell-form-body').hidden = true;
    $('#sell-success').hidden = false;
    $('#sell-success').scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (error) {
    const first = paintFieldErrors(error);
    showAlert(first || error.message || 'Could not submit your listing. Please try again.');
    button.disabled = false;
    button.innerHTML = original;
    $('#sell-alert').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const brandSelect = $('#car-brand');
  Object.keys(VEHICLE_DATA)
    .sort()
    .forEach((brand) => brandSelect.add(new Option(brand, brand)));
  brandSelect.add(new Option('Other (not listed)', '__other'));

  buildAngleGuide();
  updatePhotoProgress();

  brandSelect.addEventListener('change', (event) => {
    updateModels(event.target.value);
    renderReview();
  });

  $('#car-model').addEventListener('change', () => {
    syncModelOther();
    renderReview();
  });

  bindOtherSelect('car-transmission', 'car-transmission-other');
  bindOtherSelect('car-fuel', 'car-fuel-other');

  const priceInput = $('#sell-price');
  priceInput.addEventListener('input', () => {
    const raw = priceInput.value.replace(/[^\d]/g, '');
    priceInput.value = raw ? Number(raw).toLocaleString('en-PH') : '';
    updatePrice();
    renderReview();
  });

  const liveFields = [
    'car-brand-other',
    'car-model-other',
    'car-year',
    'car-mileage',
    'car-transmission-other',
    'car-fuel-other',
    'car-body-type',
    'car-seating',
    'car-condition',
    'car-accident',
    'car-owners',
    'car-records',
    'car-issues',
    'seller-name',
    'seller-contact',
    'seller-email',
  ];
  liveFields.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', renderReview);
    el.addEventListener('change', renderReview);
  });

  $('#sell-consent').addEventListener('change', renderReview);
  $('#save-draft').addEventListener('click', saveDraft);
  const demoSellBtn = $('#btn-demo-sell');
  if (demoSellBtn) {
    demoSellBtn.addEventListener('click', async () => {
      const originalLabel = demoSellBtn.innerHTML;
      demoSellBtn.disabled = true;
      demoSellBtn.textContent = 'Loading demo...';

      $('#car-brand').value = 'Toyota';
      updateModels('Toyota');
      if (!$('#car-model').hidden) $('#car-model').value = 'Fortuner';
      syncModelOther();
      $('#car-year').value = '2022';
      $('#car-mileage').value = '24500';
      $('#car-transmission').value = 'Automatic';
      $('#car-fuel').value = 'Diesel';
      $('#car-body-type').value = 'SUV';
      $('#car-seating').value = '7';
      $('#car-condition').value = 'Excellent';
      $('#car-accident').value = 'No';
      $('#car-owners').value = '1';
      $('#car-records').value = 'Yes';
      $('#car-issues').value = 'Well maintained, casa-serviced with complete OR/CR.';
      $('#sell-price').value = '1650000';
      $('#seller-name').value = 'Adrian Balbuena';
      $('#seller-contact').value = '0917 555 0199';
      $('#seller-email').value = 'adrian.seller@kabuyo.ph';
      $('#sell-consent').checked = true;

      try {
        const res = await fetch('/assets/cars/car-innova.png');
        if (!res.ok) throw new Error('Failed to load demo photo');
        const rawBlob = await res.blob();
        const compactBlob = await new Promise((resolve) => {
          const img = new Image();
          const tmpUrl = URL.createObjectURL(rawBlob);
          img.onload = () => {
            const maxW = 320;
            const scale = Math.min(1, maxW / (img.naturalWidth || maxW));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round((img.naturalWidth || maxW) * scale));
            canvas.height = Math.max(1, Math.round((img.naturalHeight || 180) * scale));
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              canvas.toBlob(
                (jpeg) => {
                  URL.revokeObjectURL(tmpUrl);
                  resolve(jpeg || rawBlob);
                },
                'image/jpeg',
                0.65
              );
            } else {
              URL.revokeObjectURL(tmpUrl);
              resolve(rawBlob);
            }
          };
          img.onerror = () => {
            URL.revokeObjectURL(tmpUrl);
            resolve(rawBlob);
          };
          img.src = tmpUrl;
        });

        const ext = compactBlob.type === 'image/jpeg' ? 'jpg' : 'png';
        PHOTO_SHOTS.forEach((shot) => {
          const file = new File([compactBlob], `${shot.id}.${ext}`, {
            type: compactBlob.type || 'image/jpeg',
          });
          if (photos[shot.id]) URL.revokeObjectURL(photos[shot.id].url);
          const url = URL.createObjectURL(file);
          photos[shot.id] = { file, url };
          const row = document.querySelector(`.angle-shot[data-shot="${shot.id}"]`);
          if (row) {
            const thumb = row.querySelector('.angle-shot-thumb');
            if (thumb) {
              thumb.innerHTML = `<img src="${url}" alt="Demo photo">`;
              thumb.hidden = false;
            }
            row.classList.add('has-photo');
            const rm = row.querySelector('.angle-remove');
            if (rm) rm.hidden = false;
          }
        });
      } catch (err) {
        /* ignore fallback */
      } finally {
        demoSellBtn.disabled = false;
        demoSellBtn.innerHTML = originalLabel;
      }

      updatePrice();
      updatePhotoProgress();
      renderReview();
      setDraftStatus('Demo vehicle data and photos loaded.');
    });
  }
  const printBtn = $('#download-dossier');
  if (printBtn) printBtn.addEventListener('click', downloadDossier);
  $('#success-download').addEventListener('click', downloadDossier);

  $('#success-again').addEventListener('click', () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch (err) {
      /* ignore */
    }
    window.location.reload();
  });

  $('#sell-form').addEventListener('submit', (event) => {
    event.preventDefault();
    submitSubmission($('#sell-submit'));
  });

    loadDraft();
    updatePrice();
    renderReview();
    if (window.KabuyoApi && window.KabuyoApi.config) {
      window.KabuyoApi.config.get().then(() => {
        updatePrice();
        renderReview();
      });
    }
    if (window.KabuyoApi && window.KabuyoApi.auth) {
      window.KabuyoApi.auth
        .me()
        .then((session) => {
          if (session && session.user) return;
          const submitBtn = $('#sell-submit');
          if (submitBtn) submitBtn.disabled = true;
          if (window.KabuyoGuestGuard && window.KabuyoGuestGuard.promptSignIn) {
            window.KabuyoGuestGuard.promptSignIn({
              targetHref: location.pathname + location.search,
              actionLabel: 'submit a car for sale',
              cancelText: 'Browse Cars',
              cancelHref: 'cars.html',
            });
          }
        })
        .catch(() => {
          /* offline: submit will report connectivity */
        });
    }
  });
})();
