/**
 * Vehicle detail page.
 *
 * Everything on this page comes from GET /api/cars/:id — the headline, price,
 * specs, gallery and the three similar cars. No car data is typed into the
 * HTML any more; ?carId picks the car.
 */
(function () {
  'use strict';

  if (!window.KabuyoApi) return;

  const $ = (id) => document.getElementById(id);
  const esc = window.KabuyoApi.escapeHtml;
  const escapeRegExp = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const params = new URLSearchParams(window.location.search);
  const requested = Number(params.get('carId')) || null;

  function specRow(label, value) {
    if (!value) return '';
    return (
      '<div class="detail-spec"><span>' +
      esc(label) +
      '</span><strong>' +
      esc(value) +
      '</strong></div>'
    );
  }

  function renderFacts(car) {
    const grid = $('cd-facts');
    if (!grid) return;

    const facts = [
      ['Assurance', car.assuranceLabel || 'Listed'],
      ['Condition', car.conditionType === 'certified' ? 'Certified' : 'Used'],
      ['Viewing hub', car.cityHub || 'Batangas'],
    ];

    grid.innerHTML = facts
      .map(
        (fact) =>
          '<div class="detail-condition-item">' +
          '<div style="font-weight: 600; color: #fff; font-size: 13px; margin-bottom: 4px;">' +
          esc(fact[0]) +
          '</div>' +
          '<div style="font-size: 11px; color: #6b7280;">' +
          esc(fact[1]) +
          '</div></div>'
      )
      .join('');
  }

  /* The estimator is arithmetic on the car's own price — no stored numbers. */
  function renderCalculator(car) {
    const price = Number(car.price) || 0;
    const dp = $('cd-dp');
    const term = $('cd-term');
    const rate = $('cd-rate');
    if (!dp || !term || !rate) return;

    const fmt = (value) => '₱' + Math.round(value).toLocaleString('en-PH');

    function update() {
      const downPct = Number(dp.value);
      const months = Number(term.value);
      const annual = Number(rate.value);

      const principal = Math.round(price * (1 - downPct / 100));
      const monthlyRate = annual / 100 / 12;
      const monthly =
        monthlyRate === 0
          ? principal / months
          : (principal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));

      if ($('cd-dp-label'))
        $('cd-dp-label').textContent = fmt((price * downPct) / 100) + ' (' + downPct + '%)';
      if ($('cd-term-label')) $('cd-term-label').textContent = months + ' Months';
      if ($('cd-rate-label')) $('cd-rate-label').textContent = annual.toFixed(1) + '% per year';
      if ($('cd-principal')) $('cd-principal').textContent = fmt(principal);
      if ($('cd-monthly')) {
        $('cd-monthly').innerHTML =
          fmt(monthly) +
          ' <span style="font-size: 14px; font-weight: 400; color: #9ca3af;">/ month</span>';
      }

      document.querySelectorAll('a[href^="loan-calculator.html"]').forEach((link) => {
        link.href =
          'loan-calculator.html?carId=' +
          encodeURIComponent(car.id) +
          '&dp=' +
          encodeURIComponent(downPct) +
          '&term=' +
          encodeURIComponent(months) +
          '&rate=' +
          encodeURIComponent(annual);
      });
    }

    [dp, term, rate].forEach((input) => input.addEventListener('input', update));
    update();
  }

  function renderOverview(car) {
    const box = $('cd-description');
    if (!box) return;
    const lead =
      car.description ||
      [car.title, 'listed at', car.priceLabel, 'with', car.mileageLabel, 'on the clock.'].join(' ');
    box.innerHTML = '<p style="margin: 0 0 8px;">' + esc(lead) + '</p>';
  }

  function renderSpecs(car) {
    const grid = $('cd-specs');
    if (!grid) return;
    grid.innerHTML = [
      specRow('Model year', car.year),
      specRow('Mileage', car.mileageLabel),
      specRow('Gearbox', car.transmissionLabel),
      specRow('Fuel', car.fuelLabel),
      specRow('Body type', car.bodyLabel),
      specRow('Colour', car.color),
      specRow('Stock number', car.stockNo),
      specRow('Where to view', car.cityHub),
    ].join('');
  }

  function starIcons(rating) {
    const r = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
    let stars = '';
    for (let i = 1; i <= 5; i++) {
      stars +=
        '<i class="' +
        (i <= r ? 'ph-fill' : 'ph') +
        ' ph-star" style="font-size: 16px; color: ' +
        (i <= r ? '#f59e0b' : '#4b5563') +
        ';"></i>';
    }
    return stars;
  }

  function renderReviews(carId) {
    const list = $('cd-reviews-list');
    if (!list) return;

    window.KabuyoApi.cars
      .reviews(carId)
      .then((data) => {
        const items = (data && data.items) || [];
        if (!items.length) {
          list.innerHTML =
            '<div style="grid-column: 1 / -1; padding: 36px 24px; background: #111317; border-radius: 12px; border: 1px solid rgba(255,255,255,0.06); text-align: center;">' +
            '<i class="ph ph-chat-teardrop-text" style="font-size: 32px; color: #6b7280; margin-bottom: 8px; display: inline-block;"></i>' +
            '<div style="font-weight: 600; color: #fff; font-size: 14px; margin-bottom: 4px;">No community reviews yet</div>' +
            '<div style="font-size: 12px; color: #9ca3af; max-width: 400px; margin: 0 auto 16px;">Have you test driven or inspected this vehicle? Share your thoughts to help other buyers.</div>' +
            '</div>';
          return;
        }

        list.innerHTML = items
          .map((rev) => {
            const dateStr = rev.createdAt
              ? new Date(rev.createdAt).toLocaleDateString('en-PH', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : '';
            return (
              '<div class="detail-review-card">' +
              '<div class="detail-review-header">' +
              '<div>' +
              '<div class="detail-review-author">' +
              esc(rev.authorName || 'Verified Buyer') +
              '</div>' +
              '<div class="detail-review-date">' +
              esc(dateStr) +
              '</div>' +
              '</div>' +
              '<div class="detail-review-stars">' +
              starIcons(rev.rating) +
              '</div>' +
              '</div>' +
              '<div class="detail-review-badge">' +
              '<i class="ph ph-seal-check" style="font-size: 12px; vertical-align: -1px; margin-right: 4px;"></i>' +
              'Verified Inspector / Buyer' +
              '</div>' +
              '<p class="detail-review-body">' +
              esc(rev.body || 'Rated this vehicle without additional comments.') +
              '</p>' +
              '</div>'
            );
          })
          .join('');
      })
      .catch(() => {
        list.innerHTML =
          '<div style="grid-column: 1 / -1; color: #9ca3af; font-size: 12px; padding: 20px;">Could not load reviews at this time.</div>';
      });
  }

  function initReviewModal(carId) {
    const modal = $('review-modal-backdrop');
    const openBtn = $('btn-open-review-modal');
    const closeBtn = $('btn-close-review-modal');
    const cancelBtn = $('btn-cancel-review');
    const form = $('car-review-form');
    const feedback = $('review-feedback');
    const ratingInput = $('review-rating-val');
    const authorInput = $('review-author');
    const stars = document.querySelectorAll('.review-star');

    if (!modal || !form) return;

    function openModal() {
      modal.style.display = 'flex';
      if (feedback) feedback.style.display = 'none';
      window.KabuyoApi.auth
        .me()
        .then((res) => {
          if (res && res.user && res.user.fullName && authorInput && !authorInput.value) {
            authorInput.value = res.user.fullName;
          }
        })
        .catch(() => {});
    }

    function closeModal() {
      modal.style.display = 'none';
    }

    if (openBtn) openBtn.addEventListener('click', openModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    stars.forEach((star) => {
      star.addEventListener('click', () => {
        const val = Number(star.getAttribute('data-val')) || 5;
        if (ratingInput) ratingInput.value = val;
        stars.forEach((s) => {
          const sVal = Number(s.getAttribute('data-val')) || 0;
          s.style.color = sVal <= val ? '#f59e0b' : '#4b5563';
        });
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!feedback) return;
      feedback.style.display = 'none';
      const rating = Number(ratingInput ? ratingInput.value : 5) || 5;
      const authorName = authorInput ? authorInput.value.trim() : '';
      const body = ($('review-body') ? $('review-body').value : '').trim();

      if (!authorName) {
        feedback.textContent = 'Please enter your name.';
        feedback.style.background = 'rgba(239, 68, 68, 0.2)';
        feedback.style.color = '#fca5a5';
        feedback.style.display = 'block';
        return;
      }

      const submitBtn = $('btn-submit-review');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';
      }

      try {
        await window.KabuyoApi.request('/reviews', {
          method: 'POST',
          body: { carId: carId, rating: rating, authorName: authorName, body: body },
        });
        feedback.textContent =
          'Thank you! Your review has been submitted and queued for moderation.';
        feedback.style.background = 'rgba(16, 185, 129, 0.2)';
        feedback.style.color = '#6ee7b7';
        feedback.style.display = 'block';
        form.reset();
        setTimeout(closeModal, 2200);
      } catch (err) {
        feedback.textContent = (err && err.message) || 'Could not submit review. Please try again.';
        feedback.style.background = 'rgba(239, 68, 68, 0.2)';
        feedback.style.color = '#fca5a5';
        feedback.style.display = 'block';
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Submit Review';
        }
      }
    });
  }

  function renderSimilar(currentId) {
    const grid = $('cd-similar');
    if (!grid) return;

    window.KabuyoApi.cars
      .list({ limit: 4, sort: 'newest' })
      .then((data) => {
        const others = ((data && data.items) || [])
          .filter((car) => car.id !== currentId)
          .slice(0, 2);
        if (!others.length) {
          grid.innerHTML = '';
          return;
        }
        grid.innerHTML = others
          .map(
            (car) =>
              '<a class="detail-similar-card" href="car-details.html?carId=' +
              encodeURIComponent(car.id) +
              '"' +
              ' style="text-decoration: none; display: block;">' +
              '<div style="position: relative; height: 160px; border-radius: 12px; overflow: hidden; margin-bottom: 14px; background: radial-gradient(circle at 50% 60%, rgba(255,255,255,0.08), rgba(255,255,255,0.02));">' +
              '<img src="' +
              esc(toCutoutUrl(car.primaryImage || 'assets/cars/car-innova.png')) +
              '" alt="' +
              esc(car.title) +
              '"' +
              ' style="width: 100%; height: 100%; object-fit: contain; padding: 10px;">' +
              '<span style="position: absolute; bottom: 8px; right: 8px; background: rgba(0,0,0,0.6);' +
              ' padding: 2px 6px; border-radius: 4px; font-size: 9px; color: #fff;">' +
              esc(car.mileageLabel) +
              '</span>' +
              '</div>' +
              '<div style="font-family: var(--font-heading); font-size: 16px; font-weight: 600; color: #fff;' +
              ' margin-bottom: 4px;">' +
              esc(car.title) +
              '</div>' +
              '<div style="font-size: 11px; color: #6b7280; margin-bottom: 12px;">' +
              esc(
                [car.variant, car.transmissionLabel, car.fuelLabel, car.bodyLabel]
                  .filter(Boolean)
                  .join(' · ')
              ) +
              '</div>' +
              '<div style="font-family: var(--font-heading); font-size: 18px; font-weight: 600; color: #fff;">' +
              esc(car.priceLabel) +
              '</div></a>'
          )
          .join('');
      })
      .catch(() => {
        grid.innerHTML = '';
      });
  }

  function toCutoutUrl(url) {
    if (!url) return 'assets/cars/cutouts/car-innova.png?v=2';
    const base =
      url.startsWith('assets/cars/') && !url.includes('cutouts/')
        ? url.replace('assets/cars/', 'assets/cars/cutouts/')
        : url;
    return base + (base.includes('?') ? '&' : '?') + 'v=2';
  }

  function updateLoader(pct, status) {
    const bar = $('kb-loader-bar');
    const pctEl = $('kb-loader-pct');
    const statusEl = $('kb-loader-status');
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (bar) bar.style.width = clamped + '%';
    if (pctEl) pctEl.textContent = clamped + '%';
    if (statusEl && status) statusEl.textContent = status;
  }

  function finishLoader() {
    const loader = $('kb-loader');
    if (!loader || loader.classList.contains('is-done')) return;
    updateLoader(100, 'Details ready');
    window.setTimeout(() => loader.classList.add('is-done'), 180);
  }

  function render(car) {
    document.title = car.title + ' | KaBuyo';

    if ($('cd-title')) $('cd-title').textContent = car.title;
    if ($('cd-stage-brand')) $('cd-stage-brand').textContent = String(car.brand || '').toUpperCase();
    if ($('cd-stage-watermark')) {
      const modelWord =
        car.model ||
        String(car.title || '')
          .replace(new RegExp('^\\d{4}\\s+' + escapeRegExp(car.brand || '') + '\\s*', 'i'), '')
          .split(' ')[0] ||
        car.brand ||
        '';
      $('cd-stage-watermark').textContent = String(modelWord).toUpperCase();
    }
    if ($('cd-subtitle')) {
      const chips = [car.transmissionLabel, car.fuelLabel, car.bodyLabel]
        .filter(Boolean)
        .map((label) => '<span class="detail-meta-chip">' + esc(label) + '</span>');
      if (car.cityHub) {
        chips.push(
          '<span class="detail-meta-chip"><i class="ph ph-map-pin" aria-hidden="true"></i>' +
            esc(car.cityHub) +
            '</span>'
        );
      }
      $('cd-subtitle').innerHTML = chips.join('');
    }
    if ($('cd-price')) $('cd-price').textContent = car.priceLabel;
    if ($('cd-allin')) $('cd-allin').textContent = car.priceLabel;
    if ($('cd-note')) {
      $('cd-note').textContent = car.monthlyEstimate
        ? 'Est. ₱' + Number(car.monthlyEstimate).toLocaleString('en-PH') + '/mo'
        : car.assuranceLabel || '';
    }

    const rawHero = (car.images && car.images[0] && car.images[0].url) || car.primaryImage || 'assets/cars/car-innova.png';
    const cutoutHero = toCutoutUrl(rawHero);

    const heroEl = $('cd-hero');
    const heroReady = new Promise((resolve) => {
      if (!heroEl) return resolve();
      const finishDecode = () => {
        if (typeof heroEl.decode === 'function') {
          heroEl.decode().catch(() => {}).finally(resolve);
        } else {
          resolve();
        }
      };
      heroEl.onload = finishDecode;
      heroEl.onerror = () => {
        if (heroEl.src !== new URL(rawHero, window.location.href).href) {
          heroEl.src = rawHero;
        }
        resolve();
      };
      heroEl.src = cutoutHero;
      heroEl.alt = car.title;
      if (heroEl.complete && heroEl.naturalWidth > 0) {
        finishDecode();
      }
      window.setTimeout(resolve, 3000);
    });

    updateLoader(65, 'Loading studio cutout & inspection report...');
    renderSpecs(car);
    renderOverview(car);
    renderFacts(car);
    renderCalculator(car);
    renderSimilar(car.id);
    renderReviews(car.id);
    initReviewModal(car.id);
    initVehicleDossierTabs();

    // Every reserve link carries the car it belongs to.
    document.querySelectorAll('a[href^="reserve.html"]').forEach((link) => {
      link.href = 'reserve.html?carId=' + encodeURIComponent(car.id);
    });

    return heroReady;
  }

  /**
   * Accessible Unified Vehicle Dossier tablist and tabpanel controller.
   * Conforms to modern-web-guidance tabs pattern with selection-follows-focus,
   * roving tabindex, focusgroupstart syncing, and beforematch support for native Ctrl+F find-in-page.
   */
  function initVehicleDossierTabs() {
    const dossierSection = $('vehicle-dossier') || document.querySelector('.vehicle-dossier');
    const tablist = document.querySelector('.dossier-tabs, [focusgroup*="tablist"]');
    const tabs = Array.from(
      document.querySelectorAll(
        '.dossier-tab, #vehicle-dossier [role="tab"], .dossier-tabs [role="tab"]'
      )
    );
    const panels = Array.from(
      document.querySelectorAll(
        '#vehicle-dossier [role="tabpanel"], .vehicle-dossier [role="tabpanel"], .main-content-layout [role="tabpanel"]'
      )
    );

    if (!tabs.length || !panels.length) return;
    if (tablist && tablist.__dossierTabsInitialized) return;
    if (tablist) tablist.__dossierTabsInitialized = true;

    function getPanel(tab) {
      if (!tab) return null;
      const controls = tab.getAttribute('aria-controls');
      if (controls) {
        const p = $(controls);
        if (p) return p;
      }
      if (tab.id) {
        const candidateId = tab.id.startsWith('tab-')
          ? 'panel-' + tab.id.slice(4)
          : 'panel-' + tab.id;
        const p = $(candidateId);
        if (p) return p;
        const match = panels.find((pnl) => pnl.getAttribute('aria-labelledby') === tab.id);
        if (match) return match;
      }
      const idx = tabs.indexOf(tab);
      return idx >= 0 && idx < panels.length ? panels[idx] : null;
    }

    function getTab(panel) {
      if (!panel) return null;
      const labelledBy = panel.getAttribute('aria-labelledby');
      if (labelledBy) {
        const t = $(labelledBy);
        if (t) return t;
      }
      if (panel.id) {
        const candidateId = panel.id.startsWith('panel-')
          ? 'tab-' + panel.id.slice(6)
          : 'tab-' + panel.id;
        const t = $(candidateId);
        if (t) return t;
        const match = tabs.find((tb) => tb.getAttribute('aria-controls') === panel.id);
        if (match) return match;
      }
      const idx = panels.indexOf(panel);
      return idx >= 0 && idx < tabs.length ? tabs[idx] : null;
    }

    function selectTab(selectedTab, shouldFocus) {
      if (!selectedTab) return;

      tabs.forEach((tab) => {
        const isSelected = tab === selectedTab;
        tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        tab.classList.toggle('is-active', isSelected);
        tab.toggleAttribute('focusgroupstart', isSelected);
        tab.setAttribute('tabindex', isSelected ? '0' : '-1');

        const panel = getPanel(tab);
        if (panel) {
          panel.classList.toggle('is-active', isSelected);
          if (isSelected) {
            panel.removeAttribute('hidden');
            if (!panel.hasAttribute('tabindex')) {
              panel.setAttribute('tabindex', '0');
            }
          } else {
            // hidden="until-found" allows browser find-in-page to search and reveal hidden tabs
            try {
              panel.hidden = 'until-found';
            } catch (_) {
              panel.hidden = true;
            }
          }
        }
      });

      if (shouldFocus) {
        selectedTab.focus();
      }

      if (typeof selectedTab.scrollIntoView === 'function') {
        try {
          selectedTab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
        } catch (_) {
          selectedTab.scrollIntoView(false);
        }
      }
    }

    // Tab click
    tabs.forEach((tab) => {
      tab.addEventListener('click', (e) => {
        e.preventDefault();
        selectTab(tab, true);
      });
    });

    // Keyboard navigation (selection follows focus)
    const keyboardTarget = tablist || dossierSection || document;
    keyboardTarget.addEventListener('keydown', (e) => {
      const activeEl = document.activeElement;
      const currentIndex = tabs.indexOf(activeEl);
      if (currentIndex === -1) return;

      let nextIndex = null;
      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowDown':
          e.preventDefault();
          nextIndex = (currentIndex + 1) % tabs.length;
          break;
        case 'ArrowLeft':
        case 'ArrowUp':
          e.preventDefault();
          nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
          break;
        case 'Home':
          e.preventDefault();
          nextIndex = 0;
          break;
        case 'End':
          e.preventDefault();
          nextIndex = tabs.length - 1;
          break;
        case 'Enter':
        case ' ':
          e.preventDefault();
          selectTab(tabs[currentIndex], true);
          return;
      }

      if (nextIndex !== null) {
        selectTab(tabs[nextIndex], true);
      }
    });

    // In-page search (Ctrl+F) support via browser beforematch event
    document.addEventListener('beforematch', (e) => {
      const targetPanel =
        e.target && e.target.closest ? e.target.closest('[role="tabpanel"]') : null;
      if (targetPanel && panels.includes(targetPanel)) {
        const correspondingTab = getTab(targetPanel);
        if (correspondingTab) {
          selectTab(correspondingTab, false);
        }
      }
    });

    // Initial state: sync aria-selected and hidden="until-found"
    const initialSelected = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
    if (initialSelected) {
      selectTab(initialSelected, false);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initVehicleDossierTabs);
  } else {
    initVehicleDossierTabs();
  }

  function fail(message) {
    const title = $('cd-title');
    if (title) title.textContent = message;
  }

  function dismissLoaderInstant() {
    const loader = document.getElementById('kb-loader');
    if (!loader) return;
    loader.style.transition = 'none';
    loader.classList.add('is-done');
  }

  async function bootCarDetails() {
    try {
      let id = requested;
      if (!id) {
        updateLoader(20, 'Finding featured vehicle...');
        const data = await window.KabuyoApi.cars.list({ limit: 1, sort: 'newest' });
        const fallback = data && data.items && data.items[0];
        id = fallback && fallback.id;
      }
      if (!id) {
        fail('No cars are listed right now.');
        finishLoader();
        return;
      }

      const cache = window.KabuyoApi.cache;
      const cachedCar = cache && cache.get('cars:detail:' + id);
      if (cachedCar) {
        await render(cachedCar);
        dismissLoaderInstant();
        // Silently revalidate live status/price in background
        window.KabuyoApi.cars
          .get(id)
          .then((fresh) => {
            if (!fresh) return;
            cache.set('cars:detail:' + id, fresh);
            if (fresh.status !== cachedCar.status || fresh.price !== cachedCar.price) {
              render(fresh);
            }
            updateLiveStatus(fresh);
          })
          .catch(() => {});
        updateLiveStatus(cachedCar);
        subscribeLive(id);
        return;
      }

      updateLoader(25, 'Loading vehicle details...');
      const car = await window.KabuyoApi.cars.get(id);
      if (car && cache) {
        cache.set('cars:detail:' + id, car);
      }
      await render(car);
      updateLiveStatus(car);
      subscribeLive(id);
      finishLoader();
    } catch (error) {
      fail(
        error && error.status === 404 ? 'That car is no longer listed.' : 'Could not load this car.'
      );
      finishLoader();
    }
  }

  let liveCountdownTimer = null;

  function formatHoldRemaining(expiresAtIso) {
    if (!expiresAtIso) return '';
    const diffMs = new Date(expiresAtIso).getTime() - Date.now();
    if (diffMs <= 0) return 'Expiring...';
    const totalSec = Math.ceil(diffMs / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) return hrs + 'h ' + String(mins).padStart(2, '0') + 'm left';
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0') + ' left';
  }

  function updateLiveStatus(car, overridePayload) {
    if (!car) return;
    if (liveCountdownTimer) {
      window.clearInterval(liveCountdownTimer);
      liveCountdownTimer = null;
    }

    const status = (overridePayload && overridePayload.status) || car.status || 'available';
    const expiresAt =
      (overridePayload && overridePayload.expiresAt !== undefined
        ? overridePayload.expiresAt
        : car.hold && car.hold.expiresAt) || null;

    const tagSpan = document.querySelector('.detail-provenance-tag span');
    const reserveLinks = document.querySelectorAll('a[href^="reserve.html"]');

    const paint = () => {
      if (status === 'reserved') {
        const left = expiresAt ? formatHoldRemaining(expiresAt) : '48h hold';
        if (tagSpan) tagSpan.textContent = 'Reserved • ' + left;
        reserveLinks.forEach((link) => {
          link.setAttribute('aria-disabled', 'true');
          link.style.pointerEvents = 'none';
          link.style.opacity = '0.5';
          const label = link.querySelector('span');
          if (label) label.textContent = 'Currently Reserved';
        });
      } else if (status === 'sold') {
        if (tagSpan) tagSpan.textContent = 'Sold';
        reserveLinks.forEach((link) => {
          link.setAttribute('aria-disabled', 'true');
          link.style.pointerEvents = 'none';
          link.style.opacity = '0.5';
          const label = link.querySelector('span');
          if (label) label.textContent = 'Sold';
        });
      } else {
        if (tagSpan) tagSpan.textContent = 'Certified Pre-Owned • Available';
        reserveLinks.forEach((link) => {
          link.removeAttribute('aria-disabled');
          link.style.pointerEvents = '';
          link.style.opacity = '';
          const label = link.querySelector('span');
          if (label) label.textContent = 'Reserve This Car';
        });
      }
    };

    paint();
    if (status === 'reserved' && expiresAt) {
      liveCountdownTimer = window.setInterval(paint, 1000);
    }
  }

  function subscribeLive(carId) {
    if (!window.KabuyoApi || !window.KabuyoApi.live) return;
    window.KabuyoApi.live.subscribe((ev) => {
      if (!ev || Number(ev.carId) !== Number(carId)) return;
      window.KabuyoApi.cars
        .get(carId)
        .then((fresh) => {
          if (!fresh) return;
          if (window.KabuyoApi.cache) window.KabuyoApi.cache.set('cars:detail:' + carId, fresh);
          updateLiveStatus(fresh, ev);
        })
        .catch(() => {
          updateLiveStatus({ status: ev.status, hold: { expiresAt: ev.expiresAt } }, ev);
        });
    });
  }

  bootCarDetails();
})();
