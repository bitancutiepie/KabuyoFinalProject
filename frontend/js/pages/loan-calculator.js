/**
 * KaBuyo — Finance Estimator & Loan Calculator
 */
(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', initLoanCalculator);

  let carPrice = 720000;
  let downPaymentPct = 30;
  let termMonths = 36;
  let interestRateApr = 8.5; // Fixed yearly add-on rate %
  let selectedCarId = null;
  let inventoryCars = [];

  async function initLoanCalculator() {
    bindEvents();
    await loadInventoryAndUrlCar();
    recalculate();
  }

  async function loadInventoryAndUrlCar() {
    const params = new URLSearchParams(window.location.search);
    const requestedId = Number(params.get('carId') || params.get('id')) || null;
    const paramDp = Number(params.get('dp'));
    const paramTerm = Number(params.get('term'));
    const paramRate = Number(params.get('rate'));

    if (paramDp >= 10 && paramDp <= 60) {
      downPaymentPct = paramDp;
      const dpSlider = document.getElementById('loan-dp-slider');
      if (dpSlider) dpSlider.value = downPaymentPct;
    }
    if ([12, 24, 36, 48, 60].includes(paramTerm)) {
      termMonths = paramTerm;
      document.querySelectorAll('.loan-term-btn').forEach((btn) => {
        btn.classList.toggle('is-active', Number(btn.getAttribute('data-months')) === termMonths);
      });
    }
    if (paramRate >= 5 && paramRate <= 12) {
      interestRateApr = Math.min(12, Math.max(6.5, paramRate));
      const rateSlider = document.getElementById('loan-rate-slider');
      if (rateSlider) rateSlider.value = interestRateApr;
    }

    if (global.KabuyoApi && global.KabuyoApi.cars) {
      try {
        const res = await global.KabuyoApi.cars.list({ limit: 100 });
        const rawList = Array.isArray(res) ? res : (res && Array.isArray(res.items) ? res.items : []);
        inventoryCars = rawList.filter((c) => !c.status || c.status === 'available');
        if (inventoryCars.length === 0) inventoryCars = rawList;
      } catch (err) {
        console.warn('Could not load inventory cars for loan calculator:', err);
      }

      if (requestedId) {
        const inList = inventoryCars.find((c) => Number(c.id) === requestedId);
        if (!inList) {
          try {
            const single = await global.KabuyoApi.cars.get(requestedId);
            if (single && single.id) inventoryCars.unshift(single);
          } catch (err) {
            console.warn('Could not load specific car for loan calculator:', err);
          }
        }
      }
    }

    let initialCar = null;
    if (requestedId) {
      initialCar = inventoryCars.find((c) => Number(c.id) === requestedId) || null;
    }
    if (!initialCar && inventoryCars.length > 0) {
      initialCar = inventoryCars[0];
    }

    populateCarSelect(inventoryCars, initialCar ? initialCar.id : null);
    renderPresetCards(inventoryCars, initialCar);

    if (initialCar) {
      selectCar(initialCar);
    } else {
      setText('loan-selected-car-name', 'Custom Amount');
      updateApplyLink();
    }
  }

  function populateCarSelect(cars, activeId) {
    const select = document.getElementById('loan-car-select');
    if (!select) return;
    select.innerHTML = '';

    const customOpt = document.createElement('option');
    customOpt.value = '';
    customOpt.textContent = 'Custom Amount (Enter price below)';
    select.appendChild(customOpt);

    cars.forEach((car) => {
      const opt = document.createElement('option');
      opt.value = String(car.id);
      const priceStr = Number(car.price || 0).toLocaleString('en-PH');
      opt.textContent = `${car.title || `${car.year || ''} ${car.brand || car.make || ''} ${car.model || ''}`.trim()} — ₱${priceStr}`;
      select.appendChild(opt);
    });

    if (activeId) {
      select.value = String(activeId);
    }
  }

  function renderPresetCards(cars, activeCar) {
    const container = document.getElementById('loan-car-presets');
    if (!container) return;
    container.innerHTML = '';

    const picks = [];
    if (activeCar) picks.push(activeCar);
    for (const c of cars) {
      if (picks.length >= 3) break;
      if (!activeCar || Number(c.id) !== Number(activeCar.id)) {
        picks.push(c);
      }
    }

    picks.forEach((car) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'loan-preset-btn';
      if (activeCar && Number(car.id) === Number(activeCar.id)) {
        btn.classList.add('is-active');
      }
      btn.setAttribute('data-car-id', String(car.id));
      btn.setAttribute('data-price', String(car.price || 0));

      const badge = document.createElement('span');
      badge.className = 'loan-preset-badge';
      badge.textContent = (car.bodyType || car.fuelType || 'VERIFIED').toUpperCase();

      const info = document.createElement('div');
      const nameEl = document.createElement('p');
      nameEl.className = 'loan-preset-car-name';
      nameEl.textContent = car.title || `${car.year || ''} ${car.brand || car.make || ''} ${car.model || ''}`.trim();

      const priceEl = document.createElement('p');
      priceEl.className = 'loan-preset-price';
      priceEl.textContent = `₱${Number(car.price || 0).toLocaleString('en-PH')}`;

      info.appendChild(nameEl);
      info.appendChild(priceEl);
      btn.appendChild(badge);
      btn.appendChild(info);

      btn.addEventListener('click', () => {
        selectCar(car);
        recalculate();
      });

      container.appendChild(btn);
    });
  }

  function selectCar(car) {
    selectedCarId = car ? Number(car.id) : null;
    if (car && car.price) {
      carPrice = Number(car.price);
      const priceInput = document.getElementById('loan-price-input');
      if (priceInput) priceInput.value = carPrice;
    }

    const title = car
      ? car.title || `${car.year || ''} ${car.brand || car.make || ''} ${car.model || ''}`.trim()
      : 'Custom Amount';
    setText('loan-selected-car-name', title);

    const select = document.getElementById('loan-car-select');
    if (select) select.value = selectedCarId ? String(selectedCarId) : '';

    document.querySelectorAll('.loan-preset-btn').forEach((btn) => {
      const btnId = Number(btn.getAttribute('data-car-id'));
      btn.classList.toggle('is-active', Boolean(selectedCarId && btnId === selectedCarId));
    });

    updateApplyLink();
  }

  function syncUrlState() {
    if (!window.history || !window.history.replaceState) return;
    const url = new URL(window.location.href);
    if (selectedCarId) {
      url.searchParams.set('carId', String(selectedCarId));
    } else {
      url.searchParams.delete('carId');
    }
    url.searchParams.delete('id');
    url.searchParams.set('dp', String(downPaymentPct));
    url.searchParams.set('term', String(termMonths));
    url.searchParams.set('rate', String(interestRateApr));
    window.history.replaceState({}, '', url.toString());
  }

  function updateApplyLink() {
    const applyBtn = document.getElementById('loan-apply-btn');
    if (applyBtn) {
      applyBtn.href = selectedCarId
        ? `reserve.html?carId=${encodeURIComponent(selectedCarId)}`
        : 'reserve.html';
    }
    document.querySelectorAll('a[href^="test-drive.html"]').forEach((link) => {
      link.href = selectedCarId
        ? `test-drive.html?carId=${encodeURIComponent(selectedCarId)}`
        : 'test-drive.html';
    });
  }

  function bindEvents() {
    const carSelect = document.getElementById('loan-car-select');
    if (carSelect) {
      carSelect.addEventListener('change', (e) => {
        const id = Number(e.target.value);
        if (!id) {
          selectCar(null);
        } else {
          const found = inventoryCars.find((c) => Number(c.id) === id) || null;
          if (found) {
            renderPresetCards(inventoryCars, found);
            selectCar(found);
          }
        }
        recalculate();
      });
    }

    // Price input
    const priceInput = document.getElementById('loan-price-input');
    if (priceInput) {
      priceInput.addEventListener('input', (e) => {
        const val = Number(e.target.value.replace(/\D/g, '')) || 0;
        carPrice = val;
        selectedCarId = null;
        setText('loan-selected-car-name', 'Custom Amount');
        if (carSelect) carSelect.value = '';
        document.querySelectorAll('.loan-preset-btn').forEach((b) => b.classList.remove('is-active'));
        updateApplyLink();
        recalculate();
      });
    }

    // Price preset chips
    document.querySelectorAll('.loan-chip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const amount = Number(btn.getAttribute('data-price'));
        if (amount) {
          carPrice = amount;
          if (priceInput) priceInput.value = amount;
          selectedCarId = null;
          setText('loan-selected-car-name', 'Custom Amount');
          if (carSelect) carSelect.value = '';
          document.querySelectorAll('.loan-preset-btn').forEach((b) => b.classList.remove('is-active'));
          updateApplyLink();
          recalculate();
        }
      });
    });

    // Down payment slider & buttons
    const dpSlider = document.getElementById('loan-dp-slider');
    if (dpSlider) {
      dpSlider.addEventListener('input', (e) => {
        downPaymentPct = Number(e.target.value);
        recalculate();
      });
    }

    document.querySelectorAll('.loan-dp-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        downPaymentPct = Number(btn.getAttribute('data-pct'));
        if (dpSlider) dpSlider.value = downPaymentPct;
        recalculate();
      });
    });

    // Term buttons
    document.querySelectorAll('.loan-term-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.loan-term-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        termMonths = Number(btn.getAttribute('data-months'));
        recalculate();
      });
    });

    // Interest rate slider
    const rateSlider = document.getElementById('loan-rate-slider');
    if (rateSlider) {
      rateSlider.addEventListener('input', (e) => {
        interestRateApr = Number(e.target.value);
        recalculate();
      });
    }
  }

  function recalculate() {
    const downPaymentAmount = Math.round(carPrice * (downPaymentPct / 100));
    const netPrincipal = Math.max(0, carPrice - downPaymentAmount);

    // Philippine auto loan add-on calculation:
    // Total Interest = Amount to Borrow * (Yearly Rate / 100) * (Months / 12)
    const years = termMonths / 12;
    const totalInterest = Math.round(netPrincipal * (interestRateApr / 100) * years);
    const totalPayable = netPrincipal + totalInterest;
    const monthlyPayment = termMonths > 0 ? Math.round(totalPayable / termMonths) : 0;

    // Update DOM readouts
    setText('readout-dp-pct', `${downPaymentPct}%`);
    setText('readout-dp-amount', `(₱${downPaymentAmount.toLocaleString('en-PH')})`);
    setText('readout-net-principal', `₱${netPrincipal.toLocaleString('en-PH')}`);
    setText('readout-apr-val', `${interestRateApr.toFixed(2)}%`);
    setText('readout-monthly-main', `₱${monthlyPayment.toLocaleString('en-PH')}`);
    setText('readout-summary-principal', `₱${netPrincipal.toLocaleString('en-PH')}`);
    setText('readout-summary-interest', `₱${totalInterest.toLocaleString('en-PH')}`);
    setText('readout-summary-total', `₱${totalPayable.toLocaleString('en-PH')}`);
    setText(
      'readout-tenure-note',
      `Over ${termMonths} months at ${interestRateApr.toFixed(2)}% per year`
    );

    document.querySelectorAll('.loan-dp-btn').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.getAttribute('data-pct')) === downPaymentPct);
    });
    syncUrlState();
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }
})(window);
