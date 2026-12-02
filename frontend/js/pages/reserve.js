/**
 * Reserve page — places the 48-hour hold.
 *
 * The page used to be a static mock: it hardcoded the 2021 Isuzu's price and
 * pointed the "Confirm Reservation" link straight at the confirmation screen,
 * so anyone could reach a "reserved" state without a vehicle, an account or a
 * deposit. It now reads `?carId=`, shows that car's real numbers from the API,
 * and posts the form.
 *
 * Deposit maths lives on the server (2% of list price). The number shown here
 * is only a preview — the receipt renders whatever the server actually charged.
 */
(function () {
  'use strict';

  const DEFAULT_CAR_ID = 1;

  const form = document.getElementById('reserve-form');
  const confirmButton = document.getElementById('confirm-reservation');
  if (!form || !confirmButton) return;

  const alertBox = document.getElementById('reserve-alert');
  const params = new URLSearchParams(location.search);
  const carIdParam = params.get('carId');
  const carId = Number(carIdParam) || DEFAULT_CAR_ID;

  let car = null;
  let currentUser = null;

  const depositRate = () =>
    (window.KabuyoApi && window.KabuyoApi.business && window.KabuyoApi.business.depositRate) ||
    0.02;

  /** The field shows the local number; the API stores it with the country code. */
  const toE164 = (value) => {
    const raw = String(value || '').trim();
    if (!raw) return raw;
    if (raw.charAt(0) === '+') return raw;
    return '+63 ' + raw.replace(/^0+/, '');
  };

  const peso = KabuyoApi.formatPeso;
  const depositFor = (price) => Math.round(Number(price || 0) * depositRate());
  const el = (id) => document.getElementById(id);
  const setText = (id, text) => {
    const node = el(id);
    if (node) node.textContent = text;
  };

  function showAlert(message, kind) {
    if (!alertBox) return;
    alertBox.textContent = message;
    alertBox.className =
      'reserve-alert is-visible ' + (kind === 'notice' ? 'is-notice' : 'is-error');
  }

  function clearAlert() {
    if (alertBox) alertBox.className = 'reserve-alert';
  }

  function clearFieldErrors() {
    form.querySelectorAll('[data-error]').forEach((node) => {
      node.textContent = '';
    });
    form.querySelectorAll('.has-error').forEach((node) => node.classList.remove('has-error'));
  }

  function paintFieldErrors(error) {
    if (!error || !error.fields) return;
    let first = null;
    Object.entries(error.fields).forEach(([name, message]) => {
      const slot = form.querySelector('[data-error="' + name + '"]');
      if (slot) slot.textContent = message;
      const input = form.elements[name];
      if (input && input.classList) input.classList.add('has-error');
      if (!first) first = message;
    });
    return first;
  }

  // ── Paint the page from the real vehicle ──────────────────────────────
  function renderCar(data) {
    car = data;
    const price = data.price;
    const deposit = depositFor(price);

    document.title = 'Secure Your Reservation | ' + data.title + ' | KaBuyo';
    setText('breadcrumb-car', data.title);
    setText('summary-stock', data.stockNo || '—');
    setText('summary-title', data.title);
    setText('summary-category', [data.bodyLabel, data.color].filter(Boolean).join(' · '));
    setText('summary-year', data.year);
    setText('summary-mileage', data.mileageLabel);
    setText('summary-gearbox', data.transmissionLabel);
    setText('summary-price', data.priceLabel);
    setText('summary-deposit', '− ' + peso(deposit));
    setText('summary-balance', peso(price - deposit));
    setText('summary-assurance', data.assuranceLabel || 'Verified listing');
    setText('deposit-basis', data.priceLabel);
    setText('deposit-amount', peso(deposit));

    const image = el('summary-image');
    if (image && data.primaryImage) {
      const cutout = KabuyoApi.cache.toCutoutUrl(data.primaryImage);
      image.onerror = () => {
        if (!image.dataset.fb) {
          image.dataset.fb = '1';
          image.src = data.primaryImage;
        }
      };
      image.src = cutout;
      image.alt = data.title;
    }

    const carLink = el('breadcrumb-car');
    if (carLink) carLink.href = 'car-details.html?carId=' + data.id;

    const backLink = document.querySelector('a.reserve-back');
    if (backLink && data.id) {
      backLink.href = 'car-details.html?carId=' + encodeURIComponent(data.id);
    }

    if (data.status === 'reserved' || data.status === 'sold') {
      confirmButton.disabled = true;
      showAlert(
        data.status === 'sold'
          ? 'This vehicle has been sold.'
          : 'Another buyer is holding this vehicle right now. It returns to the showroom if that hold expires.',
        'notice'
      );
    }
  }

  // ── Who is reserving? ─────────────────────────────────────────────────
  function prefillBuyer(user) {
    currentUser = user;
    if (!user) {
      confirmButton.disabled = true;
      showAlert(
        'Sign in to place a 48-hour hold — we need a verified account to hold the vehicle in your name.',
        'notice'
      );
      if (window.KabuyoGuestGuard && window.KabuyoGuestGuard.promptSignIn) {
        window.KabuyoGuestGuard.promptSignIn({
          targetHref: location.pathname + location.search,
          actionLabel: 'reserve a vehicle',
          cancelText: 'Browse Cars',
          cancelHref: 'cars.html',
        });
      }
      return;
    }
    if (!form.elements.buyerName.value) form.elements.buyerName.value = user.fullName || '';
    if (!form.elements.buyerEmail.value) form.elements.buyerEmail.value = user.email || '';
    if (!form.elements.buyerPhone.value && user.phone) {
      // The +63 is drawn as a fixed prefix, so strip it from the stored value.
      form.elements.buyerPhone.value = String(user.phone)
        .replace(/^\+?63\s*/, '')
        .replace(/^0+/, '');
    }
  }

  function validatePhoneInput() {
    const phoneEl = form.elements.buyerPhone;
    const slot = form.querySelector('[data-error="buyerPhone"]');
    if (!phoneEl) return true;
    const val = phoneEl.value.trim();
    if (val && !/^[0-9+\s()-]+$/.test(val)) {
      if (slot) slot.textContent = 'Invalid character in mobile number.';
      phoneEl.classList.add('has-error');
      return false;
    }
    if (slot && slot.textContent === 'Invalid character in mobile number.') {
      slot.textContent = '';
    }
    phoneEl.classList.remove('has-error');
    return true;
  }

  function initChannelCards() {
    const cards = Array.from(document.querySelectorAll('.channel-card'));
    if (!cards.length) return;
    function selectCard(target) {
      cards.forEach((c) => {
        const active = c === target;
        c.classList.toggle('is-selected', active);
        const icon = c.querySelector('.ph-check-circle, .ph-circle');
        if (icon) {
          icon.classList.toggle('ph-check-circle', active);
          icon.classList.toggle('ph-circle', !active);
          icon.style.color = active ? '#ffffff' : '#7b828a';
        }
      });
    }
    cards.forEach((card) => {
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.addEventListener('click', () => selectCard(card));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectCard(card);
        }
      });
    });
  }

  // ── Submit ────────────────────────────────────────────────────────────
  async function submit() {
    clearAlert();
    clearFieldErrors();

    if (!currentUser) {
      const next = encodeURIComponent(location.pathname + location.search);
      location.href = 'signin.html?next=' + next;
      return;
    }

    if (!validatePhoneInput()) {
      form.elements.buyerPhone.focus();
      return;
    }

    if (!form.reportValidity()) return;

    const termsBox = form.elements.terms || document.getElementById('terms');
    if (!termsBox || !termsBox.checked) {
      showAlert('Please confirm you understand the 48-hour window before continuing.');
      return;
    }

    if (car && (car.status === 'reserved' || car.status === 'sold')) {
      showAlert('This vehicle is no longer available to reserve.');
      return;
    }

    const original = confirmButton.innerHTML;
    confirmButton.disabled = true;
    confirmButton.innerHTML = '<span>PLACING HOLD…</span>';

    try {
      const data = await window.KabuyoApi.reservations.create({
        carId,
        buyerName: form.elements.buyerName.value.trim(),
        buyerEmail: form.elements.buyerEmail.value.trim(),
        buyerPhone: toE164(form.elements.buyerPhone.value),
        contactMethod: form.elements.contactMethod.value,
        notes: form.elements.notes.value.trim(),
      });

      location.href =
        'reservation-confirmation.html?ref=' + encodeURIComponent(data.reservation.ref);
    } catch (error) {
      const first = paintFieldErrors(error);
      const message =
        error.code === 'CAR_ALREADY_HELD'
          ? error.message + ' Pick another vehicle from the inventory.'
          : first || error.message || 'Could not place your reservation.';

      showAlert(message);
      confirmButton.disabled =
        error.code === 'CAR_UNAVAILABLE' || error.code === 'CAR_ALREADY_HELD';
      confirmButton.innerHTML = original;
      if (error.status !== 401) return;
      location.href = 'signin.html?next=' + encodeURIComponent(location.pathname + location.search);
    }
  }

  // ── Boot ──────────────────────────────────────────────────────────────
  async function init() {
    initChannelCards();
    if (form.elements.buyerPhone) {
      form.elements.buyerPhone.addEventListener('input', validatePhoneInput);
    }
    const demoReserveBtn = document.getElementById('btn-demo-reserve');
    if (demoReserveBtn) {
      demoReserveBtn.addEventListener('click', () => {
        clearFieldErrors();
        form.elements.buyerName.value = 'Demo Buyer';
        form.elements.buyerEmail.value = 'buyer@kabuyo.ph';
        form.elements.buyerPhone.value = '0917 555 0199';
        validatePhoneInput();
        if (form.elements.notes) {
          form.elements.notes.value = 'Ready for 48-hour hold verification and viewing.';
        }
        const termsEl = document.getElementById('terms');
        if (termsEl) termsEl.checked = true;
      });
    }
    confirmButton.addEventListener('click', submit);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submit();
    });

    if (!carIdParam) {
      showAlert(
        'Demo notice: No vehicle ID specified in URL. Displaying demo vehicle from inventory.',
        'notice'
      );
    }

    try {
      const [, carData] = await Promise.all([
        window.KabuyoApi.config ? window.KabuyoApi.config.get() : Promise.resolve(),
        window.KabuyoApi.cars.get(carId),
      ]);
      renderCar(carData);
    } catch (error) {
      showAlert(
        error.status === 404
          ? 'We could not find that vehicle. Pick one from the inventory to reserve.'
          : 'Could not load this vehicle right now. Refresh the page to try again.'
      );
      confirmButton.disabled = true;
    }

    try {
      const session = await window.KabuyoApi.auth.me();
      prefillBuyer(session && session.user);
    } catch {
      /* offline: leave the form as-is, the submit will explain */
    }
  }

  let liveCountdownTimer = null;

  function formatCountdown(expiresAtIso) {
    if (!expiresAtIso) return '';
    const diffMs = new Date(expiresAtIso).getTime() - Date.now();
    if (diffMs <= 0) return '00:00';
    const totalSec = Math.ceil(diffMs / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) return hrs + 'h ' + String(mins).padStart(2, '0') + 'm';
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  function applyLiveCarAvailability(data, ev) {
    if (liveCountdownTimer) {
      window.clearInterval(liveCountdownTimer);
      liveCountdownTimer = null;
    }
    const status = (ev && ev.status) || (data && data.status) || 'available';
    const expiresAt =
      (ev && ev.expiresAt !== undefined ? ev.expiresAt : data && data.hold && data.hold.expiresAt) ||
      null;

    if (status === 'reserved' || status === 'sold') {
      confirmButton.disabled = true;
      const paint = () => {
        if (status === 'sold') {
          showAlert('This vehicle was just marked as sold.', 'notice');
        } else {
          const left = expiresAt ? ' (' + formatCountdown(expiresAt) + ' left)' : '';
          showAlert(
            'Another buyer is holding this vehicle right now' +
              left +
              '. It returns to the showroom automatically if that hold expires.',
            'notice'
          );
        }
      };
      paint();
      if (status === 'reserved' && expiresAt) {
        liveCountdownTimer = window.setInterval(paint, 1000);
      }
    } else {
      if (currentUser) {
        confirmButton.disabled = false;
      }
      if (ev && (ev.type === 'released' || ev.type === 'expired')) {
        showAlert(
          'Good news — this vehicle just became available again! You can reserve it now.',
          'notice'
        );
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    init();
    if (window.KabuyoApi && window.KabuyoApi.live) {
      window.KabuyoApi.live.subscribe((ev) => {
        if (!ev || !car || Number(ev.carId) !== Number(car.id)) return;
        window.KabuyoApi.cars
          .get(car.id)
          .then((fresh) => {
            if (!fresh) return;
            car = fresh;
            applyLiveCarAvailability(fresh, ev);
          })
          .catch(() => {
            applyLiveCarAvailability(car, ev);
          });
      });
    }
  });
})();
