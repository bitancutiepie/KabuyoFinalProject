/**
 * KaBuyo — Schedule Your Private Test Drive
 * 1:1 Pixel Parity with Figma frame 7849:8448
 */
(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', initTestDrivePage);

  let selectedCarId = 1; // Default Isuzu Sportivo
  let selectedDate = '';
  let selectedTime = '10:00 AM';

  async function initTestDrivePage() {
    parseCarFromUrl();
    await loadCarDetails();
    setupCalendar();
    setupTimeSlots();
    setupFormSubmission();
  }

  function parseCarFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const carId = Number(params.get('carId') || params.get('id'));
    if (carId && Number.isInteger(carId)) {
      selectedCarId = carId;
    }
  }

  async function loadCarDetails() {
    if (global.KabuyoApi && global.KabuyoApi.cars) {
      try {
        const car = await global.KabuyoApi.cars.get(selectedCarId);
        if (car) {
          setText('td-car-title', car.title);
          setText('td-val-cash', car.priceLabel || `₱${Number(car.price).toLocaleString()}`);
          const estLabel = car.monthlyEstimate
            ? `Est. ${
                global.KabuyoApi.formatPeso
                  ? global.KabuyoApi.formatPeso(car.monthlyEstimate)
                  : '₱' + Number(car.monthlyEstimate).toLocaleString('en-PH')
              }/mo`
            : 'Est. ₱14,850/mo';
          setText('td-val-finance', estLabel);
          const img = document.getElementById('td-car-img');
          if (img && car.primaryImage) {
            img.onerror = () => {
              if (!img.dataset.fb) {
                img.dataset.fb = '1';
                img.src = car.primaryImage;
              }
            };
            img.src = KabuyoApi.cache.toCutoutUrl(car.primaryImage);
          }
          const specsEl = document.getElementById('td-car-specs');
          if (specsEl) {
            specsEl.textContent = `${car.transmissionLabel || 'Manual'} • ${car.fuelLabel || 'Diesel'} • ${car.mileageLabel || '42,000 KM'}`;
          }
        }
      } catch (err) {
        console.warn('Could not load specific car for test drive:', err);
      }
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
        notes: notes || 'Figma 1:1 Concierge Trial Booking',
      };

      const submitBtn = document.getElementById('td-submit-btn');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Allocating Atelier Specialist…';
      }

      try {
        if (global.KabuyoApi && global.KabuyoApi.testDrives) {
          const res = await global.KabuyoApi.testDrives.create(payload);
          const ref = res && res.testDrive ? res.testDrive.ref : 'TD-' + Date.now();
          window.location.href = `booking-confirmation.html?ref=${encodeURIComponent(ref)}&carId=${selectedCarId}&date=${encodeURIComponent(selectedDate)}&time=${encodeURIComponent(selectedTime)}`;
        } else {
          // Fallback simulation
          window.location.href = `booking-confirmation.html?ref=TD-MOCK-${Date.now()}&carId=${selectedCarId}`;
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
