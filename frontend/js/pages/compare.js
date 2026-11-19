/**
 * KaBuyo — Compare Certified Vehicles
 * Interactive controller for public/compare.html
 * 1:1 Pixel Parity with Figma frame 7833:524
 */
(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', initComparePage);

  // Maintain fixed 3 slots: [carIdOrNull, carIdOrNull, carIdOrNull]
  let currentSlots = [null, null, null];
  let inventoryList = [];
  let loadedCars = [null, null, null];

  async function initComparePage() {
    initAccordionToggles();
    initSlotActionDelegation();
    parseUrlParams();
    await loadInventory();
    await loadComparedCars();
    populateCarSelectors();
  }

  function initAccordionToggles() {
    const headers = document.querySelectorAll('.compare-accordion-header');
    headers.forEach((btn) => {
      btn.addEventListener('click', () => {
        const group = btn.closest('.compare-accordion-group');
        if (!group) return;
        const isCollapsed = group.classList.toggle('is-collapsed');
        btn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
        const icon = btn.querySelector('.compare-accordion-icon');
        if (icon) {
          icon.textContent = isCollapsed ? '+' : '−';
        }
      });
    });
  }

  function initSlotActionDelegation() {
    // Handle "Select Vehicle" clicks on empty slots
    const pinnedHeader = document.querySelector('.compare-pinned-header');
    if (!pinnedHeader) return;

    pinnedHeader.addEventListener('click', (e) => {
      const addBtn = e.target.closest('.compare-empty-add-btn');
      if (addBtn) {
        const slot = Number(addBtn.dataset.slot);
        if (slot >= 1 && slot <= 3) {
          const select = document.getElementById(`compare-select-${slot}`);
          if (select) {
            select.focus();
            if (typeof select.showPicker === 'function') {
              try {
                select.showPicker();
              } catch (_) {
                // Ignore browser restrictions if showPicker fails
              }
            }
          }
        }
        return;
      }

      const removeBtn = e.target.closest('.compare-btn-remove');
      if (removeBtn) {
        const slot = Number(removeBtn.dataset.slot);
        if (slot >= 1 && slot <= 3) {
          clearSlot(slot - 1);
        }
      }
    });
  }

  function parseUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const rawIds = params.get('ids');
    if (rawIds) {
      const parsed = rawIds
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isInteger(n) && n > 0);
      currentSlots[0] = parsed[0] || null;
      currentSlots[1] = parsed[1] || null;
      currentSlots[2] = parsed[2] || null;
    } else {
      const car1 = Number(params.get('car1'));
      const car2 = Number(params.get('car2'));
      const car3 = Number(params.get('car3') || params.get('carId'));
      currentSlots[0] = Number.isInteger(car1) && car1 > 0 ? car1 : null;
      currentSlots[1] = Number.isInteger(car2) && car2 > 0 ? car2 : null;
      currentSlots[2] = Number.isInteger(car3) && car3 > 0 ? car3 : null;
    }
  }

  function syncUrlParams() {
    const activeIds = currentSlots.filter((id) => Number.isInteger(id) && id > 0);
    const url = new URL(window.location.href);
    if (activeIds.length) {
      url.searchParams.set('ids', activeIds.join(','));
      url.searchParams.delete('car1');
      url.searchParams.delete('car2');
      url.searchParams.delete('car3');
      url.searchParams.delete('carId');
    } else {
      url.searchParams.delete('ids');
      url.searchParams.delete('car1');
      url.searchParams.delete('car2');
      url.searchParams.delete('car3');
      url.searchParams.delete('carId');
    }
    window.history.replaceState({}, '', url.toString());
  }

  async function loadInventory() {
    try {
      if (global.KabuyoApi && global.KabuyoApi.cars) {
        const res = await global.KabuyoApi.cars.list({ limit: 40 });
        if (res && res.items) {
          inventoryList = res.items;
        }
      }
    } catch (err) {
      console.warn('Unable to load full inventory list for comparison selector:', err);
    }
  }

  async function loadComparedCars() {
    const activeIds = currentSlots.filter((id) => Number.isInteger(id) && id > 0);
    if (!activeIds.length) {
      loadedCars = [null, null, null];
      renderComparison();
      return;
    }

    let itemsMap = new Map();

    try {
      if (global.KabuyoApi && global.KabuyoApi.cars && global.KabuyoApi.cars.compare) {
        const res = await global.KabuyoApi.cars.compare(activeIds);
        const items = Array.isArray(res) ? res : (res && res.items ? res.items : []);
        items.forEach((c) => {
          if (c && c.id) itemsMap.set(c.id, c);
        });
      }
    } catch (err) {
      console.warn('KabuyoApi.cars.compare error, falling back to individual car fetch:', err);
    }

    // Fallback: check missing items
    const missingIds = activeIds.filter((id) => !itemsMap.has(id));
    if (missingIds.length && global.KabuyoApi && global.KabuyoApi.cars && global.KabuyoApi.cars.get) {
      await Promise.all(
        missingIds.map(async (id) => {
          try {
            const car = await global.KabuyoApi.cars.get(id);
            if (car && car.id) itemsMap.set(car.id, car);
          } catch (_) {}
        })
      );
    }

    loadedCars = currentSlots.map((id) => (id ? itemsMap.get(id) || null : null));
    renderComparison();
  }

  const escapeHtml = (global.KabuyoApi && global.KabuyoApi.escapeHtml) || function (s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  function renderComparison() {
    for (let i = 0; i < 3; i++) {
      const car = loadedCars[i];
      const colIndex = i + 1;
      const colEl = document.getElementById(`compare-vehicle-col-${colIndex}`);
      if (!colEl) continue;

      if (!car) {
        colEl.innerHTML = `
          <div class="compare-empty-col">
            <div class="compare-empty-icon"><i class="ph ph-plus-circle ph-light"></i></div>
            <p class="compare-empty-title">Slot 0${colIndex}</p>
            <p class="compare-empty-sub">Add a vehicle to compare</p>
            <button type="button" class="compare-empty-add-btn" data-slot="${colIndex}"><i class="ph ph-plus ph-bold"></i><span>Select Vehicle</span></button>
          </div>
        `;
        clearSpecColumn(colIndex);
        continue;
      }

      const img = car.primaryImage || 'assets/cars/car-innova.png';
      const yearBrand = `${car.year || ''} · ${escapeHtml(car.brand || '')}`;
      const name = `${escapeHtml(car.model || '')} ${escapeHtml(car.variant || '')}`.trim() || escapeHtml(car.title || '');
      const price = car.priceLabel || `₱${Number(car.price || 0).toLocaleString('en-PH')}`;
      const isReserved = car.status === 'reserved' || car.status === 'sold';

      const reserveCta = isReserved
        ? `<span class="compare-btn-waitlist">${car.status === 'sold' ? 'Sold' : 'Currently reserved'}</span>`
        : `<a href="car-details.html?carId=${encodeURIComponent(car.id)}" class="compare-btn-reserve"><i class="ph ph-arrow-right ph-light"></i><span>View Details</span></a>`;

      colEl.innerHTML = `
        <div class="compare-vehicle-topbar">
          <span class="compare-vehicle-year-brand">${yearBrand}</span>
          <button type="button" class="compare-btn-remove" data-slot="${colIndex}" title="Remove vehicle from comparison" aria-label="Remove ${escapeHtml(name)} from comparison">
            <i class="ph ph-x ph-bold"></i><span>Remove</span>
          </button>
        </div>
        <div class="compare-vehicle-photo-wrap">
          <img src="${escapeHtml(img)}" alt="${escapeHtml(name)}" class="compare-vehicle-photo" onerror="this.src='assets/cars/car-innova.png'">
        </div>
        <h2 class="compare-vehicle-name" title="${escapeHtml(name)}">${name}</h2>
        <p class="compare-vehicle-price">${price}</p>
        ${reserveCta}
      `;

      // Update spec rows for this column
      updateSpecValue(`val-cash-${colIndex}`, price, 'compare-val-primary');
      const monthly = car.monthlyEstimate
        ? String(car.monthlyEstimate).includes('/ mo')
          ? car.monthlyEstimate
          : `₱${Number(car.monthlyEstimate).toLocaleString('en-PH')} / mo`
        : `₱${Math.round((car.price || 0) * 0.021).toLocaleString('en-PH')} / mo`;
      updateSpecValue(`val-monthly-${colIndex}`, monthly, 'compare-val-secondary');
      updateSpecValue(`val-reg-${colIndex}`, '✓ Included', 'compare-val-check');

      // 02 Mechanical
      updateSpecValue(`val-engine-${colIndex}`, car.engine || (String(car.fuelLabel || '').toUpperCase() === 'DIESEL' ? '2.5L Turbo Diesel' : '1.5L Dual VVT-i'), 'compare-val-secondary');
      updateSpecValue(`val-trans-${colIndex}`, car.transmissionLabel || 'Automatic', 'compare-val-secondary');
      updateSpecValue(`val-fuel-${colIndex}`, car.fuelLabel || 'Gasoline', 'compare-val-secondary');
      updateSpecValue(`val-drivetrain-${colIndex}`, car.drivetrain || 'Front-Wheel Drive', 'compare-val-secondary');

      // 03 Cabin
      updateSpecValue(`val-seats-${colIndex}`, car.seatingCapacity || (car.bodyLabel === 'SUV' || car.bodyLabel === 'MPV' || String(car.bodyLabel || '').toLowerCase() === 'suv' ? '7–8 Seats' : '5 Seats'), 'compare-val-secondary');
      updateSpecValue(`val-body-${colIndex}`, car.bodyLabel || 'Sedan', 'compare-val-secondary');
      updateSpecValue(`val-mileage-${colIndex}`, car.mileageLabel || `${(car.mileageKm || 0).toLocaleString()} km`, 'compare-val-secondary');

      // 04 Atelier
      updateSpecValue(`val-inspect-${colIndex}`, car.assuranceLabel || '✓ 160-Point Certified', 'compare-val-check');
      updateSpecValue(`val-orcr-${colIndex}`, '✓ Clean LTO OR/CR', 'compare-val-check');
      updateSpecValue(`val-guarantee-${colIndex}`, '✓ 48-Hour Hold Guarantee', 'compare-val-check');
    }
  }

  function clearSpecColumn(colIndex) {
    const keys = [
      'cash', 'monthly', 'reg',
      'engine', 'trans', 'fuel', 'drivetrain',
      'seats', 'body', 'mileage',
      'inspect', 'orcr', 'guarantee'
    ];
    keys.forEach((k) => {
      const el = document.getElementById(`val-${k}-${colIndex}`);
      if (el) {
        el.className = 'compare-val-empty';
        el.textContent = '—';
      }
    });
  }

  function updateSpecValue(elementId, text, className) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.className = className || 'compare-val-secondary';
    el.textContent = text;
  }

  async function clearSlot(slotIndex) {
    currentSlots[slotIndex] = null;
    syncUrlParams();
    await loadComparedCars();
    populateCarSelectors();
  }

  function populateCarSelectors() {
    for (let i = 0; i < 3; i++) {
      const select = document.getElementById(`compare-select-${i + 1}`);
      if (!select) continue;

      select.innerHTML = `<option value="">Choose vehicle 0${i + 1}…</option>`;
      inventoryList.forEach((car) => {
        const opt = document.createElement('option');
        opt.value = car.id;
        opt.textContent = `${car.year} ${car.brand} ${car.model} (${car.priceLabel || '₱' + Number(car.price).toLocaleString()})`;
        if (currentSlots[i] === car.id) {
          opt.selected = true;
        }
        select.appendChild(opt);
      });

      select.onchange = async (e) => {
        const newId = Number(e.target.value);
        currentSlots[i] = newId > 0 ? newId : null;
        syncUrlParams();
        await loadComparedCars();
        populateCarSelectors();
      };
    }
  }
})(window);
