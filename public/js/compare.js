/**
 * KaBuyo — Compare Certified Vehicles
 * Interactive controller for public/compare.html
 * 1:1 Pixel Parity with Figma frame 7833:524
 */
(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', initComparePage);

  let currentCarIds = [4, 1, 2]; // Defaults: Sportivo, Innova, Adventure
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
      if (parsed.length >= 2) {
        currentCarIds = parsed.slice(0, 3);
      }
    } else {
      const car1 = Number(params.get('car1'));
      const car2 = Number(params.get('car2'));
      const car3 = Number(params.get('car3') || params.get('carId'));
      const custom = [car1, car2, car3].filter((n) => Number.isInteger(n) && n > 0);
      if (custom.length >= 2) {
        currentCarIds = custom;
      }
    }
  }

  async function loadInventory() {
    try {
      if (global.KabuyoApi && global.KabuyoApi.cars) {
        const res = await global.KabuyoApi.cars.list({ limit: 20 });
        if (res && res.items) {
          inventoryList = res.items;
        }
      }
    } catch (err) {
      console.warn('Unable to load full inventory list for comparison selector:', err);
    }
  }

  async function loadComparedCars() {
    try {
      if (global.KabuyoApi && global.KabuyoApi.cars && global.KabuyoApi.cars.compare) {
        const res = await global.KabuyoApi.cars.compare(currentCarIds);
        if (Array.isArray(res) && res.length) {
          loadedCars = res;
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
        if (loadedCars.length) {
          renderComparison();
          return;
        }
      } catch (e) {
        console.warn('Fallback individual car fetch failed:', e);
      }
    }

    // Default static fallback matching Figma sample data
    loadedCars = [
      {
        id: 4,
        brand: 'ISUZU',
        year: 2021,
        model: 'Sportivo X',
        variant: '2.5 Ddi',
        title: '2021 Isuzu Sportivo X 2.5 Ddi',
        price: 720000,
        priceLabel: '₱720,000',
        monthlyEstimate: '₱14,850',
        mileageKm: 42000,
        mileageLabel: '42,000 km',
        transmissionLabel: 'Manual',
        fuelLabel: 'Diesel',
        bodyLabel: 'SUV',
        primaryImage: 'assets/car_2021_Isuzu_Sportivo_X_2_5_Ddi_.png',
        status: 'available',
      },
      {
        id: 1,
        brand: 'TOYOTA',
        year: 2014,
        model: 'Innova',
        variant: '2.5 D-4D E',
        title: '2014 Toyota Innova 2.5 D-4D E',
        price: 680000,
        priceLabel: '₱680,000',
        monthlyEstimate: '₱13,920',
        mileageKm: 68000,
        mileageLabel: '68,000 km',
        transmissionLabel: 'Manual',
        fuelLabel: 'Diesel',
        bodyLabel: 'MPV',
        primaryImage: 'assets/car_2014_Toyota_Innova_2_5_D_4D_E_.png',
        status: 'available',
      },
      {
        id: 2,
        brand: 'MITSUBISHI',
        year: 2015,
        model: 'Adventure',
        variant: 'Super Sport',
        title: '2015 Mitsubishi Adventure Super Sport',
        price: 520000,
        priceLabel: '₱520,000',
        monthlyEstimate: '₱10,750',
        mileageKm: 85000,
        mileageLabel: '85,000 km',
        transmissionLabel: 'Manual',
        fuelLabel: 'Diesel',
        bodyLabel: 'AUV',
        primaryImage: 'assets/car_2015_Mitsubishi_Adventure_Supe.png',
        status: 'reserved',
      },
    ];
    renderComparison();
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderComparison() {
    for (let i = 0; i < 3; i++) {
      const car = loadedCars[i];
      const colIndex = i + 1;
      const colEl = document.getElementById(`compare-vehicle-col-${colIndex}`);
      if (!colEl) continue;

      if (!car) {
        colEl.innerHTML = `<div style="padding: 40px 16px; text-align: center; color: #a7afb0;">No vehicle selected</div>`;
        continue;
      }

      const img = car.primaryImage || 'assets/car-innova.png';
      const yearBrand = `${car.year || ''} · ${escapeHtml(car.brand || '')}`;
      const name = `${escapeHtml(car.model || '')} ${escapeHtml(car.variant || '')}`.trim() || car.title;
      const price = car.priceLabel || `₱${Number(car.price || 0).toLocaleString('en-PH')}`;
      const isReserved = car.status === 'reserved' || car.status === 'sold';

      const reserveCta = isReserved
        ? `<span class="compare-btn-waitlist">${car.status === 'sold' ? 'Sold' : 'Currently reserved'}</span>`
        : `<a href="reserve.html?carId=${encodeURIComponent(car.id)}" class="compare-btn-reserve">Reserve this car</a>`;

      colEl.innerHTML = `
        <div class="compare-vehicle-photo-wrap">
          <img src="${escapeHtml(img)}" alt="${escapeHtml(name)}" class="compare-vehicle-photo" onerror="this.src='assets/car-innova.png'">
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
          : `${car.monthlyEstimate} / mo`
        : `₱${Math.round((car.price || 0) * 0.021).toLocaleString('en-PH')} / mo`;
      updateSpecValue(`val-monthly-${colIndex}`, monthly, 'compare-val-secondary');
      updateSpecValue(`val-reg-${colIndex}`, '✓', 'compare-val-check');

      // 02 Mechanical
      updateSpecValue(`val-engine-${colIndex}`, car.engine || (car.fuelLabel === 'Diesel' ? '2.5L Turbo Diesel' : '1.5L Dual VVT-i'), 'compare-val-secondary');
      updateSpecValue(`val-trans-${colIndex}`, car.transmissionLabel || 'Manual', 'compare-val-secondary');
      updateSpecValue(`val-fuel-${colIndex}`, car.fuelLabel || 'Diesel', 'compare-val-secondary');
      updateSpecValue(`val-drivetrain-${colIndex}`, car.drivetrain || 'Rear-Wheel Drive (4x2)', 'compare-val-secondary');

      // 03 Cabin
      updateSpecValue(`val-seats-${colIndex}`, car.seatingCapacity || (car.bodyLabel === 'SUV' || car.bodyLabel === 'MPV' ? '7–8 Seats' : '5 Seats'), 'compare-val-secondary');
      updateSpecValue(`val-body-${colIndex}`, car.bodyLabel || 'SUV', 'compare-val-secondary');
      updateSpecValue(`val-mileage-${colIndex}`, car.mileageLabel || `${(car.mileageKm || 0).toLocaleString()} km`, 'compare-val-secondary');

      // 04 Atelier
      updateSpecValue(`val-inspect-${colIndex}`, '✓ 160-Point Certified', 'compare-val-check');
      updateSpecValue(`val-orcr-${colIndex}`, '✓ Clean LTO OR/CR', 'compare-val-check');
      updateSpecValue(`val-guarantee-${colIndex}`, '✓ 48-Hour Guarantee', 'compare-val-check');
    }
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

      select.innerHTML = '<option value="">Change Vehicle…</option>';
      inventoryList.forEach((car) => {
        const opt = document.createElement('option');
        opt.value = car.id;
        opt.textContent = `${car.year} ${car.brand} ${car.model} (${car.priceLabel || '₱' + Number(car.price).toLocaleString()})`;
        if (currentCarIds[i] === car.id) {
          opt.selected = true;
        }
        select.appendChild(opt);
      });

      select.addEventListener('change', async (e) => {
        const newId = Number(e.target.value);
        if (newId) {
          currentCarIds[i] = newId;
          const url = new URL(window.location.href);
          url.searchParams.set('ids', currentCarIds.join(','));
          window.history.replaceState({}, '', url.toString());
          await loadComparedCars();
        }
      });
    }
  }
})(window);

