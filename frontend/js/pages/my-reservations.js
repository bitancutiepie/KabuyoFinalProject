/**
 * My Reservations — buyer reservation ledger with a live 48-hour hold countdown.
 *
 * Owned by: leannkirstenn
 * Page:     public/my-reservations.html
 * Styles:   public/css/my-reservations.css
 *
 * Design notes
 * ------------
 * 1. The ledger lives in the database, not in this browser. Reservations are
 *    read from `GET /api/reservations/me`, which means the same list appears on
 *    a phone, a laptop and a lab computer — and clearing site data no longer
 *    destroys a buyer's reservations.
 * 2. Remaining time is still computed as `expiresAt - Date.now()`, never
 *    decremented from a counter, so a sleeping laptop or a frozen tab shows the
 *    truth the moment it wakes.
 * 3. One interval updates only the digit text nodes. The list is re-rendered
 *    only when something structural changes (a hold expires, a card crosses the
 *    6-hour warning threshold, or the user takes an action).
 * 4. The server owns the clock. When a hold runs out, this page stops counting
 *    and refetches; it never decides on its own that a hold is over.
 * 5. Values coming back from the API are escaped on render. The backend is
 *    trusted, but a car title is dealer-supplied text.
 */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Constants
     ---------------------------------------------------------------------- */

  function getHoldMs() {
    var hours =
      (window.KabuyoApi && window.KabuyoApi.business && window.KabuyoApi.business.reservationHours) ||
      48;
    return Number(hours) * 60 * 60 * 1000;
  }
  var EXPIRING_SOON_MS = 6 * 60 * 60 * 1000; // amber threshold
  var TICK_MS = 1000;
  var DEALER = 'CJM Auto Garage — Batangas Flagship Pavilion';

  var STATUS_ACTIVE = 'active';
  var STATUS_COMPLETED = 'completed';
  var STATUS_CANCELLED = 'cancelled';

  /* ------------------------------------------------------------------------
     State
     ---------------------------------------------------------------------- */

  var records = [];
  var recordIndex = Object.create(null); // id -> record, rebuilt on render
  var activeFilter = 'active';
  var timerHandle = null;
  var lastScreenReaderMinute = -1;
  var loading = false;

  var dom = {};

  /* ------------------------------------------------------------------------
     Small helpers
     ---------------------------------------------------------------------- */

  function pad2(value) {
    return value < 10 ? '0' + value : String(value);
  }

  function parseDate(value) {
    var stamp = Date.parse(value);
    return isNaN(stamp) ? null : stamp;
  }

  var currency = KabuyoApi.formatPeso;
  var escapeHtml = KabuyoApi.escapeHtml;

  function setText(node, text) {
    if (node && node.textContent !== text) node.textContent = text;
  }

  function dateLabel(iso) {
    var stamp = parseDate(iso);
    if (!stamp) return '—';
    try {
      return new Intl.DateTimeFormat('en-PH', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date(stamp));
    } catch (err) {
      return new Date(stamp).toLocaleString();
    }
  }

  function splitDuration(ms) {
    var total = Math.max(0, Math.floor(ms / 1000));
    return {
      hours: Math.floor(total / 3600),
      minutes: Math.floor((total % 3600) / 60),
      seconds: total % 60,
    };
  }

  /* ------------------------------------------------------------------------
     API → view model
     ---------------------------------------------------------------------- */

  /** One reservation from the API, flattened into the shape the cards use. */
  function toRecord(item) {
    var car = item.car || {};
    return {
      id: String(item.id),
      ref: item.ref,
      carId: car.id ? String(car.id) : '',
      name: car.title || 'Reserved vehicle',
      brand: car.brand || '',
      year: car.year || null,
      image: KabuyoApi.cache.toCutoutUrl(car.primaryImage || car.image || 'assets/cars/car-innova.png'),
      price: Number(car.price) || 0,
      deposit: Number(item.deposit) || 0,
      dealer: DEALER,
      status: item.status,
      createdAt: item.createdAt,
      expiresAt: item.expiresAt,
      closedAt: item.closedAt,
    };
  }

  async function loadLedger() {
    if (loading) return;
    loading = true;

    try {
      var data = await window.KabuyoApi.reservations.mine();
      records = (data.items || []).map(toRecord);
      hideNotice();
      renderAll();
    } catch (error) {
      if (error && error.status === 401) {
        var next = encodeURIComponent('my-reservations.html');
        window.location.href = 'signin.html?next=' + next;
        return;
      }
      showNotice('Could not load your reservations. Check your connection and press Refresh.');
      if (!records.length) renderEmptyState();
    } finally {
      loading = false;
    }
  }

  /* ------------------------------------------------------------------------
     Status logic
     ---------------------------------------------------------------------- */

  function isClosed(record) {
    return record.status === STATUS_COMPLETED || record.status === STATUS_CANCELLED;
  }

  function isExpired(record, now) {
    var expiresAt = parseDate(record.expiresAt);
    return expiresAt !== null && now >= expiresAt;
  }

  /**
   * Zone drives colour, badge text, which tab a card belongs to and which
   * actions it offers: active → expiring (+6h) → expired, or closed.
   */
  function zoneOf(record, now) {
    if (isClosed(record)) return 'closed';
    if (isExpired(record, now)) return 'expired';
    if (parseDate(record.expiresAt) - now <= EXPIRING_SOON_MS) return 'expiring';
    return 'active';
  }

  function matchesFilter(record, now, filter) {
    var zone = zoneOf(record, now);
    if (filter === 'all') return true;
    if (filter === 'active') return zone === 'active' || zone === 'expiring';
    if (filter === 'expiring') return zone === 'expiring';
    if (filter === 'expired') return zone === 'expired';
    if (filter === 'closed') return zone === 'closed';
    return true;
  }

  function sortedForView(now) {
    return records
      .filter(function (record) {
        return matchesFilter(record, now, activeFilter);
      })
      .sort(function (a, b) {
        var zoneA = zoneOf(a, now);
        var zoneB = zoneOf(b, now);
        var openA = zoneA === 'active' || zoneA === 'expiring';
        var openB = zoneB === 'active' || zoneB === 'expiring';

        if (openA && openB) return parseDate(a.expiresAt) - parseDate(b.expiresAt);
        if (openA !== openB) return openA ? -1 : 1;
        return (parseDate(b.closedAt) || 0) - (parseDate(a.closedAt) || 0);
      });
  }

  /* ------------------------------------------------------------------------
     Markup
     ---------------------------------------------------------------------- */

  function badgeText(record, zone) {
    if (zone === 'active') return 'Active hold';
    if (zone === 'expiring') return 'Expiring soon';
    if (zone === 'expired') return 'Allocation released';
    return record.status === STATUS_COMPLETED ? 'Completed' : 'Cancelled';
  }

  function countdownMarkup(record, zone, remaining) {
    if (zone === 'expired' || zone === 'closed') {
      var label =
        zone === 'expired'
          ? 'Hold expired'
          : record.status === STATUS_COMPLETED
            ? 'Purchase completed'
            : 'Reservation cancelled';
      return (
        '<div class="card-countdown" role="timer" aria-live="off" aria-label="' +
        escapeHtml(label) +
        '">' +
        '<span class="countdown-finished">' +
        escapeHtml(label) +
        '</span>' +
        '</div>'
      );
    }

    // Render the real remaining time on first paint, so there is never a frame
    // showing a full 48:00:00 for a hold that is already partly spent.
    var parts = splitDuration(remaining);

    return (
      '<div class="card-countdown" role="timer" aria-live="off" aria-label="Time remaining on this hold">' +
      '<div class="countdown-unit">' +
      '<span class="countdown-digits" data-unit="hours">' +
      pad2(parts.hours) +
      '</span>' +
      '<span class="countdown-label">Hours</span>' +
      '</div>' +
      '<div class="countdown-unit">' +
      '<span class="countdown-digits" data-unit="minutes">' +
      pad2(parts.minutes) +
      '</span>' +
      '<span class="countdown-label">Minutes</span>' +
      '</div>' +
      '<div class="countdown-unit">' +
      '<span class="countdown-digits" data-unit="seconds">' +
      pad2(parts.seconds) +
      '</span>' +
      '<span class="countdown-label">Seconds</span>' +
      '</div>' +
      '</div>'
    );
  }

  function actionsMarkup(record, zone) {
    var id = escapeHtml(record.id);
    var viewCar =
      '<a class="card-action card-action-primary" href="car-details.html?carId=' +
      escapeHtml(record.carId) +
      '">View car</a>';
    var receipt =
      '<a class="card-action" href="reservation-confirmation.html?ref=' +
      escapeHtml(record.ref) +
      '">Receipt</a>';

    if (zone === 'active' || zone === 'expiring') {
      return (
        viewCar +
        receipt +
        '<button type="button" class="card-action" data-action="complete" data-id="' +
        id +
        '">Mark complete</button>' +
        '<button type="button" class="card-action card-action-danger" data-action="cancel" data-id="' +
        id +
        '">Cancel</button>'
      );
    }

    if (zone === 'expired') {
      return (
        '<a class="card-action card-action-primary" href="cars.html">Reserve again</a>' + receipt
      );
    }

    return viewCar + receipt;
  }

  function cardMarkup(record, now) {
    var zone = zoneOf(record, now);
    var remaining = Math.max(0, parseDate(record.expiresAt) - now);
    var percent = Math.min(100, Math.round((remaining / getHoldMs()) * 100));
    var metaBits = [];

    if (record.year) metaBits.push(escapeHtml(record.year));
    if (record.brand) metaBits.push(escapeHtml(record.brand));
    metaBits.push(escapeHtml(record.dealer));

    var progressLabel;
    if (zone === 'expired') progressLabel = 'Hold window closed';
    else if (zone === 'closed')
      progressLabel =
        record.status === STATUS_COMPLETED
          ? 'Completed ' + escapeHtml(dateLabel(record.closedAt))
          : 'Cancelled ' + escapeHtml(dateLabel(record.closedAt));
    else progressLabel = percent + '% remaining';

    return (
      '<article class="reservation-card" data-reservation-id="' +
      escapeHtml(record.id) +
      '" data-zone="' +
      zone +
      '">' +
      '<div class="card-media">' +
      '<img src="' +
      escapeHtml(record.image) +
      '" alt="' +
      escapeHtml(record.name) +
      '" loading="lazy">' +
      '<span class="card-badge">' +
      escapeHtml(badgeText(record, zone)) +
      '</span>' +
      '</div>' +
      '<div class="card-body">' +
      '<div>' +
      '<h2 class="card-heading">' +
      escapeHtml(record.name) +
      '</h2>' +
      '<p class="card-meta">' +
      metaBits.join(' &middot; ') +
      '</p>' +
      '</div>' +
      '<p class="card-id">' +
      escapeHtml(record.ref) +
      '</p>' +
      countdownMarkup(record, zone, remaining) +
      '<div>' +
      '<div class="card-progress-head">' +
      '<span>' +
      (zone === 'closed' ? 'Ledger status' : 'Hold window') +
      '</span>' +
      '<span class="progress-remaining">' +
      progressLabel +
      '</span>' +
      '</div>' +
      '<div class="progress-track"><div class="progress-fill" style="width:' +
      (zone === 'closed' || zone === 'expired' ? 0 : percent) +
      '%"></div></div>' +
      '</div>' +
      '<div class="card-money">' +
      '<div><span class="money-label">List price</span><span class="money-value">' +
      escapeHtml(currency(record.price)) +
      '</span></div>' +
      '<div><span class="money-label">Deposit held</span><span class="money-value is-muted">' +
      escapeHtml(currency(record.deposit)) +
      '</span></div>' +
      '</div>' +
      '<div class="card-actions">' +
      actionsMarkup(record, zone) +
      '</div>' +
      '</div>' +
      '</article>'
    );
  }

  /* ------------------------------------------------------------------------
     Rendering
     ---------------------------------------------------------------------- */

  function renderEmptyState() {
    dom.list.innerHTML = '';
    dom.list.hidden = true;
    dom.empty.hidden = false;
    setText(dom.summary, 'No reservations yet.');
  }

  function renderList(now) {
    var visible = sortedForView(now);

    recordIndex = Object.create(null);
    records.forEach(function (record) {
      recordIndex[record.id] = record;
    });

    if (!records.length) {
      renderEmptyState();
      return;
    }

    dom.empty.hidden = true;
    dom.list.hidden = false;

    if (!visible.length) {
      dom.list.innerHTML =
        '<p class="reservations-summary">Nothing in this view yet — try another tab.</p>';
      return;
    }

    var html = visible
      .map(function (record) {
        return cardMarkup(record, now);
      })
      .join('');
    dom.list.innerHTML = html;
    updateTimers(now);
  }

  function updateTimers(now) {
    var cards = dom.list.querySelectorAll('.reservation-card');
    Array.prototype.forEach.call(cards, function (card) {
      var record = recordIndex[card.getAttribute('data-reservation-id')];
      if (!record) return;

      var zone = zoneOf(record, now);
      if (zone === 'expired' || zone === 'closed') return;

      var remaining = Math.max(0, parseDate(record.expiresAt) - now);
      var parts = splitDuration(remaining);
      var percent = Math.min(100, Math.round((remaining / getHoldMs()) * 100));

      var hoursNode = card.querySelector('[data-unit="hours"]');
      var minutesNode = card.querySelector('[data-unit="minutes"]');
      var secondsNode = card.querySelector('[data-unit="seconds"]');
      var fill = card.querySelector('.progress-fill');
      var progressText = card.querySelector('.progress-remaining');

      setText(hoursNode, pad2(parts.hours));
      setText(minutesNode, pad2(parts.minutes));
      setText(secondsNode, pad2(parts.seconds));
      if (fill) fill.style.width = percent + '%';
      setText(progressText, percent + '% remaining');
    });
  }

  function updateKpis(now) {
    var activeCount = 0;
    var expiringCount = 0;
    var reservedValue = 0;
    var deposits = 0;

    records.forEach(function (record) {
      var zone = zoneOf(record, now);
      if (zone === 'active' || zone === 'expiring') {
        activeCount += 1;
        reservedValue += Number(record.price) || 0;
        deposits += Number(record.deposit) || 0;
      }
      if (zone === 'expiring') expiringCount += 1;
    });

    setText(dom.kpiActive, String(activeCount));
    setText(dom.kpiExpiring, String(expiringCount));
    setText(dom.kpiValue, currency(reservedValue));
    setText(dom.kpiDeposits, currency(deposits));
  }

  function updateCounts(now) {
    var counts = { all: 0, active: 0, expiring: 0, expired: 0, closed: 0 };

    records.forEach(function (record) {
      var zone = zoneOf(record, now);
      counts.all += 1;
      if (zone === 'active') counts.active += 1;
      if (zone === 'expiring') {
        counts.expiring += 1;
        counts.active += 1;
      }
      if (zone === 'expired') counts.expired += 1;
      if (zone === 'closed') counts.closed += 1;
    });

    Object.keys(counts).forEach(function (key) {
      var node = dom.tabs.querySelector('[data-count-for="' + key + '"]');
      setText(node, String(counts[key]));
    });
  }

  function updateSummary(now) {
    var total = records.length;
    if (!total) {
      setText(dom.summary, 'No reservations yet.');
      return;
    }

    var visible = sortedForView(now).length;
    setText(
      dom.summary,
      'Showing ' + visible + ' of ' + total + ' reservation' + (total === 1 ? '' : 's')
    );
  }

  function updateScreenReaderSummary(now) {
    var minute = Math.floor(now / 60000);
    if (minute === lastScreenReaderMinute) return;
    lastScreenReaderMinute = minute;

    var open = records.filter(function (record) {
      var zone = zoneOf(record, now);
      return zone === 'active' || zone === 'expiring';
    });

    if (!open.length) {
      setText(dom.screenReaderSummary, 'No active reservations.');
      return;
    }

    var soonest = open.reduce(function (earliest, record) {
      return parseDate(record.expiresAt) < parseDate(earliest.expiresAt) ? record : earliest;
    }, open[0]);

    var parts = splitDuration(parseDate(soonest.expiresAt) - now);
    setText(
      dom.screenReaderSummary,
      open.length +
        ' active reservation' +
        (open.length === 1 ? '' : 's') +
        '. ' +
        'Nearest expires in ' +
        parts.hours +
        ' hours ' +
        parts.minutes +
        ' minutes.'
    );
  }

  function renderAll() {
    var now = Date.now();
    updateKpis(now);
    updateCounts(now);
    renderList(now);
    updateSummary(now);
    updateScreenReaderSummary(now);
  }

  /* ------------------------------------------------------------------------
     Timer
     ---------------------------------------------------------------------- */

  function zoneChangedSinceRender(now) {
    var changed = false;
    var cards = dom.list.querySelectorAll('.reservation-card');
    Array.prototype.forEach.call(cards, function (card) {
      var record = recordIndex[card.getAttribute('data-reservation-id')];
      if (!record) return;
      if (card.getAttribute('data-zone') !== zoneOf(record, now)) changed = true;
    });
    return changed;
  }

  function tick() {
    var now = Date.now();

    // A card that has just run out of time needs the server's version of the
    // story (the reservation is now `expired` and the car is back on the floor),
    // so refetch rather than relabel it locally.
    if (zoneChangedSinceRender(now)) {
      var ranOut = records.some(function (record) {
        return record.status === STATUS_ACTIVE && isExpired(record, now);
      });
      if (ranOut) loadLedger();
      else renderAll();
      return;
    }

    updateTimers(now);
    updateKpis(now);
    updateCounts(now);
    updateScreenReaderSummary(now);
  }

  function startTimer() {
    stopTimer();
    timerHandle = window.setInterval(tick, TICK_MS);
  }

  function stopTimer() {
    if (timerHandle !== null) {
      window.clearInterval(timerHandle);
      timerHandle = null;
    }
  }

  /* ------------------------------------------------------------------------
     Notices
     ---------------------------------------------------------------------- */

  function showNotice(message) {
    if (!dom.notice) return;
    dom.notice.textContent = message;
    dom.notice.hidden = false;
  }

  function hideNotice() {
    if (!dom.notice) return;
    dom.notice.textContent = '';
    dom.notice.hidden = true;
  }

  /* ------------------------------------------------------------------------
     Actions
     ---------------------------------------------------------------------- */

  function findRecord(id) {
    for (var i = 0; i < records.length; i += 1) {
      if (records[i].id === id) return records[i];
    }
    return null;
  }

  function setBusy(button, busy, label) {
    if (!button) return;
    if (busy) {
      button.disabled = true;
      button.textContent = label || 'Working…';
    } else {
      button.disabled = false;
      if (label) button.textContent = label;
    }
  }

  async function cancelReservation(id, button) {
    var record = findRecord(id);
    if (!record) return;

    var ok = false;
    if (window.KabuyoModal && window.KabuyoModal.confirm) {
      ok = await window.KabuyoModal.confirm({
        title: 'Cancel Reservation ' + record.ref + '?',
        message:
          'The 48-hour hold will be released and the vehicle returns to the public showroom.',
        confirmText: 'Release Hold',
        cancelText: 'Keep Hold',
        tone: 'danger',
        icon: 'ph-warning-circle',
        confirmIcon: 'ph-x-circle',
      });
    }
    if (!ok) return;

    setBusy(button, true, 'Cancelling…');
    try {
      await window.KabuyoApi.reservations.cancel(id);
      await loadLedger();
    } catch (error) {
      showNotice(error.message || 'Could not cancel that reservation.');
      setBusy(button, false, 'Cancel');
    }
  }

  async function completeReservation(id, button) {
    var record = findRecord(id);
    if (!record) return;

    var ok = false;
    if (window.KabuyoModal && window.KabuyoModal.confirm) {
      ok = await window.KabuyoModal.confirm({
        title: 'Complete Purchase for ' + record.ref + '?',
        message:
          'This finalises the purchase: the hold closes and the vehicle leaves the showroom.',
        confirmText: 'Mark Completed',
        cancelText: 'Cancel',
        tone: 'primary',
        icon: 'ph-check-circle',
        confirmIcon: 'ph-check',
      });
    }
    if (!ok) return;

    setBusy(button, true, 'Completing…');
    try {
      await window.KabuyoApi.reservations.complete(id);
      await loadLedger();
    } catch (error) {
      showNotice(error.message || 'Could not complete that reservation.');
      setBusy(button, false, 'Mark complete');
    }
  }

  /* ------------------------------------------------------------------------
     Events
     ---------------------------------------------------------------------- */

  function bindEvents() {
    dom.tabs.addEventListener('click', function (event) {
      var button = event.target.closest('.tab-btn');
      if (!button) return;

      activeFilter = button.getAttribute('data-filter') || 'all';

      Array.prototype.forEach.call(dom.tabs.querySelectorAll('.tab-btn'), function (tab) {
        var isActive = tab === button;
        tab.classList.toggle('is-active', isActive);
        tab.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });

      renderAll();
    });

    dom.list.addEventListener('click', function (event) {
      var actionButton = event.target.closest('[data-action]');
      if (!actionButton) return;

      var action = actionButton.getAttribute('data-action');
      var id = actionButton.getAttribute('data-id');
      if (!id) return;

      if (action === 'cancel') cancelReservation(id, actionButton);
      else if (action === 'complete') completeReservation(id, actionButton);
    });

    if (dom.refresh) {
      dom.refresh.addEventListener('click', function () {
        setBusy(dom.refresh, true, 'Refreshing…');
        loadLedger().then(function () {
          setBusy(dom.refresh, false);
          dom.refresh.textContent = 'Refresh';
        });
      });
    }

    // Catch up immediately when the tab comes back into view instead of waiting
    // for the next tick (background tabs get their timers throttled).
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        tick();
        loadLedger();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ---------------------------------------------------------------------- */

  function cacheDom() {
    dom.list = document.getElementById('reservation-list');
    dom.empty = document.getElementById('empty-state');
    dom.tabs = document.getElementById('filter-tabs');
    dom.summary = document.getElementById('list-summary');
    dom.notice = document.getElementById('ledger-notice');
    dom.kpiActive = document.getElementById('kpi-active');
    dom.kpiExpiring = document.getElementById('kpi-expiring');
    dom.kpiValue = document.getElementById('kpi-value');
    dom.kpiDeposits = document.getElementById('kpi-deposits');
    dom.refresh = document.getElementById('refresh-action');
    dom.screenReaderSummary = document.getElementById('screen-reader-summary');
  }

  function init() {
    cacheDom();

    if (!dom.list || !dom.tabs) return; // page not present; nothing to do

    if (!window.KabuyoApi) {
      showNotice('The KaBuyo service could not be reached. Refresh the page to try again.');
      return;
    }

    records = [];
    renderAll();
    bindEvents();
    if (window.KabuyoApi.config) {
      window.KabuyoApi.config.get().then(function () {
        if (records.length) renderAll();
      });
    }
    loadLedger();
    startTimer();
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') loadLedger();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
