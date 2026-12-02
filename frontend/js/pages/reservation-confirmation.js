/**
 * Reservation receipt.
 *
 * The page used to be a hand-written mock: a fixed reference (#KB-RES-89211),
 * a ₱10,000 deposit that contradicted the 2% the reserve page charges, and a
 * countdown frozen at 47:59:11 forever. It now renders whatever the API knows
 * for `?ref=` and counts down from the real `expiresAt`, so a screenshot of
 * this page is a statement about the database rather than about the designer's
 * intentions.
 */
(function () {
  'use strict';

  const params = new URLSearchParams(location.search);
  const ref = params.get('ref');

  const el = (id) => document.getElementById(id);
  const setText = (id, text) => {
    const node = el(id);
    if (node) node.textContent = text;
  };

  const peso = KabuyoApi.formatPeso;

  const formatStamp = (iso) => {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('en-PH', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(date);
  };

  const pad2 = (n) => (n < 10 ? '0' + n : String(n));

  function chip(text) {
    const span = document.createElement('span');
    span.style.cssText =
      'padding: 2px 8px; background: #f3f4f6; border-radius: 4px; font-size: 10px; font-weight: 600; color: #4b5563;';
    span.textContent = text;
    return span;
  }

  /** "Not found / not signed in / no reference" all end up here. */
  function showProblem(message) {
    const heading = document.querySelector('h1');
    if (heading) heading.textContent = 'We could not load that reservation';

    const intro = document.querySelector('h1 + p');
    if (intro) intro.textContent = message;

    document.querySelectorAll('#cd-hours, #cd-minutes, #cd-seconds').forEach((node) => {
      node.textContent = '--';
    });
    setText('hold-percent', '—');
    setText('reservation-ref', '—');
    setText('created-at', '—');
    setText('expires-at', '—');

    const bar = el('hold-bar');
    if (bar) bar.style.width = '0%';

    const actions = document.querySelector('.res-btn-white');
    if (actions) {
      actions.href = 'my-reservations.html';
      const label = actions.querySelector('span:last-child');
      if (label) label.textContent = 'Go to My Reservations';
    }
  }

  function render(receipt) {
    const car = receipt.car || {};
    const expiresAt = receipt.expiresAt ? new Date(receipt.expiresAt).getTime() : null;

    document.title = 'Reservation ' + receipt.ref + ' | KaBuyo';
    setText('reservation-ref', '#' + receipt.ref);
    setText('receipt-title', car.title || 'Reserved vehicle');
    setText('receipt-price', peso(car.price));
    setText('receipt-deposit', peso(receipt.deposit));
    setText('receipt-balance', peso(receipt.balance));
    setText('created-at', formatStamp(receipt.createdAt));
    setText('expires-at', formatStamp(receipt.expiresAt));

    if (car.id) {
      document.querySelectorAll('a[href^="test-drive.html"]').forEach((link) => {
        link.href = 'test-drive.html?carId=' + encodeURIComponent(car.id);
      });
    }

    const image = el('receipt-image');
    if (image && car.image) {
      image.onerror = () => {
        if (!image.dataset.fb) {
          image.dataset.fb = '1';
          image.src = car.image;
        }
      };
      image.src = KabuyoApi.cache.toCutoutUrl(car.image);
      image.alt = car.title || 'Reserved vehicle';
    }

    const chips = el('receipt-chips');
    if (chips) {
      chips.innerHTML = '';
      [car.year ? String(car.year) : null, car.brand, car.cityHub ? 'Hub: ' + car.cityHub : null]
        .filter(Boolean)
        .forEach((text) => chips.appendChild(chip(text)));
    }

    // The deposit line on the receipt is the amount the server actually charged,
    // not the 2% the form previewed.
    if (receipt.payment) {
      const note = document.querySelector('#receipt-deposit + div');
      if (note)
        note.textContent =
          receipt.payment.status === 'void' ? '(Deposit void)' : '(Simulated Deposit)';
    }

    if (receipt.status !== 'active') {
      const heading = document.querySelector('h1');
      const statusTextMap = {
        cancelled: 'Reservation cancelled',
        completed: 'Reservation completed',
        expired: 'Hold expired',
      };
      if (heading) heading.textContent = statusTextMap[receipt.status] || 'Reservation closed';

      const badgeLabel = document.querySelector('.res-hold-badge span:last-child');
      if (badgeLabel) badgeLabel.textContent = statusTextMap[receipt.status] || 'Hold Closed';

      const label = document.querySelector('#hold-percent');
      if (label) label.textContent = statusTextMap[receipt.status] || 'Hold ' + receipt.status;
      const intro = document.querySelector('h1 + p');
      if (intro) {
        intro.textContent =
          receipt.status === 'completed'
            ? 'This reservation was completed. The vehicle is no longer on the public showroom floor.'
            : 'This hold is no longer active, so the vehicle has returned to the public showroom.';
      }
    }

    if (receipt.status === 'active' && expiresAt) {
      startCountdown(expiresAt, receipt.status);
    } else {
      setText('cd-hours', '00');
      setText('cd-minutes', '00');
      setText('cd-seconds', '00');
      const bar = el('hold-bar');
      if (bar) bar.style.width = '0%';
    }
  }

  function startCountdown(expiresAt, status) {
    const hours = el('cd-hours');
    const minutes = el('cd-minutes');
    const seconds = el('cd-seconds');
    const percent = el('hold-percent');
    const bar = el('hold-bar');
    const holdHours =
      (window.KabuyoApi && window.KabuyoApi.business && window.KabuyoApi.business.reservationHours) ||
      48;
    const HOLD_MS = Number(holdHours) * 60 * 60 * 1000;
    let handle = null;

    function tick() {
      const remaining = Math.max(0, expiresAt - Date.now());
      const total = Math.floor(remaining / 1000);

      if (hours) hours.textContent = pad2(Math.floor(total / 3600));
      if (minutes) minutes.textContent = pad2(Math.floor((total % 3600) / 60));
      if (seconds) seconds.textContent = pad2(total % 60);

      const share = Math.min(100, Math.round((remaining / HOLD_MS) * 100));
      if (percent && status === 'active') percent.textContent = share + '% Remaining';
      if (bar) bar.style.width = (status === 'active' ? share : 0) + '%';

      if (remaining <= 0 && handle !== null) {
        window.clearInterval(handle);
        if (percent) percent.textContent = 'Hold window closed';
      }
    }

    tick();
    handle = window.setInterval(tick, 1000);
  }

  async function init() {
    const copyButton = document.querySelector('[id="reservation-ref"] + span');
    if (copyButton) {
      copyButton.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(ref || '');
          copyButton.textContent = 'COPIED';
        } catch {
          copyButton.textContent = 'COPY FAILED';
        }
      });
    }

    if (!ref) {
      showProblem('This page needs a reservation reference. Open it from My Reservations.');
      return;
    }

    if (!window.KabuyoApi) {
      showProblem('The site could not reach the KaBuyo service. Refresh the page to try again.');
      return;
    }

    try {
      const [, data] = await Promise.all([
        window.KabuyoApi.config ? window.KabuyoApi.config.get() : Promise.resolve(),
        window.KabuyoApi.reservations.receipt(ref),
      ]);
      render(data.receipt);
    } catch (error) {
      showProblem(
        error.status === 401
          ? 'Sign in with the account that placed this reservation to view the receipt.'
          : 'We could not find a reservation with that reference.'
      );
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
