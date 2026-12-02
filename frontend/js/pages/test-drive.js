/**
 * KaBuyo — Schedule Your Private Test Drive
 * 1:1 Pixel Parity with Figma frame 7849:8448
 */
(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', initTestDrivePage);

  let selectedCarId = null;
  let inventoryCars = [];
  let selectedDate = '';
  let selectedTime = '10:00 AM';

  async function initTestDrivePage() {
    parseCarFromUrl();
    await loadInventoryAndSelectedCar();
    setupCalendar();
    setupTimeSlots();
    setupFormSubmission();
  }

  function parseCarFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const carId = Number(params.get('carId') || params.get('id'));
    if (carId && Number.isInteger(carId) && carId > 0) {
      selectedCarId = carId;
    }
  }

  function computeAddOnMonthly(price, dpPct = 30, months = 36, ratePct = 8.5) {
    const cleanPrice = Number(price) || 0;
    if (cleanPrice <= 0 || months <= 0) return 0;
    const downPayment = Math.round(cleanPrice * (dpPct / 100));
    const principal = Math.max(0, cleanPrice - downPayment);
    const totalInterest = Math.round(principal * (ratePct / 100) * (months / 12));
    return Math.round((principal + totalInterest) / months);
  }

  function syncUrlCarId(carId) {
    if (!carId || !window.history || !window.history.replaceState) return;
    const url = new URL(window.location.href);
    url.searchParams.set('carId', String(carId));
    url.searchParams.delete('id');
    window.history.replaceState({}, '', url.toString());
  }

  function renderSelectedCar(car) {
    if (!car) return;
    selectedCarId = Number(car.id);
    setText('td-car-title', car.title || `${car.year || ''} ${car.brand || ''} ${car.model || ''}`.trim());
    setText('td-val-cash', car.priceLabel || `₱${Number(car.price || 0).toLocaleString('en-PH')}`);

    const monthly = computeAddOnMonthly(car.price);
    const estLabel = monthly > 0
      ? `Est. ${
          global.KabuyoApi && global.KabuyoApi.formatPeso
            ? global.KabuyoApi.formatPeso(monthly)
            : '₱' + monthly.toLocaleString('en-PH')
        }/mo`
      : '—';
    setText('td-val-finance', estLabel);

    const img = document.getElementById('td-car-img');
    const rawImg = car.primaryImage || car.image || 'assets/cars/car-innova.png';
    if (img) {
      img.dataset.fb = '';
      img.onerror = () => {
        if (!img.dataset.fb) {
          img.dataset.fb = '1';
          img.src = rawImg;
        }
      };
      img.src =
        global.KabuyoApi && global.KabuyoApi.cache && global.KabuyoApi.cache.toCutoutUrl
          ? global.KabuyoApi.cache.toCutoutUrl(rawImg)
          : rawImg;
      img.alt = car.title || 'Selected Test Drive Car';
    }

    const specsEl = document.getElementById('td-car-specs');
    if (specsEl) {
      specsEl.textContent = `${car.transmissionLabel || 'Automatic'} • ${car.fuelLabel || 'Diesel'} • ${car.mileageLabel || 'Verified KM'}`;
    }

    const select = document.getElementById('td-car-select');
    if (select) {
      select.value = String(selectedCarId);
    }

    syncUrlCarId(selectedCarId);
  }

  function populateCarSelector(cars, activeId) {
    const select = document.getElementById('td-car-select');
    if (!select) return;
    select.innerHTML = '';

    cars.forEach((car) => {
      const opt = document.createElement('option');
      opt.value = String(car.id);
      const title = car.title || `${car.year || ''} ${car.brand || ''} ${car.model || ''}`.trim();
      const priceStr = Number(car.price || 0).toLocaleString('en-PH');
      opt.textContent = `${title} — ₱${priceStr}`;
      select.appendChild(opt);
    });

    if (activeId) {
      select.value = String(activeId);
    }

    if (!select.dataset.bound) {
      select.dataset.bound = '1';
      select.addEventListener('change', async (e) => {
        const nextId = Number(e.target.value);
        if (!nextId) return;
        const found = inventoryCars.find((c) => Number(c.id) === nextId);
        if (found) {
          renderSelectedCar(found);
          return;
        }
        if (global.KabuyoApi && global.KabuyoApi.cars) {
          try {
            const fresh = await global.KabuyoApi.cars.get(nextId);
            if (fresh) {
              inventoryCars.push(fresh);
              renderSelectedCar(fresh);
            }
          } catch (err) {
            console.warn('Could not load selected car for test drive:', err);
          }
        }
      });
    }
  }

  async function loadInventoryAndSelectedCar() {
    if (!global.KabuyoApi || !global.KabuyoApi.cars) return;

    try {
      const res = await global.KabuyoApi.cars.list({ limit: 100 });
      const rawList = Array.isArray(res) ? res : res && Array.isArray(res.items) ? res.items : [];
      inventoryCars = rawList.filter((c) => !c.status || c.status === 'available');
      if (inventoryCars.length === 0) inventoryCars = rawList;
    } catch (err) {
      console.warn('Could not load inventory cars for test drive:', err);
    }

    let activeCar = null;
    if (selectedCarId) {
      activeCar = inventoryCars.find((c) => Number(c.id) === selectedCarId) || null;
      if (!activeCar) {
        try {
          const single = await global.KabuyoApi.cars.get(selectedCarId);
          if (single && single.id) {
            inventoryCars.unshift(single);
            activeCar = single;
          }
        } catch (err) {
          console.warn('Could not load requested car for test drive:', err);
        }
      }
    }

    if (!activeCar && inventoryCars.length > 0) {
      activeCar = inventoryCars[0];
    }

    populateCarSelector(inventoryCars, activeCar ? activeCar.id : null);
    if (activeCar) {
      renderSelectedCar(activeCar);
    }
  }

  function setupCalendar() {
    const grid = document.getElementById('td-calendar-grid');
    if (!grid) return;

    grid.innerHTML = '';
    const today = new Date();
    // Generate next 21 days
    for (let i = 1; i <= 21; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);

      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const dayNum = String(d.getDate()).padStart(2, '0');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'td-cal-day-btn';
      btn.textContent = dayNum;
      btn.setAttribute('data-date', iso);

      if (i === 1) {
        btn.classList.add('is-selected');
        selectedDate = iso;
        setText('td-chosen-date-label', iso);
      }

      btn.addEventListener('click', () => {
        document
          .querySelectorAll('.td-cal-day-btn')
          .forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        selectedDate = iso;
        setText('td-chosen-date-label', iso);
      });

      grid.appendChild(btn);
    }
  }

  function setupTimeSlots() {
    document.querySelectorAll('.td-slot-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.td-slot-btn').forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        selectedTime = btn.getAttribute('data-time') || btn.textContent.trim();
      });
    });
  }

  function setupFormSubmission() {
    const form = document.getElementById('td-booking-form');
    if (!form) return;

    const demoTdBtn = document.getElementById('btn-demo-td');
    if (demoTdBtn) {
      demoTdBtn.addEventListener('click', () => {
        const nameEl = document.getElementById('td-input-name');
        const emailEl = document.getElementById('td-input-email');
        const phoneEl = document.getElementById('td-input-phone');
        const notesEl = document.getElementById('td-input-notes');
        if (nameEl) nameEl.value = 'Demo Buyer';
        if (emailEl) emailEl.value = 'buyer@kabuyo.ph';
        if (phoneEl) phoneEl.value = '0917 555 0199';
        if (notesEl) notesEl.value = 'Inspecting suspension, engine idle, and interior condition.';
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errorBox = document.getElementById('td-form-error');
      if (errorBox) errorBox.textContent = '';

      const name = document.getElementById('td-input-name')?.value?.trim();
      const email = document.getElementById('td-input-email')?.value?.trim();
      const phone = document.getElementById('td-input-phone')?.value?.trim();
      const notes = document.getElementById('td-input-notes')?.value?.trim();

      if (!name || !email || !phone) {
        if (errorBox) errorBox.textContent = 'Please complete all required driver details.';
        return;
      }

      const payload = {
        name,
        email,
        phone,
        carId: selectedCarId,
        preferredDate: selectedDate,
        preferredTime: selectedTime,
        location: 'Batangas Flagship Pavilion',
        notes: notes || 'Concierge Trial Booking',
      };

      const submitBtn = document.getElementById('td-submit-btn');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Allocating Atelier Specialist…';
      }

      try {
        if (global.KabuyoApi && global.KabuyoApi.testDrives) {
          const res = await global.KabuyoApi.testDrives.create(payload);
          const td = res && res.testDrive ? res.testDrive : {};
          const ref = td.ref || 'TD-' + Date.now();
          const bookedCarId = td.carId || selectedCarId || '';
          window.location.href = `booking-confirmation.html?ref=${encodeURIComponent(ref)}&carId=${encodeURIComponent(bookedCarId)}&date=${encodeURIComponent(selectedDate)}&time=${encodeURIComponent(selectedTime)}`;
        } else {
          window.location.href = `booking-confirmation.html?ref=TD-MOCK-${Date.now()}&carId=${encodeURIComponent(selectedCarId || '')}`;
        }
      } catch (err) {
        console.error('Test drive booking error:', err);
        if (errorBox) {
          errorBox.textContent = err.message || 'Unable to submit booking. Please try again.';
        }
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Confirm Concierge Trial';
        }
      }
    });
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }
})(window);
