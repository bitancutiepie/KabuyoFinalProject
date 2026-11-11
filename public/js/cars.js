document.addEventListener('DOMContentLoaded', () => {
  // Cars page: filter aside, active chips and compare drawer.

  const carGrid = document.getElementById('car-grid');
  const budgetRange = document.getElementById('budget-range');
  const budgetValue = document.getElementById('budget-value');
  const selectedBodyTypes = new Set();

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

  if (carGrid) {
    carGrid.querySelectorAll('[data-body]').forEach(card => {
      const cb = card.querySelector('input[type="checkbox"]');
      if (cb) cb.addEventListener('change', updateCompareDrawer);
    });
    updateCompareDrawer();
  }

  const clearAll = document.getElementById('compare-clear-all');
  if (clearAll && carGrid) {
    clearAll.addEventListener('click', (e) => {
      e.preventDefault();
      carGrid.querySelectorAll('[data-body] input[type="checkbox"]').forEach(cb => cb.checked = false);
      updateCompareDrawer();
    });
  }

  // Draw the grid in its real, unfiltered state on load so the chips
  // and the cards never disagree.
  applyFilters();
});
