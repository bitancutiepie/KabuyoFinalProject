/**
 * My Reservations — buyer reservation ledger with a live 48-hour hold countdown.
 *
 * Owned by: leannkirstenn
 * Page:     public/my-reservations.html
 * Styles:   public/css/my-reservations.css
 *
 * Design notes
 * ------------
 * 1. Remaining time is always computed as `expiresAt - Date.now()`. It is never
 *    decremented from a counter, so a sleeping laptop, a frozen tab or a page
 *    left open for two days still shows the truth.
 * 2. One interval updates only the digit text nodes. The list is re-rendered
 *    only when something structural changes (a hold expires, a card crosses the
 *    6-hour warning threshold, or the user takes an action).
 * 3. Records live in localStorage under `kabuyo.reservations.v1`. When storage
 *    is unavailable (private mode, locked-down browser) the page keeps working
 *    from memory and says so in a notice.
 * 4. All stored values are treated as untrusted: they are validated on read and
 *    escaped on render, because anyone can edit localStorage by hand.
 */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Constants
     ---------------------------------------------------------------------- */

  var STORAGE_KEY = 'kabuyo.reservations.v1';
  var HOLD_MS = 48 * 60 * 60 * 1000;          // 48-hour allocation window
  var EXPIRING_SOON_MS = 6 * 60 * 60 * 1000;  // amber threshold
  var DEPOSIT_RATE = 0.02;                    // matches reserve.html: 2.0%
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
  var activeFilter = 'all';
  var timerHandle = null;
  var storageOk = true;
  var memoryFallback = [];
  var lastScreenReaderMinute = -1;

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

  function currency(amount) {
    var value = Number(amount);
    if (!isFinite(value)) return '₱0';
    return '₱' + Math.round(value).toLocaleString('en-PH');
  }

  function depositFor(price) {
    return Math.round(Number(price) * DEPOSIT_RATE);
  }

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function setText(node, text) {
    if (node && node.textContent !== text) node.textContent = text;
  }

  function relativeFrom(ms) {
    var minutes = Math.round(ms / 60000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return minutes + ' min ago';
    var hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + ' hour' + (hours === 1 ? '' : 's') + ' ago';
    var days = Math.floor(hours / 24);
    return days + ' day' + (days === 1 ? '' : 's') + ' ago';
  }

  function dateLabel(iso) {
    var stamp = parseDate(iso);
    if (!stamp) return '—';
    try {
      return new Intl.DateTimeFormat('en-PH', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: 'numeric', minute: '2-digit'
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
      seconds: total % 60
    };
  }

  /* ------------------------------------------------------------------------
     Storage
     ---------------------------------------------------------------------- */

  function detectStorage() {
    try {
      var probe = '__kabuyo_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return true;
    } catch (err) {
      return false;
    }
  }

  function isUsableRecord(item) {
    return Boolean(item) &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      item.id.length > 0 &&
      Boolean(parseDate(item.expiresAt));
  }

  function normaliseRecord(item) {
    var status = item.status;
    var known = status === STATUS_ACTIVE || status === STATUS_COMPLETED ||
      status === STATUS_CANCELLED || status === 'expired';
    if (!known) status = STATUS_ACTIVE;
    return {
      id: item.id,
      carId: typeof item.carId === 'string' ? item.carId : '',
      name: typeof item.name === 'string' ? item.name : 'Reserved vehicle',
      brand: typeof item.brand === 'string' ? item.brand : '',
      year: Number(item.year) || null,
      image: typeof item.image === 'string' ? item.image : 'assets/car_CAR_LISTINGS.png',
      price: Number(item.price) || 0,
      deposit: Number(item.deposit) || depositFor(Number(item.price) || 0),
      dealer: typeof item.dealer === 'string' ? item.dealer : DEALER,
      status: status,
      createdAt: parseDate(item.createdAt) ? item.createdAt : new Date().toISOString(),
      expiresAt: item.expiresAt,
      closedAt: parseDate(item.closedAt) ? item.closedAt : null
    };
  }

  function readStore() {
    if (!storageOk) return memoryFallback.slice();

    var raw = null;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch (err) {
      storageOk = false;
      showNotice('This browser is not allowing saved data, so reservations are kept in memory only for this visit.');
      return memoryFallback.slice();
    }

    if (!raw) return [];

    try {
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error('stored value is not a list');
      return parsed.filter(isUsableRecord).map(normaliseRecord);
    } catch (err) {
      showNotice('Your saved reservations could not be read, so the ledger was started fresh. Nothing was deleted from the page.');
      return [];
    }
  }

  function writeStore() {
    if (storageOk) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
        return;
      } catch (err) {
        storageOk = false;
        showNotice('This browser is not allowing saved data, so reservations are kept in memory only for this visit.');
      }
    }
    memoryFallback = records.slice();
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

  /**
   * Persisted status only flips to expired once, so the record keeps a stable
   * closed state instead of being recomputed from the clock forever.
   */
  function syncExpired(now) {
    var changed = false;
    records.forEach(function (record) {
      if (record.status === STATUS_ACTIVE && isExpired(record, now)) {
        record.status = 'expired';
        record.closedAt = new Date(now).toISOString();
        changed = true;
      }
    });
    if (changed) writeStore();
    return changed;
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
    return records.filter(function (record) {
      return matchesFilter(record, now, activeFilter);
    }).sort(function (a, b) {
      var zoneA = zoneOf(a, now);
      var zoneB = zoneOf(b, now);
      var openA = zoneA === 'active' || zoneA === 'expiring';
      var openB = zoneB === 'active' || zoneB === 'expiring';

      if (openA && openB) return parseDate(a.expiresAt) - parseDate(b.expiresAt);
      if (openA !== openB) return openA ? -1 : 1;

      var closedA = parseDate(a.closedAt) || parseDate(a.expiresAt) || 0;
      var closedB = parseDate(b.closedAt) || parseDate(b.expiresAt) || 0;
      return closedB - closedA;
    });
  }

  /* ------------------------------------------------------------------------
     Rendering
     ---------------------------------------------------------------------- */

  function badgeText(record, zone) {
    if (zone === 'active') return 'Active hold';
    if (zone === 'expiring') return 'Expiring soon';
    if (zone === 'expired') return 'Allocation released';
    return record.status === STATUS_COMPLETED ? 'Completed' : 'Cancelled';
  }

  function countdownMarkup(record, zone, remaining) {
    if (zone === 'expired' || zone === 'closed') {
      var label = zone === 'expired'
        ? 'Hold expired'
        : (record.status === STATUS_COMPLETED ? 'Purchase completed' : 'Reservation cancelled');
      return '<div class="card-countdown" role="timer" aria-live="off" aria-label="' + escapeHtml(label) + '">' +
        '<span class="countdown-finished">' + escapeHtml(label) + '</span>' +
        '</div>';
    }

    // Render the real remaining time on first paint, so there is never a frame
    // showing a full 48:00:00 for a hold that is already partly spent.
    var parts = splitDuration(remaining);

    return '<div class="card-countdown" role="timer" aria-live="off" aria-label="Time remaining on this hold">' +
      '<div class="countdown-unit">' +
      '<span class="countdown-digits" data-unit="hours">' + pad2(parts.hours) + '</span>' +
      '<span class="countdown-label">Hours</span>' +
      '</div>' +
      '<div class="countdown-unit">' +
      '<span class="countdown-digits" data-unit="minutes">' + pad2(parts.minutes) + '</span>' +
      '<span class="countdown-label">Minutes</span>' +
      '</div>' +
      '<div class="countdown-unit">' +
      '<span class="countdown-digits" data-unit="seconds">' + pad2(parts.seconds) + '</span>' +
      '<span class="countdown-label">Seconds</span>' +
      '</div>' +
      '</div>';
  }

  function actionsMarkup(record, zone) {
    var id = escapeHtml(record.id);
    var viewCar = '<a class="card-action card-action-primary" href="car-details.html">View car</a>';

    if (zone === 'active' || zone === 'expiring') {
      return viewCar +
        '<button type="button" class="card-action" data-action="complete" data-id="' + id + '">Mark complete</button>' +
        '<button type="button" class="card-action card-action-danger" data-action="cancel" data-id="' + id + '">Cancel</button>';
    }

    if (zone === 'expired') {
      return '<a class="card-action card-action-primary" href="cars.html">Reserve again</a>' +
        '<button type="button" class="card-action" data-action="dismiss" data-id="' + id + '">Dismiss</button>';
    }

    return viewCar +
      '<button type="button" class="card-action" data-action="dismiss" data-id="' + id + '">Dismiss</button>';
  }

  function cardMarkup(record, now) {
    var zone = zoneOf(record, now);
    var remaining = Math.max(0, parseDate(record.expiresAt) - now);
    var percent = Math.min(100, Math.round((remaining / HOLD_MS) * 100));
    var metaBits = [];

    if (record.year) metaBits.push(escapeHtml(record.year));
    if (record.brand) metaBits.push(escapeHtml(record.brand));
    metaBits.push(escapeHtml(record.dealer));

    var progressLabel;
    if (zone === 'expired') progressLabel = 'Hold window closed';
    else if (zone === 'closed') progressLabel = record.status === STATUS_COMPLETED ? 'Completed ' + escapeHtml(dateLabel(record.closedAt)) : 'Cancelled ' + escapeHtml(dateLabel(record.closedAt));
    else progressLabel = percent + '% remaining';

    return '<article class="reservation-card" data-reservation-id="' + escapeHtml(record.id) + '" data-zone="' + zone + '">' +
      '<div class="card-media">' +
      '<img src="' + escapeHtml(record.image) + '" alt="' + escapeHtml(record.name) + '" loading="lazy">' +
      '<span class="card-badge">' + escapeHtml(badgeText(record, zone)) + '</span>' +
      '</div>' +
      '<div class="card-body">' +
      '<div>' +
      '<h2 class="card-heading">' + escapeHtml(record.name) + '</h2>' +
      '<p class="card-meta">' + metaBits.join(' &middot; ') + '</p>' +
      '</div>' +
      '<p class="card-id">' + escapeHtml(record.id) + '</p>' +
      countdownMarkup(record, zone, remaining) +
      '<div>' +
      '<div class="card-progress-head">' +
      '<span>' + (zone === 'closed' ? 'Ledger status' : 'Hold window') + '</span>' +
      '<span class="progress-remaining">' + progressLabel + '</span>' +
      '</div>' +
      '<div class="progress-track"><div class="progress-fill" style="width:' + (zone === 'closed' || zone === 'expired' ? 0 : percent) + '%"></div></div>' +
      '</div>' +
      '<div class="card-money">' +
      '<div><span class="money-label">List price</span><span class="money-value">' + escapeHtml(currency(record.price)) + '</span></div>' +
      '<div><span class="money-label">Deposit held</span><span class="money-value is-muted">' + escapeHtml(currency(record.deposit)) + '</span></div>' +
      '</div>' +
      '<div class="card-actions">' + actionsMarkup(record, zone) + '</div>' +
      '</div>' +
      '</article>';
  }

  function renderList(now) {
    var visible = sortedForView(now);

    recordIndex = Object.create(null);
    records.forEach(function (record) { recordIndex[record.id] = record; });

    if (!records.length) {
      dom.list.innerHTML = '';
      dom.list.hidden = true;
      dom.empty.hidden = false;
      return;
    }

    dom.empty.hidden = true;
    dom.list.hidden = false;

    if (!visible.length) {
      dom.list.innerHTML = '<p class="reservations-summary">Nothing in this view yet — try another tab.</p>';
      return;
    }

    var html = visible.map(function (record) { return cardMarkup(record, now); }).join('');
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
      var percent = Math.min(100, Math.round((remaining / HOLD_MS) * 100));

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
      if (zone === 'expiring') { counts.expiring += 1; counts.active += 1; }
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
      dom.clearAll.hidden = true;
      // The empty state carries its own loader button; hide the duplicate.
      dom.loadSamplesAction.hidden = true;
      return;
    }

    var visible = sortedForView(now).length;
    setText(dom.summary, 'Showing ' + visible + ' of ' + total + ' reservation' + (total === 1 ? '' : 's'));
    dom.clearAll.hidden = false;
    dom.loadSamplesAction.hidden = false;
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
    setText(dom.screenReaderSummary,
      open.length + ' active reservation' + (open.length === 1 ? '' : 's') + '. ' +
      'Nearest expires in ' + parts.hours + ' hours ' + parts.minutes + ' minutes.');
  }

  function renderAll() {
    var now = Date.now();
    syncExpired(now);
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
    var expiredSomething = syncExpired(now);

    if (expiredSomething || zoneChangedSinceRender(now)) {
      renderAll();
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
    dom.notice.textContent = message;
    dom.notice.hidden = false;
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

  function cancelReservation(id) {
    var record = findRecord(id);
    if (!record) return;
    var ok = window.confirm('Cancel reservation ' + record.id + '?\n\nThe 48-hour hold will be released and the vehicle returns to the public showroom.');
    if (!ok) return;

    record.status = STATUS_CANCELLED;
    record.closedAt = new Date().toISOString();
    writeStore();
    renderAll();
  }

  function completeReservation(id) {
    var record = findRecord(id);
    if (!record) return;
    var ok = window.confirm('Mark ' + record.id + ' as completed?\n\nThis simulates finalising the purchase. The hold closes and the deposit is no longer counted as held.');
    if (!ok) return;

    record.status = STATUS_COMPLETED;
    record.closedAt = new Date().toISOString();
    writeStore();
    renderAll();
  }

  function dismissReservation(id) {
    var record = findRecord(id);
    if (!record) return;
    var ok = window.confirm('Remove ' + record.id + ' from this browser?\n\nThe record cannot be restored. This only affects your own copy of the ledger.');
    if (!ok) return;

    records = records.filter(function (item) { return item.id !== id; });
    writeStore();
    renderAll();
  }

  function clearAll() {
    if (!records.length) return;
    var ok = window.confirm('Remove all ' + records.length + ' reservation' + (records.length === 1 ? '' : 's') + ' from this browser?\n\nThis cannot be undone.');
    if (!ok) return;

    records = [];
    writeStore();
    renderAll();
  }

  /* ------------------------------------------------------------------------
     Sample data (demo only — replaced by the API when the backend lands)
     ---------------------------------------------------------------------- */

  function buildSamples(now) {
    var minute = 60 * 1000;
    var hour = 60 * minute;
    var day = 24 * hour;

    return [
      {
        id: 'KB-RES-89211',
        carId: 'sportivo-x-2021',
        name: '2021 Sportivo X 2.5 Ddi',
        brand: 'Isuzu',
        year: 2021,
        image: 'assets/car_2021_Isuzu_Sportivo_X_2_5_Ddi_.png',
        price: 720000,
        deposit: 14400,
        dealer: DEALER,
        status: STATUS_ACTIVE,
        createdAt: new Date(now - 11 * minute).toISOString(),
        expiresAt: new Date(now - 11 * minute + HOLD_MS).toISOString()
      },
      {
        id: 'KB-RES-89304',
        carId: 'vios-2022',
        name: '2022 Vios 1.5 G CVT',
        brand: 'Toyota',
        year: 2022,
        image: 'assets/car_2022_Toyota_Vios_1_5_G_Philipp.png',
        price: 760000,
        deposit: 15200,
        dealer: DEALER,
        status: STATUS_ACTIVE,
        createdAt: new Date(now - (HOLD_MS - 4 * hour - 12 * minute)).toISOString(),
        expiresAt: new Date(now + 4 * hour + 12 * minute).toISOString()
      },
      {
        id: 'KB-RES-88817',
        carId: 'montero-sport-2020',
        name: '2020 Montero Sport GT',
        brand: 'Mitsubishi',
        year: 2020,
        image: 'assets/car_2020_Mitsubishi_Montero_Sport_.png',
        price: 1420000,
        deposit: 28400,
        dealer: DEALER,
        status: 'expired',
        createdAt: new Date(now - 4 * day).toISOString(),
        expiresAt: new Date(now - 2 * day).toISOString(),
        closedAt: new Date(now - 2 * day).toISOString()
      },
      {
        id: 'KB-RES-88102',
        carId: 'fortuner-2023',
        name: '2023 Fortuner 2.8 GR-S',
        brand: 'Toyota',
        year: 2023,
        image: 'assets/car_2023_Toyota_Fortuner_2_8_GR_S_.png',
        price: 2390000,
        deposit: 47800,
        dealer: DEALER,
        status: STATUS_COMPLETED,
        createdAt: new Date(now - 6 * day).toISOString(),
        expiresAt: new Date(now - 4 * day).toISOString(),
        closedAt: new Date(now - 5 * day).toISOString()
      }
    ];
  }

  function loadSamples() {
    var now = Date.now();
    var existing = Object.create(null);
    records.forEach(function (record) { existing[record.id] = true; });

    var fresh = buildSamples(now).filter(function (sample) {
      return !existing[sample.id];
    });

    if (!fresh.length) {
      window.alert('The sample reservations are already in your ledger.');
      return;
    }

    if (records.length) {
      var ok = window.confirm('Add ' + fresh.length + ' sample reservation' + (fresh.length === 1 ? '' : 's') + ' alongside your current list?');
      if (!ok) return;
    }

    records = records.concat(fresh.map(normaliseRecord));
    writeStore();
    renderAll();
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

      if (action === 'cancel') cancelReservation(id);
      else if (action === 'complete') completeReservation(id);
      else if (action === 'dismiss') dismissReservation(id);
    });

    dom.loadSamplesAction.addEventListener('click', loadSamples);
    dom.loadSamplesEmpty.addEventListener('click', loadSamples);
    dom.clearAll.addEventListener('click', clearAll);

    // A second tab changing the ledger should not show stale data here.
    window.addEventListener('storage', function (event) {
      if (event.key !== STORAGE_KEY) return;
      records = readStore();
      renderAll();
    });

    // Catch up immediately when the tab comes back into view instead of waiting
    // for the next tick (background tabs get their timers throttled).
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) tick();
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
    dom.notice = document.getElementById('storage-notice');
    dom.kpiActive = document.getElementById('kpi-active');
    dom.kpiExpiring = document.getElementById('kpi-expiring');
    dom.kpiValue = document.getElementById('kpi-value');
    dom.kpiDeposits = document.getElementById('kpi-deposits');
    dom.clearAll = document.getElementById('clear-all-action');
    dom.loadSamplesAction = document.getElementById('load-samples-action');
    dom.loadSamplesEmpty = document.getElementById('load-samples-empty');
    dom.screenReaderSummary = document.getElementById('screen-reader-summary');
  }

  function init() {
    cacheDom();

    if (!dom.list || !dom.tabs) return; // page not present; nothing to do

    storageOk = detectStorage();
    if (!storageOk) {
      showNotice('This browser is not allowing saved data, so reservations are kept in memory only for this visit.');
    }

    records = readStore();
    renderAll();
    bindEvents();
    startTimer();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
