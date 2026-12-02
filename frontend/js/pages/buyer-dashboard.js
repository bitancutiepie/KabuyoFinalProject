/**
 * KaBuyo — Buyer Dashboard Command Deck
 * Hydrates account overview, live 48-hour hold stage + countdown, activity tabs, and showroom picks.
 */
(function (global) {
  'use strict';

  var holdTimerId = null;
  var currentReservations = [];
  var currentSellSubmissions = [];
  var currentPicks = [];
  var currentHoldHours = 48;
  var showReleasedHistory = false;

  document.addEventListener('DOMContentLoaded', initDashboard);
  window.addEventListener('pagehide', stopHoldTimer);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && global.KabuyoApi) {
      loadBuyerData().catch(function () {});
    }
  });

  async function initDashboard() {
    var api = global.KabuyoApi;
    if (!api) return;

    // 1. Hydrate config & auth session in parallel
    var configPromise = api.config && api.config.get ? api.config.get() : Promise.resolve(null);
    var authPromise = api.auth && api.auth.me ? api.auth.me() : Promise.resolve(null);

    try {
      var initResults = await Promise.all([configPromise, authPromise]);
      var authRes = initResults[1];
      if (api.business && Number(api.business.reservationHours) > 0) {
        currentHoldHours = Number(api.business.reservationHours);
      }
      if (!authRes || !authRes.user) {
        window.location.href = 'account-required.html?next=buyer-dashboard.html';
        return;
      }
      renderUserProfile(authRes.user);
      updateDynamicCopy();
    } catch (err) {
      console.warn('Auth check error on dashboard:', err);
      window.location.href = 'account-required.html?next=buyer-dashboard.html';
      return;
    }

    initTabs();
    initSignOut();
    initReleaseHold();

    await loadBuyerData();
  }

  async function loadBuyerData() {
    var api = global.KabuyoApi;
    if (!api) return;

    var results = await Promise.allSettled([
      api.reservations && api.reservations.mine ? api.reservations.mine() : Promise.resolve({ items: [] }),
      api.sell && api.sell.mine ? api.sell.mine() : Promise.resolve({ items: [] }),
      api.cars && api.cars.list
        ? api.cars.list({ status: 'available', limit: 6 })
        : Promise.resolve({ items: [] }),
    ]);

    var res = results[0].status === 'fulfilled' ? results[0].value : { items: [] };
    var sellData = results[1].status === 'fulfilled' ? results[1].value : { items: [] };
    var carsData = results[2].status === 'fulfilled' ? results[2].value : { items: [] };

    currentReservations = Array.isArray(res) ? res : (res && res.items) || [];
    currentSellSubmissions = Array.isArray(sellData) ? sellData : (sellData && sellData.items) || [];
    currentPicks = Array.isArray(carsData) ? carsData : (carsData && carsData.items) || [];

    renderDashboardState();
  }

  function renderUserProfile(user) {
    var displayName = user.fullName || user.name || user.email || 'Client Account';
    setText('bd-user-name', displayName);
    setText('bd-user-email', user.email || '');

    var firstName = String(user.fullName || user.name || 'Client')
      .trim()
      .split(/\s+/)[0];
    setText('bd-welcome-name', firstName || 'Client');

    var words = String(displayName).trim().split(/\s+/).filter(Boolean);
    var initials = 'KB';
    if (words.length >= 2) {
      initials = (words[0][0] + words[words.length - 1][0]).toUpperCase();
    } else if (words.length === 1) {
      initials = words[0].slice(0, 2).toUpperCase();
    }
    setText('bd-user-initials', initials);
  }

  function updateDynamicCopy() {
    var depositPct =
      global.KabuyoApi && global.KabuyoApi.business
        ? Math.round(Number(global.KabuyoApi.business.depositRate || 0.02) * 1000) / 10
        : 2;
    setText('bd-metric-holds-note', currentHoldHours + '-hour showroom locks');
    setText(
      'bd-empty-copy',
      'Reserve any certified vehicle for ' +
        currentHoldHours +
        ' hours with a ' +
        depositPct +
        '% refundable holding deposit to take it off the public showroom.'
    );
  }

  function isLiveHold(item) {
    if (!item || item.status !== 'active') return false;
    if (!item.expiresAt) return true;
    return new Date(item.expiresAt).getTime() > Date.now();
  }

  function renderDashboardState() {
    var api = global.KabuyoApi;
    var activeHolds = currentReservations.filter(isLiveHold);
    var totalEscrowed = activeHolds.reduce(function (sum, item) {
      return sum + (Number(item.deposit) || 0);
    }, 0);

    setText('bd-metric-holds-val', String(activeHolds.length));
    setText('bd-nav-holds-count', String(activeHolds.length));
    if (global.KabuyoBuyerShell && global.KabuyoBuyerShell.updateHoldsCount) {
      global.KabuyoBuyerShell.updateHoldsCount(activeHolds.length);
    }
    setText('bd-metric-escrow-val', api.formatPeso(totalEscrowed));
    setText(
      'bd-metric-total-val',
      String(activeHolds.length + currentSellSubmissions.length)
    );
    setText('bd-tab-holds-count', String(activeHolds.length));
    setText('bd-tab-sells-count', String(currentSellSubmissions.length));

    renderHeroStage(activeHolds[0] || null);
    renderReservationsList(currentReservations);
    renderSellSubmissionsList(currentSellSubmissions);
    renderAvailablePicks(currentPicks, activeHolds);
  }

  function renderHeroStage(reservation) {
    stopHoldTimer();
    var activeEl = document.getElementById('bd-stage-active');
    var emptyEl = document.getElementById('bd-stage-empty');
    if (!activeEl || !emptyEl) return;

    if (!reservation) {
      activeEl.hidden = true;
      emptyEl.hidden = false;
      return;
    }

    activeEl.hidden = false;
    emptyEl.hidden = true;

    var api = global.KabuyoApi;
    var live = isLiveHold(reservation);
    var car = reservation.car || {};
    var price = Number(car.price) || 0;
    var deposit = Number(reservation.deposit) || 0;
    var balance = Math.max(0, price - deposit);

    setText('bd-stage-heading', live ? 'Active Hold' : 'Latest Reservation');
    setText('bd-stage-status-text', live ? currentHoldHours + '-Hour Hold Active' : statusLabel(reservation.status));
    setText('bd-stage-ref', reservation.ref ? 'Ref #' + reservation.ref : 'Ref #—');

    var brandWord = String(car.brand || car.title || 'KABUYO')
      .trim()
      .split(/\s+/)[0]
      .toUpperCase();
    setText('bd-stage-watermark', brandWord || 'KABUYO');

    setText('bd-spotlight-title', car.title || 'Reserved Vehicle');
    var specParts = [];
    if (car.stockNo) specParts.push('Stock #' + car.stockNo);
    if (car.transmissionLabel) specParts.push(car.transmissionLabel);
    if (car.fuelLabel) specParts.push(car.fuelLabel);
    if (reservation.createdAt) specParts.push('Placed ' + api.formatDate(reservation.createdAt));
    setText('bd-spotlight-specs', specParts.join(' · ') || 'Reserved under your account');

    setText('bd-spotlight-price', api.formatPeso(price));
    setText('bd-spotlight-deposit', api.formatPeso(deposit));
    setText('bd-spotlight-balance', api.formatPeso(balance));

    var img = document.getElementById('bd-spotlight-img');
    var rawImg = car.primaryImage || car.image || 'assets/cars/car-innova.png';
    if (img) {
      img.dataset.fb = '';
      img.onerror = function () {
        if (!img.dataset.fb) {
          img.dataset.fb = '1';
          img.src = rawImg;
        }
      };
      img.src = api.cache.toCutoutUrl(rawImg);
      img.alt = car.title || 'Reserved vehicle';
    }

    var receiptBtn = document.getElementById('bd-spotlight-receipt-btn');
    if (receiptBtn && reservation.ref) {
      receiptBtn.href = 'reservation-confirmation.html?ref=' + encodeURIComponent(reservation.ref);
    }

    var tdBtn = document.getElementById('bd-stage-testdrive-btn');
    if (tdBtn) {
      tdBtn.href = car.id ? 'test-drive.html?carId=' + encodeURIComponent(car.id) : 'test-drive.html';
    }

    if (car.id) {
      document.querySelectorAll('a[href^="loan-calculator.html"]').forEach(function (link) {
        link.href = 'loan-calculator.html?carId=' + encodeURIComponent(car.id);
      });
    }

    var releaseBtn = document.getElementById('bd-stage-release-btn');
    if (releaseBtn) {
      releaseBtn.hidden = !live;
      releaseBtn.dataset.reservationId = reservation.id ? String(reservation.id) : '';
      releaseBtn.dataset.carTitle = car.title || 'this vehicle';
    }

    var countdownWrap = document.getElementById('bd-stage-countdown-wrap');
    if (countdownWrap) {
      if (live && reservation.expiresAt) {
        countdownWrap.hidden = false;
        setText(
          'bd-stage-expires',
          'Expires ' +
            api.formatDate(reservation.expiresAt, {
              day: '2-digit',
              month: 'short',
              hour: 'numeric',
              minute: '2-digit',
            })
        );
        startHoldTimer(reservation.createdAt, reservation.expiresAt);
      } else {
        countdownWrap.hidden = true;
      }
    }
  }

  function startHoldTimer(createdAtIso, expiresAtIso) {
    stopHoldTimer();
    var endMs = new Date(expiresAtIso).getTime();
    var startMs = createdAtIso
      ? new Date(createdAtIso).getTime()
      : endMs - currentHoldHours * 3600 * 1000;
    var totalWindowMs = Math.max(1000, endMs - startMs);

    function tick() {
      var remainingMs = Math.max(0, endMs - Date.now());
      var totalSec = Math.floor(remainingMs / 1000);
      var hrs = String(Math.floor(totalSec / 3600)).padStart(2, '0');
      var mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
      var secs = String(totalSec % 60).padStart(2, '0');
      setText('bd-stage-timer', hrs + ':' + mins + ':' + secs);

      var pct = Math.max(0, Math.min(100, Math.round((remainingMs / totalWindowMs) * 100)));
      var fill = document.getElementById('bd-stage-progress-fill');
      var bar = document.getElementById('bd-stage-progress');
      if (fill) fill.style.inlineSize = pct + '%';
      if (bar) bar.setAttribute('aria-valuenow', String(pct));

      if (remainingMs <= 0) {
        stopHoldTimer();
        setText('bd-stage-status-text', 'Hold Expired');
        loadBuyerData().catch(function () {});
      }
    }

    tick();
    holdTimerId = window.setInterval(tick, 1000);
  }

  function stopHoldTimer() {
    if (holdTimerId !== null) {
      window.clearInterval(holdTimerId);
      holdTimerId = null;
    }
  }

  function renderReservationsList(items) {
    var list = document.getElementById('bd-holds-list');
    if (!list) return;
    var api = global.KabuyoApi;
    var esc = api.escapeHtml;

    var activeItems = items.filter(isLiveHold);
    var historyCount = Math.max(0, items.length - activeItems.length);
    var visible = showReleasedHistory ? items : activeItems;

    var toggleHtml = historyCount
      ? '<li class="bd-list-toggle" style="padding: 8px 0 0; text-align: right;">' +
        '<button type="button" id="bd-toggle-history" class="bd-inline-link" style="background: transparent; border: none; cursor: pointer; font-size: 12px; color: #b6bdc4;">' +
        '<span class="ph ph-clock-counter-clockwise" aria-hidden="true"></span>' +
        '<span>' +
        (showReleasedHistory
          ? 'Hide released / expired'
          : 'Show released / expired (' + historyCount + ')') +
        '</span></button></li>'
      : '';

    if (!visible.length) {
      list.innerHTML =
        '<li class="bd-list-empty">' +
        '<p>' +
        (historyCount
          ? 'No active vehicle holds. Released and expired holds are hidden.'
          : 'You have no vehicle reservations yet.') +
        '</p>' +
        '<a href="cars.html" class="bd-inline-link">' +
        '<span class="ph ph-car" aria-hidden="true"></span>' +
        '<span>Browse Certified Fleet</span>' +
        '</a></li>' +
        toggleHtml;
    } else {
      list.innerHTML =
        visible
          .slice(0, 6)
          .map(function (item) {
            var car = item.car || {};
            var rawImg = car.primaryImage || car.image || 'assets/cars/car-innova.png';
            var cutoutImg = api.cache.toCutoutUrl(rawImg);
            var live = isLiveHold(item);
            var href = item.ref
              ? 'reservation-confirmation.html?ref=' + encodeURIComponent(item.ref)
              : 'my-reservations.html';
            return (
              '<li><a class="bd-activity-row" href="' +
              esc(href) +
              '">' +
              '<div class="bd-row-thumb">' +
              '<img src="' +
              esc(cutoutImg) +
              '" alt="' +
              esc(car.title || 'Vehicle') +
              '" loading="lazy" data-fallback="' +
              esc(rawImg) +
              '" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src=this.dataset.fallback;}" />' +
              '</div>' +
              '<div class="bd-row-body">' +
              '<h3 class="bd-row-title">' +
              esc(car.title || 'Reserved Vehicle') +
              '</h3>' +
              '<p class="bd-row-meta">' +
              esc('Ref #' + (item.ref || '—') + ' · ' + api.formatDate(item.createdAt)) +
              '</p>' +
              '</div>' +
              '<div class="bd-row-aside">' +
              '<span class="bd-row-price">' +
              esc(api.formatPeso(item.deposit || car.price || 0)) +
              '</span>' +
              '<span class="bd-row-badge' +
              (live ? ' is-active' : '') +
              '">' +
              esc(statusLabel(live ? 'active' : item.status)) +
              '</span>' +
              '</div>' +
              '</a></li>'
            );
          })
          .join('') + toggleHtml;
    }

    var toggleBtn = document.getElementById('bd-toggle-history');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        showReleasedHistory = !showReleasedHistory;
        renderReservationsList(currentReservations);
      });
    }
  }

  function renderSellSubmissionsList(items) {
    var list = document.getElementById('bd-sells-list');
    if (!list) return;
    var api = global.KabuyoApi;
    var esc = api.escapeHtml;

    if (!items.length) {
      list.innerHTML =
        '<li class="bd-list-empty">' +
        '<p>You have not submitted a vehicle to sell yet.</p>' +
        '<a href="sell.html" class="bd-inline-link">' +
        '<span class="ph ph-tag" aria-hidden="true"></span>' +
        '<span>Submit a Vehicle</span>' +
        '</a></li>';
      return;
    }

    list.innerHTML = items
      .slice(0, 6)
      .map(function (item) {
        var v = item.vehicle || {};
        var pricing = item.pricing || {};
        var brand = v.brand === 'Other' ? v.brandOther || 'Vehicle' : v.brand || 'Vehicle';
        var model = v.model === 'Other' ? v.modelOther || '' : v.model || '';
        var title = [v.year, brand, model].filter(Boolean).join(' ') || 'Consignment Submission';
        var priceText = pricing.askingPriceLabel || api.formatPeso(pricing.askingPrice || 0);
        return (
          '<li><a class="bd-activity-row" href="sell.html">' +
          '<div class="bd-row-icon" aria-hidden="true"><span class="ph ph-tag"></span></div>' +
          '<div class="bd-row-body">' +
          '<h3 class="bd-row-title">' +
          esc(title) +
          '</h3>' +
          '<p class="bd-row-meta">' +
          esc('Ref #' + (item.ref || '—') + ' · ' + api.formatDate(item.createdAt)) +
          '</p>' +
          '</div>' +
          '<div class="bd-row-aside">' +
          '<span class="bd-row-price">' +
          esc(priceText) +
          '</span>' +
          '<span class="bd-row-badge">' +
          esc(statusLabel(item.status)) +
          '</span>' +
          '</div>' +
          '</a></li>'
        );
      })
      .join('');
  }

  function renderAvailablePicks(cars, activeHolds) {
    var list = document.getElementById('bd-picks-list');
    if (!list) return;
    var api = global.KabuyoApi;
    var esc = api.escapeHtml;

    var heldIds = new Set(
      (activeHolds || [])
        .map(function (h) {
          return h.car && Number(h.car.id);
        })
        .filter(Boolean)
    );

    var filtered = cars.filter(function (c) {
      return !heldIds.has(Number(c.id));
    });
    var picks = (filtered.length ? filtered : cars).slice(0, 3);

    if (!picks.length) {
      list.innerHTML =
        '<li class="bd-list-empty">' +
        '<p>Browse the showroom to discover newly inspected units.</p>' +
        '<a href="cars.html" class="bd-inline-link">' +
        '<span class="ph ph-arrow-right" aria-hidden="true"></span>' +
        '<span>Open Showroom</span>' +
        '</a></li>';
      return;
    }

    list.innerHTML = picks
      .map(function (car) {
        var rawImg = car.primaryImage || 'assets/cars/car-innova.png';
        var cutoutImg = api.cache.toCutoutUrl(rawImg);
        var specs = [car.transmissionLabel, car.fuelLabel, car.mileageLabel]
          .filter(Boolean)
          .join(' · ');
        return (
          '<li><a class="bd-pick-row" href="car-details.html?carId=' +
          encodeURIComponent(car.id) +
          '">' +
          '<div class="bd-row-thumb">' +
          '<img src="' +
          esc(cutoutImg) +
          '" alt="' +
          esc(car.title || 'Vehicle') +
          '" loading="lazy" data-fallback="' +
          esc(rawImg) +
          '" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src=this.dataset.fallback;}" />' +
          '</div>' +
          '<div class="bd-row-body">' +
          '<h3 class="bd-row-title">' +
          esc(car.title || 'Certified Vehicle') +
          '</h3>' +
          '<p class="bd-row-meta">' +
          esc(specs || '160-Point Certified') +
          '</p>' +
          '</div>' +
          '<div class="bd-row-aside">' +
          '<span class="bd-row-price">' +
          esc(car.priceLabel || api.formatPeso(car.price || 0)) +
          '</span>' +
          '<span class="bd-row-badge">Available</span>' +
          '</div>' +
          '</a></li>'
        );
      })
      .join('');
  }

  function initTabs() {
    var tabs = Array.from(document.querySelectorAll('.bd-tab[role="tab"]'));
    var panels = Array.from(document.querySelectorAll('.bd-ledger-panel[role="tabpanel"]'));
    if (!tabs.length) return;

    function activate(targetTab) {
      tabs.forEach(function (tab) {
        var selected = tab === targetTab;
        tab.classList.toggle('is-active', selected);
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
      });
      panels.forEach(function (panel) {
        panel.hidden = panel.id !== targetTab.getAttribute('aria-controls');
      });

      var footerLink = document.getElementById('bd-ledger-footer-link');
      if (footerLink) {
        var isSells = targetTab.id === 'bd-tab-sells';
        footerLink.href = isSells ? 'sell.html' : 'my-reservations.html';
        var spanText = footerLink.querySelector('span:last-child');
        if (spanText) {
          spanText.textContent = isSells ? 'Go to Sell Your Car' : 'View all in My Reservations';
        }
      }
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activate(tab);
      });
      tab.addEventListener('keydown', function (event) {
        var nextIndex = null;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;
        if (nextIndex !== null) {
          event.preventDefault();
          tabs[nextIndex].focus();
          activate(tabs[nextIndex]);
        }
      });
    });
  }

  function initReleaseHold() {
    var btn = document.getElementById('bd-stage-release-btn');
    if (!btn) return;

    btn.addEventListener('click', async function () {
      var id = btn.dataset.reservationId;
      var title = btn.dataset.carTitle || 'this vehicle';
      if (!id || !global.KabuyoApi || !global.KabuyoApi.reservations) return;

      var ok = true;
      if (global.KabuyoModal && global.KabuyoModal.confirm) {
        ok = await global.KabuyoModal.confirm({
          title: 'Release hold?',
          message: 'Release your hold on ' + title + '? Other buyers will be able to reserve it.',
          confirmText: 'Release Hold',
          cancelText: 'Keep Hold',
          tone: 'neutral',
          icon: 'ph-x-circle',
          confirmIcon: 'ph-x-circle',
        });
      }
      if (!ok) return;

      btn.disabled = true;
      try {
        await global.KabuyoApi.reservations.cancel(id);
        announce('Hold released.');
        await loadBuyerData();
      } catch (err) {
        announce((err && err.message) || 'Could not release hold. Try again.');
      } finally {
        btn.disabled = false;
      }
    });
  }

  function initSignOut() {
    ['bd-signout-btn', 'bd-signout-btn-compact'].forEach(function (btnId) {
      var btn = document.getElementById(btnId);
      if (!btn) return;
      btn.addEventListener('click', async function (e) {
        e.preventDefault();
        var ok = true;
        if (global.KabuyoModal && global.KabuyoModal.confirm) {
          ok = await global.KabuyoModal.confirm({
            title: 'Sign Out?',
            message: 'Are you sure you want to sign out of your account?',
            confirmText: 'Sign Out',
            cancelText: 'Stay Signed In',
            tone: 'neutral',
            icon: 'ph-sign-out',
            confirmIcon: 'ph-sign-out',
          });
        }
        if (!ok) return;

        try {
          if (global.KabuyoApi && global.KabuyoApi.auth && global.KabuyoApi.auth.logout) {
            await global.KabuyoApi.auth.logout();
          }
        } catch {
          // Proceed to landing regardless of logout network hiccup.
        }
        window.location.href = 'index.html';
      });
    });
  }

  function statusLabel(raw) {
    var map = {
      active: 'Active Hold',
      completed: 'Completed',
      cancelled: 'Released',
      expired: 'Expired',
      pending: 'Under Review',
      approved: 'Approved',
      rejected: 'Declined',
    };
    var key = String(raw || '').toLowerCase();
    return map[key] || (raw ? String(raw) : 'Recorded');
  }

  function announce(msg) {
    var region = document.getElementById('bd-live-status');
    if (region) region.textContent = msg;
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el && el.textContent !== text) el.textContent = text;
  }
})(window);
