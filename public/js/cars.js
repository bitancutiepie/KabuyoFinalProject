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

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cardMarkup(car) {
    const badge = [car.statusLabel, car.badgeText || car.assuranceLabel]
      .filter(Boolean)
      .join(' &middot; ')
      .toUpperCase();

    const specs = [car.year, car.mileageLabel, car.fuelLabel + ' ' + car.transmissionLabel]
      .filter(Boolean)
      .join(' &bull; ');

    const hold = car.hold
      ? '<span style="position:absolute;bottom:12px;left:12px;padding:3px 9px;border-radius:9999px;' +
        'background:#111827;color:#fff;font-family:var(--font-label);font-size:9px;font-weight:700;">' +
        'HOLD EXPIRES IN ' + car.hold.hoursLeft + 'H</span>'
      : '';

    return `
      <div data-body="${escapeHtml(car.bodyLabel)}"
           data-price="${Number(car.price)}"
           data-year="${Number(car.year)}"
           data-trans="${escapeHtml(car.transmissionLabel)}"
           data-fuel="${escapeHtml(String(car.fuelLabel).toUpperCase())}"
           data-mfr="${escapeHtml(car.brand)}"
           data-assurance="${escapeHtml(car.assuranceLabel)}"
           data-car-id="${Number(car.id)}"
           style="background: #111317; border: 1px solid rgba(255,255,255,0.08); border-radius: 18px; overflow: hidden; display: flex; flex-direction: column;">
        <div style="position: relative; height: 190px;">
          <img src="${escapeHtml(car.primaryImage || 'assets/car-innova.png')}"
               alt="${escapeHtml(car.title)}"
               style="width: 100%; height: 100%; object-fit: cover;" loading="lazy">
          <div style="position: absolute; top: 12px; left: 12px;">
            <span class="compare-badge-pill tier-tag" style="background: rgba(0,0,0,0.6); backdrop-filter: blur(8px); font-size: 9px;">${badge}</span>
          </div>
          <div style="position: absolute; top: 12px; right: 12px; width: 28px; height: 28px; border-radius: 50%; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; color: #fff; cursor: pointer;">
            <span class="material-symbols-outlined" style="font-size: 16px;">bookmark</span>
          </div>
          ${hold}
        </div>

        <div style="padding: 20px; display: flex; flex-direction: column; flex: 1; justify-content: space-between;">
          <div>
            <div style="display: flex; justify-content: space-between; font-size: 11px; color: #6b7280; font-family: var(--font-label); font-weight: 700; text-transform: uppercase; margin-bottom: 6px;">
              <span>${escapeHtml(String(car.brand).toUpperCase())}</span>
              <span>${escapeHtml(car.cityHub || car.bodyLabel)}</span>
            </div>
            <h3 style="font-family: var(--font-heading); font-size: 18px; font-weight: 700; color: #fff; margin-bottom: 6px;">${escapeHtml(car.title)}</h3>
            <div style="font-size: 11px; color: #9ca3af; margin-bottom: 16px;">${specs}</div>
          </div>

          <div>
            <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 16px;">
              <div>
                <div style="font-family: var(--font-label); font-size: 9px; color: #6b7280; font-weight: 700;">ALL-IN PRICE</div>
                <div style="font-family: var(--font-heading); font-size: 20px; font-weight: 800; color: #fff;">${escapeHtml(car.priceLabel)}</div>
              </div>
              <div style="text-align: right;">
                <div style="font-family: var(--font-label); font-size: 9px; color: #6b7280; font-weight: 700;">FINANCING</div>
                <div style="font-size: 12px; color: #9ca3af;">Est. &#8369;${Number(car.monthlyEstimate || 0).toLocaleString('en-PH')}/mo</div>
              </div>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid rgba(255,255,255,0.06); padding-top: 14px;">
              <label style="display: flex; align-items: center; gap: 8px; font-size: 11px; font-family: var(--font-label); font-weight: 700; color: #9ca3af; text-transform: uppercase; cursor: pointer;">
                <input type="checkbox" style="accent-color: #fff;">
                <span>COMPARE</span>
              </label>
              <a href="car-details.html?carId=${Number(car.id)}" class="btn-auth-white" style="padding: 8px 16px; font-size: 11px; text-decoration: none; width: auto;">VIEW DETAILS</a>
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

    if (body && budgetRange) {
      document.querySelectorAll('.body-arch-pill').forEach((pill) => {
        if (pill.dataset.body === body) {
          pill.classList.add('selected');
          selectedBodyTypes.add(pill.dataset.body);
        }
      });
    }

    if (budget && budgetRange) {
      const max = Number(budgetRange.max);
      if (budget < max) {
        budgetRange.value = budget;
        if (budgetValue) budgetValue.value = budget;
      }
    }
  }

  async function loadCars() {
    if (!carGrid) return;

    if (!window.KabuyoApi) {
      carGrid.innerHTML =
        '<p style="color:#9ca3af;font-size:13px;">The inventory could not be reached. Refresh the page to try again.</p>';
      return;
    }

    try {
      const data = await window.KabuyoApi.cars.list({ limit: 60 });
      carGrid.innerHTML = (data.items || []).map(cardMarkup).join('');
    } catch (error) {
      carGrid.innerHTML =
        '<p style="color:#9ca3af;font-size:13px;">The inventory could not be loaded. Refresh the page to try again.</p>';
      return;
    }

    bindCompareCards();
    applyFilters();
  }

  function bindCompareCards() {
    if (!carGrid) return;
    carGrid.querySelectorAll('[data-body] input[type="checkbox"]').forEach((box) => {
      box.addEventListener('change', updateCompareDrawer);
    });
    updateCompareDrawer();
  }

  // Budget range live value
  if (budgetRange && budgetValue) {
    budgetValue.value = budgetRange.value;
    budgetRange.addEventListener('input', () => {
      budgetValue.value = budgetRange.value;
      applyFilters();
    });
    budgetValue.addEventListener('input', () => {
      let v = Number(budgetValue.value);
      if (isNaN(v)) return;
      v = Math.min(Number(budgetRange.max), Math.max(Number(budgetRange.min), v));
      budgetRange.value = v;
      applyFilters();
    });
    budgetValue.addEventListener('blur', () => {
      budgetValue.value = budgetRange.value;
    });
  }

  // A filter only applies when something is selected.
  // Nothing selected means "no filter", never "match nothing".
  function applyFilters() {
    if (!carGrid) return;

    const cards = carGrid.querySelectorAll('[data-body]');
    const budgetMax = budgetRange ? Number(budgetRange.max) : Infinity;
    const budgetPicked = budgetRange ? Number(budgetRange.value) : budgetMax;
    const maxBudget = budgetPicked < budgetMax ? budgetPicked : Infinity;
    const yearFrom = Number(document.getElementById('year-from')?.value || 0);
    const yearTo = Number(document.getElementById('year-to')?.value || 9999);
    const transRaw = document.querySelector('input[name="trans"]:checked')?.nextElementSibling?.textContent?.trim() || '';
    const fuelRaw = document.querySelector('input[name="fuel"]:checked')?.nextElementSibling?.textContent?.trim() || '';
    // "Any" means the person is not filtering on it.
    const transSelected = transRaw === 'Any' ? '' : transRaw;
    const fuelSelected = fuelRaw === 'Any' ? '' : fuelRaw;
    const selectedMfrs = new Set([...document.querySelectorAll('input[name="mfr"]:checked')].map(i => i.value));
    const selectedAssurance = new Set([...document.querySelectorAll('input[name="assurance"]:checked')].map(i => i.value));

    let shown = 0;
    cards.forEach(card => {
      const body = card.dataset.body;
      const price = Number(card.dataset.price);
      const year = Number(card.dataset.year);
      const trans = card.dataset.trans;
      const fuel = card.dataset.fuel;
      const mfr = card.dataset.mfr;
      const assurance = card.dataset.assurance;

      const bodyOk = selectedBodyTypes.size === 0 || selectedBodyTypes.has(body);
      const priceOk = price <= maxBudget;
      const yearOk = year >= yearFrom && year <= yearTo;
      const transOk = !transSelected || trans === (transSelected === 'Automatic' ? 'AT' : 'MT');
      const fuelOk = !fuelSelected || fuel === fuelSelected.toUpperCase();
      const mfrOk = selectedMfrs.size === 0 || selectedMfrs.has(mfr);
      const assuranceOk = selectedAssurance.size === 0 || selectedAssurance.has(assurance);

      const visible = bodyOk && priceOk && yearOk && transOk && fuelOk && mfrOk && assuranceOk;
      card.style.display = visible ? '' : 'none';
      if (visible) shown++;
    });

    const noResults = document.getElementById('no-results');
    if (noResults) noResults.style.display = shown === 0 ? 'block' : 'none';

    const resultsBar = document.getElementById('results-bar');
    if (resultsBar) resultsBar.style.display = shown === 0 ? 'none' : '';

    const paginationBar = document.getElementById('pagination-bar');
    if (paginationBar) paginationBar.style.display = shown === 0 ? 'none' : '';

    const resultsCount = document.getElementById('results-count');
    if (resultsCount) {
      resultsCount.textContent = `DISPLAYING 1-${shown} OF ${cards.length} FILTERED UNITS`;
    }

    const resultsHeadline = document.getElementById('results-headline');
    if (resultsHeadline) {
      resultsHeadline.textContent = `Showing ${shown} Certified Vehicle${shown === 1 ? '' : 's'}`;
    }

    renderActiveChips();
  }

  function removeFilter(type, value) {
    if (type === 'body') {
      selectedBodyTypes.delete(value);
      document.querySelectorAll('.body-arch-pill').forEach(p => { if (p.dataset.body === value) p.classList.remove('selected'); });
    } else if (type === 'mfr') {
      document.querySelectorAll(`input[name="mfr"][value="${value}"]`).forEach(i => i.checked = false);
    } else if (type === 'assurance') {
      document.querySelectorAll(`input[name="assurance"][value="${value}"]`).forEach(i => i.checked = false);
    } else if (type === 'trans') {
      document.querySelectorAll('input[name="trans"]').forEach(i => { i.checked = i.nextElementSibling?.textContent?.trim() === 'Any'; });
    } else if (type === 'fuel') {
      document.querySelectorAll('input[name="fuel"]').forEach(i => { i.checked = i.nextElementSibling?.textContent?.trim() === 'Any'; });
    } else if (type === 'budget') {
      // Clearing the budget chip means "no price cap", not the strictest cap.
      const max = budgetRange ? budgetRange.max : '';
      if (budgetRange) budgetRange.value = max;
      if (budgetValue) budgetValue.value = max;
    }
    applyFilters();
  }

  function renderActiveChips() {
    const container = document.getElementById('active-chips');
    if (!container) return;

    const items = [];
    selectedBodyTypes.forEach(b => items.push({ type: 'body', value: b, label: b }));
    document.querySelectorAll('input[name="mfr"]:checked').forEach(i => items.push({ type: 'mfr', value: i.value, label: i.value }));
    document.querySelectorAll('input[name="assurance"]:checked').forEach(i => items.push({ type: 'assurance', value: i.value, label: i.value }));

    const trans = document.querySelector('input[name="trans"]:checked')?.nextElementSibling?.textContent?.trim();
    if (trans && trans !== 'Any') items.push({ type: 'trans', value: trans, label: trans });

    const fuel = document.querySelector('input[name="fuel"]:checked')?.nextElementSibling?.textContent?.trim();
    if (fuel && fuel !== 'Any') items.push({ type: 'fuel', value: fuel, label: fuel });

    // Only show the budget chip once the person actually moved the cap.
    if (budgetRange && Number(budgetRange.value) < Number(budgetRange.max)) {
      items.push({ type: 'budget', value: 'budget', label: '₱' + Number(budgetRange.value).toLocaleString('en-PH') });
    }

    container.innerHTML = items.map(it => `<span data-type="${it.type}" data-value="${it.value}" style="padding: 4px 10px; background: #1c2026; border-radius: 6px; font-size: 11px; color: #fff; display: inline-flex; align-items: center; gap: 6px;"><span>${it.label}</span><span class="chip-x" style="cursor: pointer; font-size: 12px; color: #6b7280;">&times;</span></span>`).join('');

    container.querySelectorAll('.chip-x').forEach(x => {
      x.addEventListener('click', (e) => {
        const chip = e.target.closest('span[data-type]');
        removeFilter(chip.dataset.type, chip.dataset.value);
      });
    });
  }

  // Body Architecture filter selection
  document.querySelectorAll('.body-arch-pill').forEach(pill => {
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
  document.querySelectorAll('input[name="mfr"], input[name="assurance"], input[name="trans"], input[name="fuel"]').forEach(input => {
    input.addEventListener('change', applyFilters);
  });
  ['year-from', 'year-to'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', applyFilters);
  });

  // Refine Spec Matrix
  const refineBtn = document.getElementById('refine-btn');
  if (refineBtn) {
    refineBtn.addEventListener('click', applyFilters);
  }

  // Compare drawer
  function updateCompareDrawer() {
    const drawer = document.getElementById('compare-drawer-chips');
    const count = document.getElementById('compare-slot-count');
    const text = document.getElementById('compare-slot-text');
    if (!drawer || !carGrid) return;

    const selected = [];
    carGrid.querySelectorAll('[data-body]').forEach(card => {
      const cb = card.querySelector('input[type="checkbox"]');
      if (cb && cb.checked) {
        const title = card.querySelector('h3')?.textContent?.trim() || 'Vehicle';
        const img = card.querySelector('img')?.getAttribute('src') || '';
        selected.push({ card, cb, title, img });
      }
    });

    drawer.innerHTML = selected.map(s => `<div class="docked-compare-chip"><img src="${s.img}" alt="${s.title}"><span>${s.title}</span><span class="compare-chip-x" style="cursor: pointer; color: #6b7280; font-size: 14px;">&times;</span></div>`).join('');

    drawer.querySelectorAll('.compare-chip-x').forEach((x, i) => {
      x.addEventListener('click', () => {
        selected[i].cb.checked = false;
        updateCompareDrawer();
      });
    });

    if (count) count.textContent = `${selected.length} / 4 Slots`;
    if (text) text.textContent = `${selected.length} of 4 Vehicles Selected for Parallel Audit`;

    const actionText = document.getElementById('compare-action-text');
    if (actionText) actionText.textContent = `COMPARE (${selected.length} VEHICLE${selected.length === 1 ? '' : 'S'})`;
  }

  const clearAll = document.getElementById('compare-clear-all');
  if (clearAll && carGrid) {
    clearAll.addEventListener('click', (e) => {
      e.preventDefault();
      carGrid.querySelectorAll('[data-body] input[type="checkbox"]').forEach(cb => cb.checked = false);
      updateCompareDrawer();
    });
  }

  // Draw the grid from the database, then put the filter controls in their real
  // state, so the chips and the cards never disagree.
  applyUrlFilters();
  loadCars();
});
