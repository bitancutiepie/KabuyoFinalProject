document.addEventListener('DOMContentLoaded', () => {
  // Cars page: filter aside, active chips and compare drawer.

  const carGrid = document.getElementById('car-grid');
  const budgetRange = document.getElementById('budget-range');
  const budgetValue = document.getElementById('budget-value');
  const selectedBodyTypes = new Set();

  /* ── Card rendering ─────────────────────────────────────────────────────
     The grid used to be six hand-written cards. It is now built from
     GET /api/cars with the same data-* attributes the filters below read, so
     adding a car in the admin console shows up here with no code change. */

  const escapeHtml = KabuyoApi.escapeHtml;
  const escapeRegExp = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function cardMarkup(car) {
    // One status word on the image, tinted so the state reads at a glance.
    const status = car.status || 'available';
    const badgeWord =
      car.statusLabel ||
      (status === 'reserved' ? 'Reserved' : status === 'sold' ? 'Sold' : 'Available');
    const badge =
      '<span class="ph ph-check-circle" aria-hidden="true"></span>' + escapeHtml(badgeWord);

    const specs = [car.mileageLabel, car.transmissionLabel, car.fuelLabel]
      .filter(Boolean)
      .join(' • ');

    const rawImg = car.primaryImage || 'assets/cars/car-innova.png';
    const cutoutBase =
      car.transparentImage ||
      (rawImg.startsWith('assets/cars/') && !rawImg.includes('cutouts/')
        ? rawImg.replace('assets/cars/', 'assets/cars/cutouts/')
        : rawImg);
    const cutoutImg = cutoutBase + (cutoutBase.includes('?') ? '&' : '?') + 'v=2';

    return `
      <div class="inventory-card"
           data-body="${escapeHtml(car.bodyLabel)}"
           data-price="${Number(car.price)}"
           data-year="${Number(car.year)}"
           data-mileage="${Number(car.mileageKm) || 0}"
           data-trans="${escapeHtml(car.transmissionLabel)}"
           data-fuel="${escapeHtml(String(car.fuelLabel))}"
           data-mfr="${escapeHtml(car.brand)}"
           data-model="${escapeHtml(car.model || '')}"
           data-status="${escapeHtml(status)}"
           data-status-label="${escapeHtml(badgeWord)}"
           data-price-label="${escapeHtml(car.priceLabel)}"
           data-finance-label="₱${Number(car.monthlyEstimate || 0).toLocaleString('en-PH')}/mo"
           data-specs="${escapeHtml(specs)}"
           data-location="${escapeHtml(car.cityHub || car.bodyLabel)}"
           data-title="${escapeHtml(car.title)}"
           data-image="${escapeHtml(rawImg)}"
           data-transparent-image="${escapeHtml(cutoutImg)}"
           data-assurance="${escapeHtml(car.assuranceLabel)}"
           data-car-id="${Number(car.id)}">

        <div class="inv-media">
          <img src="${escapeHtml(cutoutImg)}" alt="${escapeHtml(car.title)}" loading="lazy" data-fallback="${escapeHtml(rawImg)}" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src=this.dataset.fallback;}">
          <span class="inv-badge is-${escapeHtml(status)}">${badge}</span>
        </div>

        <div class="inv-body">
          <div class="inv-details">
            <span class="inv-brand">${escapeHtml(String(car.brand))}</span>
            <h3 class="inv-title">${escapeHtml(car.title)}</h3>
            <p class="inv-meta">${specs}</p>
            <p class="inv-location"><i class="ph ph-map-pin" aria-hidden="true"></i>${escapeHtml(car.cityHub || car.bodyLabel)}</p>
          </div>

          <div class="inv-pricing">
            <div class="inv-divider"></div>
            <div class="inv-fin">
              <div class="inv-fin-left">
                <div class="inv-label">All-in price</div>
                <div class="inv-price">${escapeHtml(car.priceLabel)}</div>
              </div>
              <div class="inv-fin-right">
                <div class="inv-label">Financing</div>
                <div class="inv-finance">Est. &#8369;${Number(car.monthlyEstimate || 0).toLocaleString('en-PH')}/mo</div>
              </div>
            </div>

            <div class="inv-actions">
              <label class="inv-compare" title="Add to comparison">
                <input type="checkbox">
                <i class="ph ph-scales ph-light"></i>
                <span>Compare</span>
              </label>
              <a href="car-details.html?carId=${Number(car.id)}" class="btn-card-details" style="text-decoration: none;"><i class="ph ph-eye ph-light"></i><span>View Details</span></a>
            </div>
          </div>
        </div>
      </div>`;
  }

  /** Pre-selects the sidebar controls that index.html's search forwarded. */
  function applyUrlFilters() {
    const params = new URLSearchParams(window.location.search);
    const make = params.get('make');
    const body = params.get('bodyType');
    const budget = Number(params.get('budget'));

    if (make) {
      document.querySelectorAll('input[name="mfr"]').forEach((input) => {
        input.checked = input.value.toLowerCase() === make.toLowerCase();
      });
    }

    if (body) {
      const rawBody = body.trim().toLowerCase();
      const bodyAliases = {
        mpv: 'mpv / auv',
        van: 'mpv / auv',
      };
      const needle = bodyAliases[rawBody] || rawBody;
      document.querySelectorAll('.body-arch-pill').forEach((pill) => {
        if ((pill.dataset.body || '').toLowerCase() === needle) {
          pill.classList.add('selected');
          selectedBodyTypes.add(pill.dataset.body);
        }
      });
    }

    if (budget && budgetRange) {
      const max = Number(budgetRange.max);
      if (budget >= 2000000) {
        budgetRange.value = max;
        if (budgetValue) budgetValue.value = max;
      } else if (budget < max) {
        budgetRange.value = budget;
        if (budgetValue) budgetValue.value = budget;
      }
      const budgetMinEl = document.getElementById('budget-range-min');
      if (budgetMinEl) {
        syncBudget(budgetMinEl, budgetRange);
        paintBudgetValues(budgetMinEl, budgetRange);
      }
    }
  }

  function updateLoaderProgress(pct, label) {
    const bar = document.getElementById('kb-loader-bar');
    const pctEl = document.getElementById('kb-loader-pct');
    const statusEl = document.getElementById('kb-loader-status');
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (bar) bar.style.width = `${clamped}%`;
    if (pctEl) pctEl.textContent = `${clamped}%`;
    if (statusEl && label) statusEl.textContent = label;
  }

  function finishLoader(instant) {
    const loader = document.getElementById('kb-loader');
    if (!loader || loader.classList.contains('is-done')) return;
    updateLoaderProgress(100, 'Showroom ready');
    if (instant) {
      loader.style.transition = 'none';
      loader.classList.add('is-done');
      return;
    }
    window.setTimeout(() => loader.classList.add('is-done'), 140);
  }

  function decodeActiveStageImage() {
    const imgEl = document.getElementById('stage-car-img');
    if (!imgEl || !imgEl.src) return Promise.resolve();
    if (imgEl.complete && imgEl.naturalWidth > 0) {
      return typeof imgEl.decode === 'function' ? imgEl.decode().catch(() => {}) : Promise.resolve();
    }
    return new Promise((resolve) => {
      const done = () => {
        if (typeof imgEl.decode === 'function') {
          imgEl.decode().catch(() => {}).finally(resolve);
        } else {
          resolve();
        }
      };
      imgEl.addEventListener('load', done, { once: true });
      imgEl.addEventListener('error', resolve, { once: true });
      window.setTimeout(resolve, 2500);
    });
  }

  function preloadStageAssets(items) {
    const urls = (items || [])
      .map((car) => {
        const rawImg = car.primaryImage || 'assets/cars/car-innova.png';
        const base =
          car.transparentImage ||
          (rawImg.startsWith('assets/cars/') && !rawImg.includes('cutouts/')
            ? rawImg.replace('assets/cars/', 'assets/cars/cutouts/')
            : rawImg);
        return base + (base.includes('?') ? '&' : '?') + 'v=2';
      })
      .filter(Boolean);

    if (!urls.length) return Promise.resolve();

    let done = 0;
    const total = urls.length;
    const tasks = urls.map(
      (url) =>
        new Promise((resolve) => {
          const img = new Image();
          img.decoding = 'async';
          const onFinish = () => {
            done += 1;
            updateLoaderProgress(25 + (done / total) * 75);
            resolve();
          };
          img.onload = onFinish;
          img.onerror = onFinish;
          img.src = url;
        })
    );
    const timeout = new Promise((resolve) => window.setTimeout(resolve, 3500));
    return Promise.race([Promise.allSettled(tasks), timeout]);
  }

  async function loadCars() {
    if (!carGrid) {
      finishLoader(true);
      return;
    }

    if (!window.KabuyoApi) {
      carGrid.innerHTML =
        '<p style="color:#9ca3af;font-size:13px;">The inventory could not be reached. Refresh the page to try again.</p>';
      finishLoader();
      return;
    }

    const cached = window.KabuyoApi.cache && window.KabuyoApi.cache.get('cars:list:60');
    if (cached && Array.isArray(cached.items) && cached.items.length) {
      // Warm render: paint instantly from session cache & skip blocking loader
      carGrid.innerHTML = cached.items.map(cardMarkup).join('');
      bindCompareCards();
      applyFilters();
      await decodeActiveStageImage();
      finishLoader(true);
      // Warm any remaining cutouts and silently revalidate from DB in background
      preloadStageAssets(cached.items);
      window.KabuyoApi.cars
        .list({ limit: 60 })
        .then((fresh) => {
          if (!fresh || !Array.isArray(fresh.items)) return;
          window.KabuyoApi.cache.set('cars:list:60', fresh);
          const oldSig = JSON.stringify(cached.items.map((c) => [c.id, c.status, c.price]));
          const newSig = JSON.stringify(fresh.items.map((c) => [c.id, c.status, c.price]));
          if (oldSig !== newSig) {
            carGrid.innerHTML = fresh.items.map(cardMarkup).join('');
            bindCompareCards();
            applyFilters();
          }
        })
        .catch(() => {});
      return;
    }

    updateLoaderProgress(15, 'Loading certified inventory...');
    let items;
    try {
      const data = await window.KabuyoApi.cars.list({ limit: 60 });
      if (data && window.KabuyoApi.cache) {
        window.KabuyoApi.cache.set('cars:list:60', data);
      }
      items = (data && data.items) || [];
      carGrid.innerHTML = items.map(cardMarkup).join('');
    } catch (error) {
      carGrid.innerHTML =
        '<p style="color:#9ca3af;font-size:13px;">The inventory could not be loaded. Refresh the page to try again.</p>';
      finishLoader();
      return;
    }

    updateLoaderProgress(40, 'Preparing studio showroom...');
    bindCompareCards();
    applyFilters();
    // Wait for the visible active car image to decode first, then dismiss loader cleanly
    await decodeActiveStageImage();
    finishLoader();
    // Warm remaining cutouts quietly in background
    preloadStageAssets(items);
  }

  function animateFlyToDock(card) {
    if (!card) return;
    const media = card.querySelector('.inv-media');
    const img = card.querySelector('.inv-media img');
    const drawer = document.querySelector('.docked-compare-drawer');
    const chipsHost = document.getElementById('compare-drawer-chips');
    if (!media || !drawer) return;

    const startRect = media.getBoundingClientRect();
    const targetRect =
      chipsHost && chipsHost.children.length > 0
        ? chipsHost.getBoundingClientRect()
        : drawer.getBoundingClientRect();

    const ghost = document.createElement('div');
    ghost.className = 'fly-ghost';
    ghost.style.left = `${startRect.left}px`;
    ghost.style.top = `${startRect.top}px`;
    ghost.style.width = `${startRect.width}px`;
    ghost.style.height = `${startRect.height}px`;

    const cloneImg = document.createElement('img');
    cloneImg.src = img ? img.src : 'assets/cars/car-innova.png';
    cloneImg.alt = '';
    ghost.appendChild(cloneImg);
    document.body.appendChild(ghost);

    // Initial launch pose: lift forward toward viewer with dramatic 3D perspective
    const isLeftSide = startRect.left < window.innerWidth / 2;
    const tiltDeg = isLeftSide ? 6 : -6;
    ghost.style.transform = `scale(1.08) rotate(${tiltDeg}deg)`;
    ghost.style.filter = 'drop-shadow(0 0 25px rgba(255, 255, 255, 0.9))';

    // Force reflow to commit initial launch pose
    void ghost.offsetWidth;

    // Phase 2: Parabolic flight acceleration into the bottom docked bar
    const destX = targetRect.left + targetRect.width / 2 - (startRect.left + startRect.width / 2);
    const destY = targetRect.top + targetRect.height / 2 - (startRect.top + startRect.height / 2);

    window.requestAnimationFrame(() => {
      ghost.style.transform = `translate3d(${destX}px, ${destY}px, 0) scale(0.18) rotate(0deg)`;
      ghost.style.opacity = '0';
      ghost.style.filter = 'drop-shadow(0 0 45px #ffffff)';
    });

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      if (ghost.parentElement) {
        ghost.parentElement.removeChild(ghost);
      }
      // Trigger suction/impact wave on the drawer
      drawer.classList.remove('dock-impact');
      void drawer.offsetWidth;
      drawer.classList.add('dock-impact');
      window.setTimeout(() => drawer.classList.remove('dock-impact'), 500);

      // Pop the dock count badge upon arrival
      const slotCount = document.getElementById('compare-slot-count');
      if (slotCount) {
        slotCount.classList.remove('dock-slot-pop');
        void slotCount.offsetWidth;
        slotCount.classList.add('dock-slot-pop');
        window.setTimeout(() => slotCount.classList.remove('dock-slot-pop'), 500);
      }
    };

    ghost.addEventListener('transitionend', cleanup);
    window.setTimeout(cleanup, 700);
  }

  function bindCompareCards() {
    if (!carGrid) return;
    carGrid.querySelectorAll('[data-body]').forEach((card) => {
      const box = card.querySelector('input[type="checkbox"]');
      const label = card.querySelector('.inv-compare');
      if (box) {
        box.addEventListener('change', (e) => {
          if (box.checked) {
            // Count currently checked vehicles
            const checkedBoxes = carGrid.querySelectorAll('input[type="checkbox"]:checked');
            if (checkedBoxes.length > 2) {
              e.preventDefault();
              box.checked = false;
              if (label) label.classList.remove('is-selected');

              // Visual feedback: shake the docked drawer to signify capacity reached
              const drawer = document.querySelector('.docked-compare-drawer');
              if (drawer) {
                drawer.classList.remove('dock-limit-shake');
                void drawer.offsetWidth;
                drawer.classList.add('dock-limit-shake');
                window.setTimeout(() => drawer.classList.remove('dock-limit-shake'), 450);
              }
              const slotText = document.getElementById('compare-slot-text');
              if (slotText) {
                const orig = slotText.textContent;
                slotText.textContent = 'Maximum 2 Vehicles Allowed for Comparison';
                slotText.style.color = '#ffffff';
                window.setTimeout(() => {
                  slotText.textContent = orig;
                  slotText.style.color = '';
                }, 2000);
              }
              return;
            }
            if (label) label.classList.add('is-selected');
            animateFlyToDock(card);
          } else {
            if (label) label.classList.remove('is-selected');
          }
          updateCompareDrawer();
        });
      }
    });
    updateCompareDrawer();
  }

  // Budget range: the slider is the only control now that the frame shows two
  // figures instead of a typed amount.
  const budgetMinInput = document.getElementById('budget-range-min');
  if (budgetRange && budgetMinInput) {
    let budgetRaf = 0;
    const onBudget = (event) => {
      const input = event && event.currentTarget;
      const track = input && input.parentElement;
      if (track) {
        const car = track.querySelector(
          input.id === 'budget-range-min' ? '.budget-car--min' : '.budget-car--max'
        );
        if (car) {
          car.classList.add('is-moving');
          window.clearTimeout(car._bobTimer);
          car._bobTimer = window.setTimeout(() => car.classList.remove('is-moving'), 400);
        }
      }
      syncBudget(budgetMinInput, budgetRange);
      if (!budgetRaf) {
        budgetRaf = window.requestAnimationFrame(() => {
          budgetRaf = 0;
          applyFilters();
        });
      }
    };
    budgetRange.addEventListener('input', onBudget);
    budgetMinInput.addEventListener('input', onBudget);
    syncBudget(budgetMinInput, budgetRange);

    // Typing an amount: clamp into range, push it into the slider, then filter.
    const minValue = document.getElementById('budget-min-value');
    const maxValue = document.getElementById('budget-max-value');

    const commitTyped = (field, input, fallback) => {
      const value = readTypedBudget(field, fallback);
      const floor = Number(input.min);
      const ceiling = Number(input.max);
      const clamped = Math.max(floor, Math.min(ceiling, value));
      field.classList.toggle('has-error', clamped !== value);
      input.value = String(clamped);
      syncBudget(budgetMinInput, budgetRange);
      applyFilters();
      window.setTimeout(() => field.classList.remove('has-error'), 1200);
    };

    if (minValue) {
      minValue.addEventListener('focus', () => minValue.select());
      minValue.addEventListener('change', () =>
        commitTyped(minValue, budgetMinInput, Number(budgetMinInput.value))
      );
      minValue.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          minValue.blur();
        }
      });
    }

    if (maxValue) {
      maxValue.addEventListener('focus', () => maxValue.select());
      maxValue.addEventListener('change', () =>
        commitTyped(maxValue, budgetRange, Number(budgetRange.value))
      );
      maxValue.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          maxValue.blur();
        }
      });
    }
  }

  // A filter only applies when something is selected.
  // Nothing selected means "no filter", never "match nothing".
  const PAGE_SIZE = 6;
  let currentPage = 1;
  let stageIndex = 0;
  let stageOrdered = [];
  let lastSig = '';
  let lastFilmstripSig = '';

  function sortCards(cards, mode) {
    const key = {
      newest: (c) => -Number(c.dataset.carId),
      'price-asc': (c) => Number(c.dataset.price),
      'price-desc': (c) => -Number(c.dataset.price),
      'year-desc': (c) => -Number(c.dataset.year),
      'mileage-asc': (c) => Number(c.dataset.mileage || 0),
    }[mode];
    if (!key) return cards;
    return [...cards].sort((a, b) => key(a) - key(b));
  }

  function formatPeso(amount) {
    return '₱' + Math.round(Number(amount) || 0).toLocaleString('en-PH');
  }

  function getBusinessMetrics() {
    const rawRate = Number(window.KabuyoApi?.business?.depositRate);
    const depositPct = Number.isFinite(rawRate) ? Number((rawRate * 100).toFixed(2)) : 2;
    const holdHours = Number(window.KabuyoApi?.business?.reservationHours) || 48;
    return { depositPct, holdHours };
  }

  let activeStagePrice = 0;
  let activeStageCarId = 0;
  let finDpPct = 20;
  let finTermMonths = 60;
  const FIN_ADDON_RATE_PCT = 8.5;

  function updateFinancingPopover() {
    const price = activeStagePrice;
    const dpAmount = Math.round(price * (finDpPct / 100));
    const principal = Math.max(0, price - dpAmount);
    const totalInterest = Math.round(principal * (FIN_ADDON_RATE_PCT / 100) * (finTermMonths / 12));
    const monthly = finTermMonths > 0 ? Math.round((principal + totalInterest) / finTermMonths) : 0;
    const { depositPct } = getBusinessMetrics();
    const holdDeposit = price * (depositPct / 100);

    const monthlyEl = document.getElementById('fin-calc-monthly');
    const dpDisplay = document.getElementById('fin-dp-display');
    const termDisplay = document.getElementById('fin-term-display');
    const principalEl = document.getElementById('fin-calc-principal');
    const holdLabel = document.getElementById('fin-hold-label');
    const holdEl = document.getElementById('fin-calc-hold');
    const fullCalcLink = document.getElementById('fin-calc-full-link');

    if (monthlyEl) monthlyEl.textContent = `${formatPeso(monthly)}/mo`;
    if (dpDisplay) dpDisplay.textContent = `${finDpPct}% (${formatPeso(dpAmount)})`;
    if (termDisplay) termDisplay.textContent = `${finTermMonths} months`;
    if (principalEl) principalEl.textContent = formatPeso(principal);
    if (holdLabel) holdLabel.textContent = `${depositPct}% Refundable Hold`;
    if (holdEl) holdEl.textContent = formatPeso(holdDeposit);
    if (fullCalcLink) {
      const qs = new URLSearchParams();
      if (activeStageCarId) qs.set('carId', String(activeStageCarId));
      qs.set('dp', String(finDpPct));
      qs.set('term', String(finTermMonths));
      qs.set('rate', String(FIN_ADDON_RATE_PCT));
      fullCalcLink.href = `loan-calculator.html?${qs.toString()}`;
    }
  }

  function updateStageHotspots(d) {
    const transFull = d.trans === 'AT' ? 'Automatic' : d.trans === 'MT' ? 'Manual' : d.trans || 'Transmission';
    const fuelText = d.fuel ? d.fuel.charAt(0) + d.fuel.slice(1).toLowerCase() : 'Fuel';
    const mileageNum = Number(d.mileage || 0);
    const mileageText = mileageNum > 0 ? `${mileageNum.toLocaleString('en-PH')} km odometer` : 'Verified odometer';
    const { depositPct, holdHours } = getBusinessMetrics();
    const holdAmt = formatPeso(Number(d.price || 0) * (depositPct / 100));

    const ptTitle = document.getElementById('hs-powertrain-title');
    const ptSub = document.getElementById('hs-powertrain-sub');
    const cbTitle = document.getElementById('hs-cabin-title');
    const cbSub = document.getElementById('hs-cabin-sub');
    const inTitle = document.getElementById('hs-inspection-title');
    const inSub = document.getElementById('hs-inspection-sub');

    if (ptTitle) ptTitle.textContent = `${transFull} • ${fuelText}`;
    if (ptSub) ptSub.textContent = `${d.body || 'Certified'} architecture`;
    if (cbTitle) cbTitle.textContent = mileageText;
    if (cbSub) cbSub.textContent = `${d.year || ''} Model • ${d.location || 'Showroom'}`;
    if (inTitle) inTitle.textContent = d.assurance || 'KaBuyo Certified';
    if (inSub) inSub.textContent = `${holdHours}h Hold • ${holdAmt} (${depositPct}% refundable)`;
  }

  function renderShowroomStage(ordered) {
    stageOrdered = ordered || [];
    if (!stageOrdered.length) return;
    if (stageIndex >= stageOrdered.length) stageIndex = 0;
    if (stageIndex < 0) stageIndex = stageOrdered.length - 1;

    const card = stageOrdered[stageIndex];
    const d = card.dataset;
    activeStagePrice = Number(d.price || 0);
    activeStageCarId = Number(d.carId || 0);

    const brandEl = document.getElementById('stage-brand');
    const watermarkEl = document.getElementById('stage-watermark');
    const imgEl = document.getElementById('stage-car-img');
    const reflectionEl = document.getElementById('stage-car-reflection');
    const titleEl = document.getElementById('stage-title');
    const statusEl = document.getElementById('stage-status');
    const specsEl = document.getElementById('stage-specs');
    const locationEl = document.getElementById('stage-location');
    const priceEl = document.getElementById('stage-price');
    const financeEl = document.getElementById('stage-finance');
    const viewBtn = document.getElementById('stage-view-details');
    const compareBtn = document.getElementById('stage-compare-btn');

    if (brandEl) brandEl.textContent = (d.mfr || '').toUpperCase();
    if (watermarkEl) {
      const modelWord =
        d.model ||
        (d.title || '')
          .replace(new RegExp(`^\\d{4}\\s+${escapeRegExp(d.mfr || '')}\\s*`, 'i'), '')
          .split(' ')[0] ||
        d.mfr ||
        '';
      watermarkEl.textContent = modelWord.toUpperCase();
    }
    const stageSrc = d.transparentImage || d.image || 'assets/cars/car-innova.png';
    if (imgEl) {
      imgEl.onerror = () => {
        if (d.image && imgEl.src !== new URL(d.image, window.location.href).href) {
          imgEl.src = d.image;
          if (reflectionEl) reflectionEl.src = d.image;
        }
      };
      imgEl.src = stageSrc;
      imgEl.alt = d.title || 'Vehicle';
    }
    if (reflectionEl) {
      reflectionEl.src = stageSrc;
    }
    if (titleEl) titleEl.textContent = d.title || 'Vehicle';
    if (statusEl) {
      statusEl.className = `inv-badge stage-status is-${d.status || 'available'}`;
      statusEl.innerHTML = `<span class="ph ph-check-circle" aria-hidden="true"></span>${escapeHtml(d.statusLabel || 'Available')}`;
    }
    if (specsEl) specsEl.textContent = d.specs || '—';
    if (locationEl) {
      locationEl.innerHTML = `<i class="ph ph-map-pin" aria-hidden="true"></i>${escapeHtml(d.location || 'Showroom')}`;
    }
    if (priceEl) priceEl.textContent = d.priceLabel || '₱0';
    if (financeEl) financeEl.textContent = d.financeLabel || '₱0/mo';
    if (viewBtn) viewBtn.href = `car-details.html?carId=${encodeURIComponent(d.carId)}`;
    if (d.carId && window.KabuyoApi && window.KabuyoApi.cache) {
      window.KabuyoApi.cache.prefetchCar(d.carId);
    }

    updateStageHotspots(d);
    updateFinancingPopover();

    if (compareBtn) {
      const cb = card.querySelector('input[type="checkbox"]');
      const isChecked = Boolean(cb && cb.checked);
      compareBtn.classList.toggle('is-selected', isChecked);
      compareBtn.innerHTML = isChecked
        ? '<i class="ph ph-check" aria-hidden="true"></i><span>In Compare</span>'
        : '<i class="ph ph-plus" aria-hidden="true"></i><span>Compare</span>';
    }

    const prevBtn = document.getElementById('stage-prev');
    const nextBtn = document.getElementById('stage-next');
    const single = stageOrdered.length <= 1;
    if (prevBtn) prevBtn.disabled = single;
    if (nextBtn) nextBtn.disabled = single;

    const filmstripEl = document.getElementById('stage-filmstrip');
    if (filmstripEl) {
      const filmstripSig = stageOrdered.map((c) => c.dataset.carId).join(',');
      if (filmstripSig !== lastFilmstripSig) {
        lastFilmstripSig = filmstripSig;
        filmstripEl.innerHTML = stageOrdered
          .map((c, idx) => {
            const cd = c.dataset;
            const shortName =
              cd.model ||
              (cd.title || '')
                .replace(new RegExp(`^\\d{4}\\s+${escapeRegExp(cd.mfr || '')}\\s*`, 'i'), '')
                .trim() ||
              cd.title ||
              'Vehicle';
            const thumb = cd.transparentImage || cd.image || 'assets/cars/car-innova.png';
            return `
            <button
              type="button"
              class="filmstrip-item${idx === stageIndex ? ' is-active' : ''}"
              data-slide="${idx}"
              role="tab"
              aria-selected="${idx === stageIndex}"
              aria-label="Show ${escapeHtml(cd.title || shortName)}"
            >
              <img src="${escapeHtml(thumb)}" alt="" loading="lazy" />
              <span class="filmstrip-name">${escapeHtml(shortName)}</span>
              <span class="filmstrip-price">${escapeHtml(cd.priceLabel || '')}</span>
            </button>
          `;
          })
          .join('');

        filmstripEl.querySelectorAll('.filmstrip-item').forEach((item) => {
          item.addEventListener('click', () => {
            const nextIdx = Number(item.dataset.slide);
            if (nextIdx === stageIndex) return;
            goToStage(nextIdx, nextIdx > stageIndex ? 'left' : 'right');
          });
        });
      } else {
        filmstripEl.querySelectorAll('.filmstrip-item').forEach((item, idx) => {
          const isAct = idx === stageIndex;
          item.classList.toggle('is-active', isAct);
          item.setAttribute('aria-selected', String(isAct));
        });
      }

      const activeItem = filmstripEl.querySelector('.filmstrip-item.is-active');
      if (activeItem) {
        const targetScroll =
          activeItem.offsetLeft - filmstripEl.clientWidth / 2 + activeItem.clientWidth / 2;
        filmstripEl.scrollLeft = Math.max(0, targetScroll);
      }
    }
  }

  function goToStage(nextIdx, direction) {
    if (!stageOrdered.length) return;
    const viewport = document.getElementById('stage-viewport');
    const target = ((nextIdx % stageOrdered.length) + stageOrdered.length) % stageOrdered.length;
    if (!viewport) {
      stageIndex = target;
      renderShowroomStage(stageOrdered);
      return;
    }
    const cls = direction === 'right' ? 'is-leaving-right' : 'is-leaving-left';
    const enterCls = direction === 'right' ? 'is-entering-left' : 'is-entering-right';
    viewport.classList.add(cls);
    window.setTimeout(() => {
      stageIndex = target;
      renderShowroomStage(stageOrdered);
      viewport.classList.remove(cls);
      viewport.classList.add(enterCls);
      void viewport.offsetWidth;
      viewport.classList.remove(enterCls);
    }, 220);
  }

  document.getElementById('stage-prev')?.addEventListener('click', () => {
    goToStage(stageIndex - 1, 'right');
  });
  document.getElementById('stage-next')?.addEventListener('click', () => {
    goToStage(stageIndex + 1, 'left');
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, select, textarea')) return;
    if (e.key === 'ArrowLeft') goToStage(stageIndex - 1, 'right');
    else if (e.key === 'ArrowRight') goToStage(stageIndex + 1, 'left');
  });

  // Touch swipe support on stage
  let touchStartX = 0;
  const stageElForSwipe = document.getElementById('showroom-stage');
  stageElForSwipe?.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0]?.clientX || 0;
  }, { passive: true });
  stageElForSwipe?.addEventListener('touchend', (e) => {
    const dx = (e.changedTouches[0]?.clientX || 0) - touchStartX;
    if (Math.abs(dx) > 48) {
      goToStage(dx < 0 ? stageIndex + 1 : stageIndex - 1, dx < 0 ? 'left' : 'right');
    }
  }, { passive: true });

  document.getElementById('stage-compare-btn')?.addEventListener('click', () => {
    const card = stageOrdered[stageIndex];
    if (!card) return;
    const cb = card.querySelector('input[type="checkbox"]');
    if (!cb) return;
    cb.checked = !cb.checked;
    cb.dispatchEvent(new Event('change', { bubbles: true }));
    renderShowroomStage(stageOrdered);
  });

  const stageFiltersToggle = document.getElementById('stage-filters-toggle');
  const filtersSidebarEl = document.getElementById('filters-sidebar');
  const filtersBackdropEl = document.getElementById('filters-backdrop');
  const filtersCloseBtn = document.getElementById('filters-close-btn');
  function setFiltersDrawerOpen(open) {
    if (!filtersSidebarEl || !stageFiltersToggle) return;
    filtersSidebarEl.classList.toggle('is-collapsed', !open);
    stageFiltersToggle.setAttribute('aria-expanded', String(open));
    if (filtersBackdropEl) filtersBackdropEl.hidden = !open;
  }
  if (stageFiltersToggle && filtersSidebarEl) {
    stageFiltersToggle.addEventListener('click', () => {
      setFiltersDrawerOpen(filtersSidebarEl.classList.contains('is-collapsed'));
    });
    filtersBackdropEl?.addEventListener('click', () => setFiltersDrawerOpen(false));
    filtersCloseBtn?.addEventListener('click', () => setFiltersDrawerOpen(false));
  }

  function renderVaultCabinet(ordered) {
    const label = document.getElementById('vault-cabinet-trigger-label');
    if (label) label.textContent = `View All Cars (${ordered.length})`;

    const grid = document.getElementById('vault-cabinet-grid');
    const sub = document.getElementById('vault-cabinet-sub');
    if (sub) sub.textContent = `${ordered.length} certified vehicle${ordered.length === 1 ? '' : 's'} matching your filters`;
    if (!grid) return;

    if (!ordered.length) {
      grid.innerHTML = '<p style="grid-column: 1 / -1; text-align: center; color: #8e9299; padding: 32px 0;">No vehicles match your current filters.</p>';
      return;
    }

    grid.innerHTML = ordered
      .map((card, idx) => {
        const d = card.dataset;
        const cb = card.querySelector('input[type="checkbox"]');
        const isChecked = Boolean(cb && cb.checked);
        const modelWord = (
          d.model ||
          (d.title || '')
            .replace(new RegExp(`^\\d{4}\\s+${escapeRegExp(d.mfr || '')}\\s*`, 'i'), '')
            .split(' ')[0] ||
          d.mfr ||
          ''
        ).toUpperCase();
        return `
          <article class="vault-card" data-cabinet-idx="${idx}">
            <div class="vault-card-media">
              <span class="vault-card-watermark" aria-hidden="true">${escapeHtml(modelWord)}</span>
              <img src="${escapeHtml(d.transparentImage || d.image)}" alt="${escapeHtml(d.title)}" loading="lazy" />
              <span class="inv-badge is-${escapeHtml(d.status || 'available')}">${escapeHtml(d.statusLabel || 'Available')}</span>
              <span class="vault-card-assurance">${escapeHtml(d.assurance || 'Certified')}</span>
            </div>
            <div class="vault-card-body">
              <h3 class="vault-card-title">${escapeHtml(d.title)}</h3>
              <p class="vault-card-meta">${escapeHtml(d.specs)}</p>
              <p class="vault-card-meta"><i class="ph ph-map-pin" aria-hidden="true"></i> ${escapeHtml(d.location)}</p>
              <div class="vault-card-pricing">
                <span class="vault-card-price">${escapeHtml(d.priceLabel)}</span>
                <span class="vault-card-finance">Est. ${escapeHtml(d.financeLabel)}</span>
              </div>
              <div class="vault-card-actions">
                <a href="car-details.html?carId=${encodeURIComponent(d.carId)}" class="vault-btn-details">View Details</a>
                <button type="button" class="vault-btn-compare${isChecked ? ' is-selected' : ''}" data-cabinet-compare="${idx}">
                  <i class="ph ${isChecked ? 'ph-check' : 'ph-plus'}" aria-hidden="true"></i>
                  <span>${isChecked ? 'In Compare' : 'Compare'}</span>
                </button>
                <button type="button" class="vault-btn-spotlight" data-cabinet-spotlight="${idx}">
                  <i class="ph ph-sparkle" aria-hidden="true"></i>
                  <span>Spotlight</span>
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-cabinet-compare]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.cabinetCompare);
        const card = ordered[idx];
        const cb = card?.querySelector('input[type="checkbox"]');
        if (!cb) return;
        cb.checked = !cb.checked;
        cb.dispatchEvent(new Event('change', { bubbles: true }));
        renderVaultCabinet(ordered);
      });
    });

    grid.querySelectorAll('[data-cabinet-spotlight]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.cabinetSpotlight);
        setVaultCabinetOpen(false);
        stageIndex = idx;
        renderShowroomStage(ordered);
        document.getElementById('showroom-stage')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  }

  const vaultToggle = document.getElementById('vault-cabinet-toggle');
  const vaultCabinet = document.getElementById('vault-cabinet');
  const vaultBackdrop = document.getElementById('vault-cabinet-backdrop');
  const vaultClose = document.getElementById('vault-cabinet-close');

  function setVaultCabinetOpen(open) {
    if (!vaultCabinet) return;
    if (open) {
      vaultCabinet.hidden = false;
      if (vaultBackdrop) vaultBackdrop.hidden = false;
      document.body.style.overflow = 'hidden';
      window.requestAnimationFrame(() => vaultCabinet.classList.add('is-open'));
    } else {
      vaultCabinet.classList.remove('is-open');
      document.body.style.overflow = '';
      window.setTimeout(() => {
        if (!vaultCabinet.classList.contains('is-open')) {
          vaultCabinet.hidden = true;
          if (vaultBackdrop) vaultBackdrop.hidden = true;
        }
      }, 320);
    }
    vaultToggle?.setAttribute('aria-expanded', String(open));
  }

  vaultToggle?.addEventListener('click', () => setVaultCabinetOpen(vaultCabinet?.hidden !== false));
  vaultClose?.addEventListener('click', () => setVaultCabinetOpen(false));
  vaultBackdrop?.addEventListener('click', () => setVaultCabinetOpen(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && vaultCabinet && !vaultCabinet.hidden) {
      setVaultCabinetOpen(false);
    }
  });

  function initStageParallax() {
    const stage = document.getElementById('showroom-stage');
    if (!stage) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = 0;

    function tick() {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      stage.style.setProperty('--px', currentX.toFixed(4));
      stage.style.setProperty('--py', currentY.toFixed(4));

      if (Math.abs(targetX - currentX) > 0.001 || Math.abs(targetY - currentY) > 0.001) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    }

    function schedule() {
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    }

    stage.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetX = Math.max(-1, Math.min(1, nx));
      targetY = Math.max(-1, Math.min(1, ny));
      stage.style.setProperty('--spot-x', `${(e.clientX - rect.left).toFixed(1)}px`);
      stage.style.setProperty('--spot-y', `${(e.clientY - rect.top).toFixed(1)}px`);
      stage.classList.add('is-pointer-active');
      schedule();
    });

    stage.addEventListener('pointerleave', () => {
      targetX = 0;
      targetY = 0;
      stage.classList.remove('is-pointer-active');
      schedule();
    });
  }

  initStageParallax();

  // Studio Mood Switcher (Showroom / Dark Studio / Blueprint)
  const showroomStageEl = document.getElementById('showroom-stage');
  document.querySelectorAll('[data-stage-mood]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mood = btn.dataset.stageMood || 'showroom';
      if (showroomStageEl) showroomStageEl.dataset.mood = mood;
      document.querySelectorAll('[data-stage-mood]').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    });
  });

  // Toggleable Spec Hotspots
  const hotspotsWrap = document.getElementById('stage-hotspots');
  const hotspotsToggle = document.getElementById('stage-hotspots-toggle');
  if (hotspotsToggle && hotspotsWrap) {
    hotspotsToggle.addEventListener('click', () => {
      const willHide = !hotspotsWrap.classList.contains('is-hidden');
      hotspotsWrap.classList.toggle('is-hidden', willHide);
      hotspotsToggle.classList.toggle('is-active', !willHide);
      hotspotsToggle.setAttribute('aria-pressed', String(!willHide));
      if (willHide) {
        hotspotsWrap.querySelectorAll('.stage-hotspot.is-open').forEach((h) => {
          h.classList.remove('is-open');
          h.querySelector('.stage-hotspot-pin')?.setAttribute('aria-expanded', 'false');
        });
      }
    });
  }

  hotspotsWrap?.querySelectorAll('.stage-hotspot-pin').forEach((pin) => {
    pin.addEventListener('click', (e) => {
      e.stopPropagation();
      const parent = pin.closest('.stage-hotspot');
      if (!parent) return;
      const isOpen = parent.classList.contains('is-open');
      hotspotsWrap.querySelectorAll('.stage-hotspot.is-open').forEach((h) => {
        h.classList.remove('is-open');
        h.querySelector('.stage-hotspot-pin')?.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        if (financePopover && !financePopover.hidden) {
          setFinancePopoverOpen(false);
        }
        parent.classList.add('is-open');
        pin.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // Live Financing Calculator Popover
  const financeTrigger = document.getElementById('stage-finance-trigger');
  const financePopover = document.getElementById('stage-finance-popover');
  const financeClose = document.getElementById('fin-pop-close');
  const finDpSlider = document.getElementById('fin-dp-slider');

  function setFinancePopoverOpen(open) {
    if (!financePopover || !financeTrigger) return;
    if (open) {
      hotspotsWrap?.querySelectorAll('.stage-hotspot.is-open').forEach((h) => {
        h.classList.remove('is-open');
        h.querySelector('.stage-hotspot-pin')?.setAttribute('aria-expanded', 'false');
      });
    }
    financePopover.hidden = !open;
    financeTrigger.setAttribute('aria-expanded', String(open));
    if (open) updateFinancingPopover();
  }

  financeTrigger?.addEventListener('click', (e) => {
    e.stopPropagation();
    setFinancePopoverOpen(financePopover?.hidden !== false);
  });
  financeClose?.addEventListener('click', () => setFinancePopoverOpen(false));
  financePopover?.addEventListener('click', (e) => e.stopPropagation());

  finDpSlider?.addEventListener('input', () => {
    finDpPct = Number(finDpSlider.value) || 20;
    updateFinancingPopover();
  });

  document.querySelectorAll('.fin-term-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      finTermMonths = Number(pill.dataset.term) || 60;
      document.querySelectorAll('.fin-term-pill').forEach((p) => {
        p.classList.toggle('is-active', p === pill);
      });
      updateFinancingPopover();
    });
  });

  document.addEventListener('click', () => {
    hotspotsWrap?.querySelectorAll('.stage-hotspot.is-open').forEach((h) => {
      h.classList.remove('is-open');
      h.querySelector('.stage-hotspot-pin')?.setAttribute('aria-expanded', 'false');
    });
    if (financePopover && !financePopover.hidden) {
      setFinancePopoverOpen(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    hotspotsWrap?.querySelectorAll('.stage-hotspot.is-open').forEach((h) => {
      h.classList.remove('is-open');
      h.querySelector('.stage-hotspot-pin')?.setAttribute('aria-expanded', 'false');
    });
    if (financePopover && !financePopover.hidden) {
      setFinancePopoverOpen(false);
    }
  });

  function renderPagination(totalPages) {
    const host = document.getElementById('pagination-pages');
    if (!host) return;

    if (totalPages <= 1) {
      host.innerHTML = '';
      return;
    }

    const arrow = (label, page, disabled, chipClass) =>
      `<button type="button" class="page-arrow${chipClass ? ' is-chip' : ''}" data-page="${page}" ${disabled ? 'disabled' : ''}>${label}</button>`;

    const numbers = [];
    for (let p = 1; p <= totalPages; p += 1) {
      numbers.push(
        `<button type="button" class="page-num${p === currentPage ? ' is-active' : ''}" data-page="${p}">${p}</button>`
      );
    }

    host.innerHTML =
      arrow('&lt; PREVIOUS', currentPage - 1, currentPage === 1, true) +
      numbers.join('') +
      arrow('NEXT &gt;', currentPage + 1, currentPage === totalPages, false);

    host.querySelectorAll('button[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const page = Number(btn.dataset.page);
        if (!page) return;
        currentPage = page;
        applyFilters();
        document.getElementById('car-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  /** Repaints the road fill and the live hints; also keeps min below max. */
  function syncBudget(minInput, maxInput) {
    if (!minInput || !maxInput) return;

    const floor = Number(minInput.min);
    const ceiling = Number(maxInput.max);
    const step = Number(minInput.step) || 1;
    let lo = Number(minInput.value);
    let hi = Number(maxInput.value);

    // Thumbs cannot cross: whichever one the reader is dragging wins.
    if (lo > hi - step) {
      if (document.activeElement === minInput) lo = hi - step;
      else hi = lo + step;
    }
    minInput.value = String(Math.max(floor, Math.min(lo, ceiling)));
    maxInput.value = String(Math.max(floor, Math.min(hi, ceiling)));

    lo = Number(minInput.value);
    hi = Number(maxInput.value);

    const fill = document.getElementById('budget-fill');
    if (fill) {
      const span = ceiling - floor || 1;
      fill.style.left = ((lo - floor) / span) * 100 + '%';
      fill.style.width = ((hi - lo) / span) * 100 + '%';
    }

    // Car markers follow their thumbs.
    const track = fill ? fill.parentElement : null;
    if (track) {
      const span = ceiling - floor || 1;
      track.style.setProperty('--min-p', String((lo - floor) / span));
      track.style.setProperty('--max-p', String((hi - floor) / span));
    }

    const minHint = document.getElementById('budget-min-hint');
    const maxHint = document.getElementById('budget-max-hint');
    const short = (v) =>
      '\u20B1' + (v >= 1000000 ? (v / 1000000).toFixed(1).replace('.0', '') + 'M' : v / 1000 + 'K');
    if (minHint) minHint.textContent = 'Min: ' + short(lo);
    if (maxHint) maxHint.textContent = 'Max: ' + short(hi);
  }

  /** Writes the formatted amounts into the editable fields. */
  function paintBudgetValues(minInput, maxInput) {
    const pairs = [
      [document.getElementById('budget-min-value'), minInput],
      [document.getElementById('budget-max-value'), maxInput],
    ];
    pairs.forEach(function (pair) {
      const field = pair[0];
      const source = pair[1];
      if (!field || !source) return;
      if (document.activeElement === field) return; // don't fight the typist
      field.value = '\u20B1' + Number(source.value).toLocaleString('en-PH');
    });
  }

  /** A typed amount is only a filter once it is a real number. */
  function readTypedBudget(field, fallback) {
    const digits = String(field.value).replace(/[^\d]/g, '');
    if (!digits) return fallback;
    return Number(digits);
  }

  function applyFilters() {
    if (!carGrid) return;

    const cards = [...carGrid.querySelectorAll('[data-body]')];
    const budgetMinEl = document.getElementById('budget-range-min');
    const budgetMin = budgetMinEl ? Number(budgetMinEl.value) : 0;
    const budgetMax = budgetRange ? Number(budgetRange.max) : Infinity;
    const budgetPicked = budgetRange ? Number(budgetRange.value) : budgetMax;
    const maxBudget = budgetPicked < budgetMax ? budgetPicked : Infinity;
    const yearFrom = Number(document.getElementById('year-from')?.value || 0);
    const yearTo = Number(document.getElementById('year-to')?.value || 9999);
    const transSelected = [...document.querySelectorAll('input[name="trans"]:checked')]
      .map((el) => el.nextElementSibling?.textContent?.trim() || '')
      .filter((t) => t && t !== 'Any');
    const fuelRaw =
      document
        .querySelector('input[name="fuel"]:checked')
        ?.nextElementSibling?.textContent?.trim() || '';
    // "Any" means the person is not filtering on it.
    const fuelSelected = fuelRaw === 'Any' ? '' : fuelRaw;
    const selectedMfrs = new Set(
      [...document.querySelectorAll('input[name="mfr"]:checked')].map((i) => i.value)
    );
    const selectedAssurance = new Set(
      [...document.querySelectorAll('input[name="assurance"]:checked')].map((i) => i.value)
    );
    const sortMode = document.getElementById('sort-select')?.value || 'newest';
    const searchQuery = (document.getElementById('inventory-search')?.value || '').trim().toLowerCase();

    const matches = cards.filter((card) => {
      const body = card.dataset.body;
      const price = Number(card.dataset.price);
      const year = Number(card.dataset.year);
      const trans = card.dataset.trans;
      const fuel = card.dataset.fuel;
      const mfr = card.dataset.mfr;
      const assurance = card.dataset.assurance;
      const titleText = (card.querySelector('.inv-title')?.textContent || '').toLowerCase();
      const brandText = (mfr || '').toLowerCase();

      const bodyOk = selectedBodyTypes.size === 0 || selectedBodyTypes.has(body);
      const priceOk = price >= budgetMin && price <= maxBudget;
      const yearOk = year >= yearFrom && year <= yearTo;
      const transOk =
        transSelected.length === 0 ||
        transSelected.some((t) => trans === (t === 'Automatic' ? 'AT' : 'MT'));
      const fuelOk = !fuelSelected || fuel === fuelSelected.toUpperCase();
      const mfrOk = selectedMfrs.size === 0 || selectedMfrs.has(mfr);
      const assuranceOk = selectedAssurance.size === 0 || selectedAssurance.has(assurance);
      const searchOk = !searchQuery || titleText.includes(searchQuery) || brandText.includes(searchQuery);

      return bodyOk && priceOk && yearOk && transOk && fuelOk && mfrOk && assuranceOk && searchOk;
    });

    const ordered = sortCards(matches, sortMode);
    ordered.forEach((card) => carGrid.appendChild(card));

    // Any change to the controls sends the reader back to the first page.
    const sig = JSON.stringify([
      [...selectedBodyTypes].sort(),
      budgetMin,
      budgetPicked,
      yearFrom,
      yearTo,
      transSelected,
      fuelSelected,
      [...selectedMfrs].sort(),
      [...selectedAssurance].sort(),
      sortMode,
      searchQuery,
    ]);
    if (sig !== lastSig) {
      currentPage = 1;
      stageIndex = 0;
      lastSig = sig;
    }

    const totalPages = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;
    const start = (currentPage - 1) * PAGE_SIZE;
    const pageCards = new Set(ordered.slice(start, start + PAGE_SIZE));

    const newlyShown = [];
    cards.forEach((card) => {
      const isVisible = pageCards.has(card);
      if (isVisible) {
        if (card.style.display === 'none') {
          card.classList.remove('filter-transition');
          newlyShown.push(card);
        }
        card.style.display = '';
      } else {
        card.style.display = 'none';
        card.classList.remove('filter-transition');
      }
    });
    if (newlyShown.length) {
      void carGrid.offsetWidth;
      newlyShown.forEach((card) => card.classList.add('filter-transition'));
    }

    const shown = ordered.length;
    const noResults = document.getElementById('no-results');
    if (noResults) noResults.style.display = shown === 0 ? 'block' : 'none';

    const stageEl = document.getElementById('showroom-stage');
    if (stageEl) stageEl.style.display = shown === 0 ? 'none' : '';

    const resultsHeadline = document.getElementById('results-headline');
    if (resultsHeadline) {
      resultsHeadline.innerHTML = `Showing <strong>${shown}</strong> of ${cards.length} Certified Vehicles`;
    }

    paintBudgetValues(budgetMinEl, budgetRange);

    renderShowroomStage(ordered);
    renderVaultCabinet(ordered);
    renderPagination(totalPages);
    renderActiveChips();
  }

  function removeFilter(type, value) {
    if (type === 'body') {
      selectedBodyTypes.delete(value);
      document.querySelectorAll('.body-arch-pill').forEach((p) => {
        if (p.dataset.body === value) p.classList.remove('selected');
      });
    } else if (type === 'mfr') {
      document
        .querySelectorAll(`input[name="mfr"][value="${value}"]`)
        .forEach((i) => (i.checked = false));
    } else if (type === 'assurance') {
      document
        .querySelectorAll(`input[name="assurance"][value="${value}"]`)
        .forEach((i) => (i.checked = false));
    } else if (type === 'trans') {
      document.querySelectorAll('input[name="trans"]').forEach((i) => {
        const label = i.nextElementSibling?.textContent?.trim();
        if (!value || label === value) i.checked = false;
      });
    } else if (type === 'fuel') {
      document.querySelectorAll('input[name="fuel"]').forEach((i) => {
        i.checked = false;
      });
    } else if (type === 'budget') {
      // Clearing the budget chip means "no price cap", not the strictest cap.
      const max = budgetRange ? budgetRange.max : '';
      if (budgetRange) budgetRange.value = max;
      syncBudget(document.getElementById('budget-range-min'), budgetRange);
      if (budgetValue) budgetValue.value = max;
    }
    applyFilters();
  }

  function renderActiveChips() {
    const container = document.getElementById('active-chips');
    if (!container) return;

    const items = [];
    selectedBodyTypes.forEach((b) => items.push({ type: 'body', value: b, label: b }));
    document
      .querySelectorAll('input[name="mfr"]:checked')
      .forEach((i) => items.push({ type: 'mfr', value: i.value, label: i.value }));
    document
      .querySelectorAll('input[name="assurance"]:checked')
      .forEach((i) => items.push({ type: 'assurance', value: i.value, label: i.value }));

    document.querySelectorAll('input[name="trans"]:checked').forEach((i) => {
      const trans = i.nextElementSibling?.textContent?.trim();
      if (trans && trans !== 'Any') items.push({ type: 'trans', value: trans, label: trans });
    });

    const fuel = document
      .querySelector('input[name="fuel"]:checked')
      ?.nextElementSibling?.textContent?.trim();
    if (fuel && fuel !== 'Any') items.push({ type: 'fuel', value: fuel, label: fuel });

    // Only show the budget chip once the person actually moved the cap.
    if (budgetRange && Number(budgetRange.value) < Number(budgetRange.max)) {
      items.push({
        type: 'budget',
        value: 'budget',
        label: '₱' + Number(budgetRange.value).toLocaleString('en-PH'),
      });
    }

    container.innerHTML = items
      .map(
        (it) =>
          `<span data-type="${escapeHtml(it.type)}" data-value="${escapeHtml(it.value)}" style="padding: 4px 10px; background: #1c2026; border-radius: 6px; font-size: 11px; color: #fff; display: inline-flex; align-items: center; gap: 6px;"><span>${escapeHtml(it.label)}</span><span class="chip-x" style="cursor: pointer; font-size: 12px; color: #6b7280;">&times;</span></span>`
      )
      .join('');

    container.querySelectorAll('.chip-x').forEach((x) => {
      x.addEventListener('click', (e) => {
        const chip = e.target.closest('span[data-type]');
        removeFilter(chip.dataset.type, chip.dataset.value);
      });
    });
  }

  // Body Architecture filter selection
  document.querySelectorAll('.body-arch-pill').forEach((pill) => {
    if (pill.classList.contains('selected')) {
      selectedBodyTypes.add(pill.dataset.body);
    }
    pill.addEventListener('click', () => {
      pill.classList.toggle('selected');
      if (pill.classList.contains('selected')) {
        selectedBodyTypes.add(pill.dataset.body);
      } else {
        selectedBodyTypes.delete(pill.dataset.body);
      }
      applyFilters();
    });
  });

  // Keep chips in sync with filter controls
  document
    .querySelectorAll(
      'input[name="mfr"], input[name="assurance"], input[name="trans"], input[name="fuel"]'
    )
    .forEach((input) => {
      input.addEventListener('change', applyFilters);
    });
  ['year-from', 'year-to'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', applyFilters);
  });

  // Reset all filters
  const resetBtn = document.getElementById('reset-filters-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      selectedBodyTypes.clear();
      document.querySelectorAll('.body-arch-pill.selected').forEach((p) => p.classList.remove('selected'));
      document
        .querySelectorAll('input[name="mfr"]:checked, input[name="assurance"]:checked, input[name="trans"]:checked, input[name="fuel"]:checked')
        .forEach((input) => {
          input.checked = false;
        });
      const budgetMinEl = document.getElementById('budget-range-min');
      if (budgetMinEl) budgetMinEl.value = budgetMinEl.min || '300000';
      if (budgetRange) budgetRange.value = budgetRange.max || '2500000';
      if (budgetMinEl && budgetRange) {
        syncBudget(budgetMinEl, budgetRange);
        paintBudgetValues(budgetMinEl, budgetRange);
      }
      const yearFrom = document.getElementById('year-from');
      const yearTo = document.getElementById('year-to');
      if (yearFrom) yearFrom.value = '2014';
      if (yearTo) yearTo.value = String(new Date().getFullYear() + 1);
      const sortEl = document.getElementById('sort-select');
      if (sortEl) sortEl.value = 'newest';
      applyFilters();
    });
  }

  const sortSelect = document.getElementById('sort-select');
  if (sortSelect) {
    sortSelect.addEventListener('change', applyFilters);
  }
  let searchTimer = 0;
  document.getElementById('inventory-search')?.addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(applyFilters, 120);
  });

  // Compare drawer
  function updateCompareDrawer() {
    const drawer = document.getElementById('compare-drawer-chips');
    const count = document.getElementById('compare-slot-count');
    const text = document.getElementById('compare-slot-text');
    const actionLink = document.getElementById('btn-compare-action');
    const actionText = document.getElementById('compare-action-text');
    if (!drawer || !carGrid) return;

    const selected = [];
    carGrid.querySelectorAll('[data-body]').forEach((card) => {
      const cb = card.querySelector('input[type="checkbox"]');
      if (cb && cb.checked) {
        const title = card.querySelector('h3')?.textContent?.trim() || 'Vehicle';
        const img = card.querySelector('img')?.getAttribute('src') || '';
        const id = Number(card.dataset.carId);
        selected.push({ card, cb, title, img, id });
      }
    });

    drawer.innerHTML = selected
      .map(
        (s) =>
          `<div class="docked-compare-chip"><img src="${escapeHtml(s.img)}" alt="${escapeHtml(s.title)}"><span>${escapeHtml(s.title)}</span><span class="compare-chip-x" style="cursor: pointer; color: #6b7280; font-size: 14px;">&times;</span></div>`
      )
      .join('');

    drawer.querySelectorAll('.compare-chip-x').forEach((x, i) => {
      x.addEventListener('click', () => {
        const chip = x.closest('.docked-compare-chip');
        if (chip) {
          chip.classList.add('is-leaving');
          window.setTimeout(() => {
            selected[i].cb.checked = false;
            selected[i].card.querySelector('.inv-compare')?.classList.remove('is-selected');
            updateCompareDrawer();
          }, 240);
        } else {
          selected[i].cb.checked = false;
          selected[i].card.querySelector('.inv-compare')?.classList.remove('is-selected');
          updateCompareDrawer();
        }
      });
    });

    const dockEl = document.getElementById('docked-compare-drawer') || document.querySelector('.docked-compare-drawer');
    if (dockEl) {
      dockEl.classList.toggle('is-empty', selected.length === 0);
    }

    if (count) count.textContent = `${selected.length} / 2 Slots`;
    if (text) text.textContent = `${selected.length} of 2 Vehicles Selected for Comparison`;
    if (stageOrdered.length) {
      renderShowroomStage(stageOrdered);
      renderVaultCabinet(stageOrdered);
    }

    if (actionLink && actionText) {
      if (selected.length >= 2) {
        const ids = selected
          .slice(0, 2)
          .map((s) => s.id)
          .filter(Boolean)
          .join(',');
        actionLink.href = 'compare.html?ids=' + encodeURIComponent(ids);
        actionLink.classList.remove('is-disabled');
        actionLink.removeAttribute('aria-disabled');
        actionText.textContent = 'Compare (2 Vehicles - Max)';
      } else if (selected.length === 1) {
        actionLink.href = 'compare.html?ids=' + selected[0].id;
        actionLink.classList.add('is-disabled');
        actionLink.setAttribute('aria-disabled', 'true');
        actionText.textContent = 'Compare (Select 1 More)';
      } else {
        actionLink.href = 'compare.html';
        actionLink.classList.add('is-disabled');
        actionLink.setAttribute('aria-disabled', 'true');
        actionText.textContent = 'Compare (Select 2)';
      }
    }
  }

  const clearAll = document.getElementById('compare-clear-all');
  if (clearAll && carGrid) {
    clearAll.addEventListener('click', (e) => {
      e.preventDefault();
      carGrid.querySelectorAll('[data-body]').forEach((card) => {
        const cb = card.querySelector('input[type="checkbox"]');
        if (cb) cb.checked = false;
        card.querySelector('.inv-compare')?.classList.remove('is-selected');
      });
      updateCompareDrawer();
    });
  }

  const actionLink = document.getElementById('btn-compare-action');
  if (actionLink) {
    actionLink.addEventListener('click', (e) => {
      if (
        actionLink.classList.contains('is-disabled') ||
        actionLink.classList.contains('is-loading')
      ) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      const targetHref = actionLink.href;

      // Enter loading state with spinner and sleek progress sweep
      actionLink.classList.add('is-loading');
      actionLink.innerHTML = `
        <i class="ph ph-spinner-gap ph-bold spin-anim" aria-hidden="true"></i>
        <span>Loading Comparison...</span>
        <span class="compare-progress-sweep"></span>
      `;

      window.setTimeout(() => {
        window.location.href = targetHref;
      }, 750);
    });
  }

  // Draw the grid from the database, then put the filter controls in their real
  // state, so the chips and the cards never disagree.
  if (window.KabuyoApi && window.KabuyoApi.config) {
    window.KabuyoApi.config.get().then(() => {
      if (stageOrdered.length && stageOrdered[stageIndex]) {
        updateStageHotspots(stageOrdered[stageIndex].dataset);
        updateFinancingPopover();
      }
    });
  }
  applyUrlFilters();
  loadCars();

  if (window.KabuyoApi && window.KabuyoApi.live) {
    window.KabuyoApi.live.subscribe(() => {
      loadCars();
    });
  }
});
