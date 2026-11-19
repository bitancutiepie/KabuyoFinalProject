/**
 * KaBuyo — Compare Certified Vehicles
 * Interactive controller for public/compare.html
 * 1:1 Pixel Parity with Figma frame 7833:524
 */
(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', initComparePage);

  let currentCarIds = []; // Dynamic: populated strictly by user selection or URL
  let inventoryList = [];
  let loadedCars = [];

  async function initComparePage() {
    initAccordionToggles();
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
        const icon = btn.querySelector('.compare-accordion-icon');
        if (icon) {
          icon.textContent = isCollapsed ? '+' : '−';
        }
      });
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
      currentCarIds = parsed.slice(0, 3);
    } else {
      const car1 = Number(params.get('car1'));
      const car2 = Number(params.get('car2'));
      const car3 = Number(params.get('car3') || params.get('carId'));
      const custom = [car1, car2, car3].filter((n) => Number.isInteger(n) && n > 0);
      currentCarIds = custom.slice(0, 3);
    }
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
    if (!currentCarIds.length) {
      loadedCars = [];
      renderComparison();
      return;
    }

    try {
      if (global.KabuyoApi && global.KabuyoApi.cars && global.KabuyoApi.cars.compare) {
        const res = await global.KabuyoApi.cars.compare(currentCarIds);
        const items = Array.isArray(res) ? res : (res && res.items ? res.items : []);
        if (items.length) {
          loadedCars = currentCarIds.map((id) => items.find((c) => c.id === id)).filter(Boolean);
          renderComparison();
          return;
        }
      }
    } catch (err) {
      console.warn('KabuyoApi.cars.compare error, falling back to individual car fetch:', err);
    }

    // Fallback: try fetching each car individually
    if (global.KabuyoApi && global.KabuyoApi.cars && global.KabuyoApi.cars.get) {
      try {
        const fetched = await Promise.all(
          currentCarIds.map(async (id) => {
            try {
              return await global.KabuyoApi.cars.get(id);
            } catch {
              return null;
            }
          })
        );
        loadedCars = fetched.filter(Boolean);
        renderComparison();
        return;
      } catch (e) {
        console.warn('Fallback individual car fetch failed:', e);
      }
    }

    loadedCars = [];
    renderComparison();
  }

  const escapeHtml = KabuyoApi.escapeHtml || function (s) {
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
            <p class="compare-empty-sub">Choose a vehicle from the selector above</p>
          </div>
        `;
        clearSpecColumn(colIndex);
        continue;
      }

      const img = car.primaryImage || 'assets/cars/car-innova.png';
      const yearBrand = `${car.year || ''} · ${escapeHtml(car.brand || '')}`;
      const name = `${escapeHtml(car.model || '')} ${escapeHtml(car.variant || '')}`.trim() || car.title;
      const price = car.priceLabel || `₱${Number(car.price || 0).toLocaleString('en-PH')}`;
      const isReserved = car.status === 'reserved' || car.status === 'sold';

      const reserveCta = isReserved
        ? `<span class="compare-btn-waitlist">${car.status === 'sold' ? 'Sold' : 'Currently reserved'}</span>`
        : `<a href="car-details.html?carId=${encodeURIComponent(car.id)}" class="compare-btn-reserve"><i class="ph ph-arrow-right ph-light"></i><span>View Details</span></a>`;

      colEl.innerHTML = `
        <div class="compare-vehicle-photo-wrap">
          <img src="${escapeHtml(img)}" alt="${escapeHtml(name)}" class="compare-vehicle-photo" onerror="this.src='assets/cars/car-innova.png'">
        </div>
        <p class="compare-vehicle-year-brand">${yearBrand}</p>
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

  function populateCarSelectors() {
    for (let i = 0; i < 3; i++) {
      const select = document.getElementById(`compare-select-${i + 1}`);
      if (!select) continue;

      select.innerHTML = `<option value="">Select Vehicle 0${i + 1}…</option>`;
      inventoryList.forEach((car) => {
        const opt = document.createElement('option');
        opt.value = car.id;
        opt.textContent = `${car.year} ${car.brand} ${car.model} (${car.priceLabel || '₱' + Number(car.price).toLocaleString()})`;
        if (currentCarIds[i] === car.id) {
          opt.selected = true;
        }
        select.appendChild(opt);
      });

      select.onchange = async (e) => {
        const newId = Number(e.target.value);
        if (newId) {
          currentCarIds[i] = newId;
        } else {
          currentCarIds.splice(i, 1);
        }
        const activeIds = currentCarIds.filter(Boolean);
        const url = new URL(window.location.href);
        if (activeIds.length) {
          url.searchParams.set('ids', activeIds.join(','));
        } else {
          url.searchParams.delete('ids');
        }
        window.history.replaceState({}, '', url.toString());
        await loadComparedCars();
        populateCarSelectors();
      };
    }
  }
})(window);
