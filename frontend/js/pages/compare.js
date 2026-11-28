/**
 * KaBuyo — Compare Certified Vehicles
 * Interactive controller for public/compare.html
 * 1:1 Pixel Parity with Figma frame 7833:524
 */
(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', initComparePage);

  // Maintain fixed 2 slots: [carIdOrNull, carIdOrNull]
  let currentSlots = [null, null];
  let inventoryList = [];
  let loadedCars = [null, null];
  let isDiffActive = false;

  async function initComparePage() {
    initAccordionToggles();
    initSlotActionDelegation();
    initMobileControls();
    initStickyMiniHeader();
    initDifferencesToggle();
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
      const triggerBtn = e.target.closest('.compare-empty-add-btn, .compare-slot-trigger');
      if (triggerBtn) {
        const slot = Number(triggerBtn.dataset.slot);
        if (slot >= 1 && slot <= 2 && typeof window.__openCompareSheet === 'function') {
          window.__openCompareSheet(slot);
        }
        return;
      }

      const removeBtn = e.target.closest('.compare-btn-remove');
      if (removeBtn) {
        const slot = Number(removeBtn.dataset.slot);
        if (slot >= 1 && slot <= 2) {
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
    } else {
      const car1 = Number(params.get('car1'));
      const car2 = Number(params.get('car2') || params.get('carId'));
      currentSlots[0] = Number.isInteger(car1) && car1 > 0 ? car1 : null;
      currentSlots[1] = Number.isInteger(car2) && car2 > 0 ? car2 : null;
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
      loadedCars = [null, null];
      renderComparison();
      return;
    }

    let itemsMap = new Map();

    try {
      if (global.KabuyoApi && global.KabuyoApi.cars && global.KabuyoApi.cars.compare) {
        const res = await global.KabuyoApi.cars.compare(activeIds);
        const items = Array.isArray(res) ? res : res && res.items ? res.items : [];
        items.forEach((c) => {
          if (c && c.id) itemsMap.set(c.id, c);
        });
      }
    } catch (err) {
      console.warn('KabuyoApi.cars.compare error, falling back to individual car fetch:', err);
    }

    // Fallback: check missing items
    const missingIds = activeIds.filter((id) => !itemsMap.has(id));
    if (
      missingIds.length &&
      global.KabuyoApi &&
      global.KabuyoApi.cars &&
      global.KabuyoApi.cars.get
    ) {
      await Promise.all(
        missingIds.map(async (id) => {
          try {
            const car = await global.KabuyoApi.cars.get(id);
            if (car && car.id) itemsMap.set(car.id, car);
          } catch (_) {
            // Ignore missing or unavailable car in comparison slot
          }
        })
      );
    }

    loadedCars = currentSlots.map((id) => (id ? itemsMap.get(id) || null : null));
    renderComparison();
  }

  const escapeHtml =
    (global.KabuyoApi && global.KabuyoApi.escapeHtml) ||
    function (s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    };

  function renderComparison() {
    for (let i = 0; i < 2; i++) {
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

      const img = window.KabuyoApi && window.KabuyoApi.cache
        ? window.KabuyoApi.cache.toCutoutUrl(car.primaryImage || 'assets/cars/car-innova.png')
        : car.primaryImage || 'assets/cars/car-innova.png';
      const yearBrand = `${car.year || ''} · ${escapeHtml(car.brand || '')}`;
      const rawName = `${car.model || ''} ${car.variant || ''}`.trim() || car.title || '';
      const name = escapeHtml(rawName);
      const price = car.priceLabel || `₱${Number(car.price || 0).toLocaleString('en-PH')}`;
      const isReserved = car.status === 'reserved' || car.status === 'sold';

      const reserveCta = isReserved
        ? `<span class="compare-btn-waitlist">${car.status === 'sold' ? 'Sold' : 'Currently reserved'}</span>`
        : `<a href="car-details.html?carId=${encodeURIComponent(car.id)}" class="compare-btn-reserve"><i class="ph ph-arrow-right ph-light"></i><span>View Details</span></a>`;

      colEl.innerHTML = `
        <div class="compare-vehicle-topbar">
          <span class="compare-vehicle-year-brand">${yearBrand}</span>
          <button type="button" class="compare-btn-remove" data-slot="${colIndex}" title="Remove vehicle from comparison" aria-label="Remove ${name} from comparison">
            <i class="ph ph-x ph-bold"></i><span>Remove</span>
          </button>
        </div>
        <div class="compare-vehicle-photo-wrap">
          <img src="${escapeHtml(img)}" alt="${name}" class="compare-vehicle-photo" onerror="this.src='assets/cars/car-innova.png'">
        </div>
        <h2 class="compare-vehicle-name" title="${name}">${name}</h2>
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
      updateSpecValue(
        `val-engine-${colIndex}`,
        car.engine ||
          (String(car.fuelLabel || '').toUpperCase() === 'DIESEL'
            ? '2.5L Turbo Diesel'
            : '1.5L Dual VVT-i'),
        'compare-val-secondary'
      );
      updateSpecValue(
        `val-trans-${colIndex}`,
        car.transmissionLabel || 'Automatic',
        'compare-val-secondary'
      );
      updateSpecValue(`val-fuel-${colIndex}`, car.fuelLabel || 'Gasoline', 'compare-val-secondary');
      updateSpecValue(
        `val-drivetrain-${colIndex}`,
        car.drivetrain || 'Front-Wheel Drive',
        'compare-val-secondary'
      );

      // 03 Cabin
      const bodyKey = String(car.bodyType || car.bodyLabel || '').toUpperCase();
      updateSpecValue(
        `val-seats-${colIndex}`,
        car.seatingCapacity ||
          (bodyKey.includes('SUV') || bodyKey.includes('MPV') || bodyKey.includes('VAN')
            ? '7–8 Seats'
            : '5 Seats'),
        'compare-val-secondary'
      );
      updateSpecValue(`val-body-${colIndex}`, car.bodyLabel || 'Sedan', 'compare-val-secondary');
      updateSpecValue(
        `val-mileage-${colIndex}`,
        car.mileageLabel || `${(car.mileageKm || 0).toLocaleString()} km`,
        'compare-val-secondary'
      );

      // 04 Atelier
      updateSpecValue(
        `val-inspect-${colIndex}`,
        car.assuranceLabel || '✓ 160-Point Certified',
        'compare-val-check'
      );
      updateSpecValue(`val-orcr-${colIndex}`, '✓ Clean LTO OR/CR', 'compare-val-check');
      updateSpecValue(`val-guarantee-${colIndex}`, '✓ 48-Hour Hold Guarantee', 'compare-val-check');
    }

    // Update Mobile Status & Controls
    const activeCars = loadedCars.filter(Boolean);
    const countEl = document.getElementById('compare-mobile-count');
    if (countEl) {
      const activeCount = Math.min(activeCars.length, 2);
      countEl.textContent = `Comparing ${activeCount} of 2 Vehicles`;
    }

    const swipeHint = document.getElementById('compare-swipe-hint');
    if (swipeHint) {
      swipeHint.style.display = 'none';
    }

    renderStickyMiniHeader();
    applyDifferencesHighlight();
  }

  function renderStickyMiniHeader() {
    const track = document.getElementById('mini-header-track');
    if (!track) return;
    track.innerHTML = loadedCars
      .map((car, idx) => {
        const colIndex = idx + 1;
        if (!car) {
          return `
          <div class="mini-vehicle-cell">
            <span style="font-size: 11px; color: #6b7280; font-family: var(--font-label);">Slot 0${colIndex} (Empty)</span>
          </div>
        `;
        }
        const img = window.KabuyoApi && window.KabuyoApi.cache
        ? window.KabuyoApi.cache.toCutoutUrl(car.primaryImage || 'assets/cars/car-innova.png')
        : car.primaryImage || 'assets/cars/car-innova.png';
        const name = `${car.brand || ''} ${car.model || ''}`.trim() || car.title || 'Vehicle';
        const price = car.priceLabel || `₱${Number(car.price || 0).toLocaleString('en-PH')}`;
        return `
        <div class="mini-vehicle-cell">
          <img src="${escapeHtml(img)}" alt="${escapeHtml(name)}" class="mini-vehicle-thumb" onerror="this.src='assets/cars/car-innova.png'">
          <div class="mini-vehicle-info">
            <span class="mini-vehicle-name" title="${escapeHtml(name)}">${escapeHtml(name)}</span>
            <span class="mini-vehicle-price">${escapeHtml(price)}</span>
          </div>
        </div>
      `;
      })
      .join('');
  }

  function initStickyMiniHeader() {
    const miniHeader = document.getElementById('compare-sticky-mini-header');
    const pinnedHeader = document.querySelector('.compare-pinned-header');
    const board = document.querySelector('.compare-board');
    if (!miniHeader || !pinnedHeader || !board) return;

    const onScroll = () => {
      const rect = pinnedHeader.getBoundingClientRect();
      if (rect.bottom < 100) {
        miniHeader.classList.add('is-visible');
      } else {
        miniHeader.classList.remove('is-visible');
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    let isSyncingFromBoard = false;
    let isSyncingFromMini = false;

    board.addEventListener(
      'scroll',
      () => {
        if (isSyncingFromMini) return;
        isSyncingFromBoard = true;
        miniHeader.scrollLeft = board.scrollLeft;
        window.requestAnimationFrame(() => {
          isSyncingFromBoard = false;
        });
      },
      { passive: true }
    );

    miniHeader.addEventListener(
      'scroll',
      () => {
        if (isSyncingFromBoard) return;
        isSyncingFromMini = true;
        board.scrollLeft = miniHeader.scrollLeft;
        window.requestAnimationFrame(() => {
          isSyncingFromMini = false;
        });
      },
      { passive: true }
    );
  }

  function initMobileControls() {
    const editBtn = document.getElementById('compare-mobile-edit-btn');
    const sheet = document.getElementById('compare-bottom-sheet');
    const backdrop = document.getElementById('compare-sheet-backdrop');
    const closeBtn = document.getElementById('sheet-close-btn');
    const doneBtn = document.getElementById('sheet-done-btn');
    const board = document.querySelector('.compare-board');
    const dots = document.querySelectorAll('#compare-swipe-dots .swipe-dot');
    const swipeHint = document.getElementById('compare-swipe-hint');

    let activeSheetSlot = 1;

    const renderSheetPicker = () => {
      const grid = document.getElementById('sheet-car-grid');
      if (!grid) return;
      const esc =
        (window.KabuyoApi && window.KabuyoApi.escapeHtml) ||
        ((v) => String(v === null || v === undefined ? '' : v));

      for (let i = 1; i <= 2; i++) {
        const tab = document.querySelector(`.sheet-slot-tab[data-slot="${i}"]`);
        const label = document.getElementById(`sheet-tab-car-${i}`);
        const car = loadedCars[i - 1];
        if (tab) {
          const isActive = i === activeSheetSlot;
          tab.classList.toggle('is-active', isActive);
          tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
        }
        if (label) {
          label.textContent = car ? car.title : 'Empty';
        }
      }

      const activeCarId = currentSlots[activeSheetSlot - 1];
      grid.innerHTML = inventoryList
        .map((car) => {
          const isSelected = Number(car.id) === Number(activeCarId);
          const takenSlot = currentSlots.findIndex((id) => Number(id) === Number(car.id));
          const isTakenElsewhere = takenSlot !== -1 && takenSlot + 1 !== activeSheetSlot;
          const badge =
            takenSlot !== -1
              ? `<span class="sheet-car-slot-badge">${isTakenElsewhere ? `In Slot 0${takenSlot + 1}` : `Slot 0${takenSlot + 1}`}</span>`
              : '';
          const iconClass = isSelected
            ? 'ph-check-circle'
            : isTakenElsewhere
              ? 'ph-prohibit'
              : 'ph-plus-circle';
          return `
            <button type="button" class="sheet-car-card${isSelected ? ' is-selected' : ''}${isTakenElsewhere ? ' is-taken' : ''}" data-car-id="${Number(car.id)}"${isTakenElsewhere ? ' disabled aria-disabled="true"' : ''}>
              <div class="sheet-car-thumb">
                <img src="${esc(window.KabuyoApi && window.KabuyoApi.cache ? window.KabuyoApi.cache.toCutoutUrl(car.primaryImage || 'assets/cars/car-innova.png') : car.primaryImage || 'assets/cars/car-innova.png')}" alt="${esc(car.title)}" loading="lazy" />
                ${badge}
              </div>
              <div class="sheet-car-meta">
                <div class="sheet-car-title">${esc(car.title)}</div>
                <div class="sheet-car-sub">${esc([car.year, car.transmissionLabel].filter(Boolean).join(' · '))}</div>
                <div class="sheet-car-price">${esc(car.priceLabel || '')}</div>
              </div>
              <span class="sheet-car-check" aria-hidden="true">
                <i class="ph ${iconClass}"></i>
              </span>
            </button>
          `;
        })
        .join('');
    };

    const maxSheetSlots = () => 2;

    const openSheet = (slot) => {
      const cap = maxSheetSlots();
      if (slot >= 1 && slot <= cap) activeSheetSlot = slot;
      if (activeSheetSlot > cap) activeSheetSlot = 1;
      renderSheetPicker();
      if (sheet && backdrop) {
        sheet.classList.add('is-open');
        backdrop.classList.add('is-open');
        document.body.style.overflow = 'hidden';
      }
    };
    window.__openCompareSheet = openSheet;

    const closeSheet = () => {
      if (sheet && backdrop) {
        sheet.classList.remove('is-open');
        backdrop.classList.remove('is-open');
        document.body.style.overflow = '';
      }
    };

    if (editBtn) editBtn.addEventListener('click', () => openSheet(1));
    if (closeBtn) closeBtn.addEventListener('click', closeSheet);
    if (doneBtn) doneBtn.addEventListener('click', closeSheet);
    if (backdrop) backdrop.addEventListener('click', closeSheet);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && sheet && sheet.classList.contains('is-open')) {
        closeSheet();
      }
    });

    document.querySelectorAll('.sheet-slot-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        activeSheetSlot = Number(tab.dataset.slot) || 1;
        renderSheetPicker();
      });
    });

    const sheetGrid = document.getElementById('sheet-car-grid');
    if (sheetGrid) {
      sheetGrid.addEventListener('click', async (e) => {
        const card = e.target.closest('.sheet-car-card');
        if (!card || card.disabled || card.classList.contains('is-taken')) return;
        const carId = Number(card.dataset.carId);
        if (!carId) return;

        const targetIdx = activeSheetSlot - 1;
        if (currentSlots.some((id, idx) => idx !== targetIdx && Number(id) === carId)) return;

        if (Number(currentSlots[targetIdx]) === carId) {
          await clearSlot(targetIdx);
        } else {
          currentSlots[targetIdx] = carId;
          syncUrlParams();
          await loadComparedCars();
          populateCarSelectors();
          const nextEmpty = currentSlots.slice(0, maxSheetSlots()).findIndex((id) => !id);
          if (nextEmpty !== -1) activeSheetSlot = nextEmpty + 1;
        }
        renderSheetPicker();
      });
    }

    document.querySelectorAll('.sheet-slot-clear-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = Number(btn.dataset.slot);
        if (slot >= 1 && slot <= 2) {
          clearSlot(slot - 1);
        }
      });
    });

    if (board && dots.length) {
      board.addEventListener(
        'scroll',
        () => {
          const scrollLeft = board.scrollLeft;
          const maxScroll = board.scrollWidth - board.clientWidth;
          const threshold = maxScroll > 0 ? maxScroll * 0.45 : 60;
          const isPage2 = scrollLeft >= threshold;

          dots.forEach((dot, idx) => {
            if ((idx === 0 && !isPage2) || (idx === 1 && isPage2)) {
              dot.classList.add('is-active');
            } else {
              dot.classList.remove('is-active');
            }
          });

          if (swipeHint) {
            if (isPage2) {
              swipeHint.textContent = '← Vehicle 1 & 2';
            } else {
              swipeHint.textContent = 'Swipe for Vehicle 3 →';
            }
          }
        },
        { passive: true }
      );
    }
  }

  function initDifferencesToggle() {
    const diffBtn = document.getElementById('compare-diff-toggle');
    if (!diffBtn) return;

    diffBtn.addEventListener('click', () => {
      isDiffActive = !isDiffActive;
      diffBtn.classList.toggle('is-active', isDiffActive);
      diffBtn.setAttribute('aria-pressed', isDiffActive ? 'true' : 'false');
      applyDifferencesHighlight();
    });
  }

  function applyDifferencesHighlight() {
    const board = document.querySelector('.compare-board');
    if (!board) return;

    board.classList.toggle('show-differences', isDiffActive);

    const isMobile = window.innerWidth <= 768;
    const activeIndices = [];
    loadedCars.forEach((c, idx) => {
      if (c && (!isMobile || idx < 2)) activeIndices.push(idx + 1);
    });

    document.querySelectorAll('.compare-spec-row').forEach((row) => {
      if (!isDiffActive || activeIndices.length < 2) {
        row.classList.remove('is-different', 'is-identical');
        return;
      }

      const values = [];
      activeIndices.forEach((colIdx) => {
        const valEl = row.querySelector(`.compare-spec-val-col:nth-child(${colIdx + 1})`);
        if (valEl) {
          values.push(valEl.textContent.trim().toLowerCase());
        }
      });

      const allSame = values.length >= 2 && values.every((v) => v === values[0]);
      if (allSame) {
        row.classList.remove('is-different');
        row.classList.add('is-identical');
      } else {
        row.classList.add('is-different');
        row.classList.remove('is-identical');
      }
    });
  }

  function clearSpecColumn(colIndex) {
    const keys = [
      'cash',
      'monthly',
      'reg',
      'engine',
      'trans',
      'fuel',
      'drivetrain',
      'seats',
      'body',
      'mileage',
      'inspect',
      'orcr',
      'guarantee',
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
    for (let i = 0; i < 2; i++) {
      const trigger = document.getElementById(`compare-slot-trigger-${i + 1}`);
      if (!trigger) continue;
      const car = loadedCars[i];
      const textEl = trigger.querySelector('.compare-slot-trigger-text');
      if (textEl) {
        textEl.textContent = car ? car.title : 'Choose vehicle…';
      }
      trigger.classList.toggle('is-filled', Boolean(car));
    }
  }
})(window);
