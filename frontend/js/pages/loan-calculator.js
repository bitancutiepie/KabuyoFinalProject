/**
 * KaBuyo — Finance Estimator & Loan Calculator
 * 1:1 Pixel Parity with Figma frame 100:1712
 */
(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', initLoanCalculator);

  let carPrice = 720000;
  let downPaymentPct = 30;
  let termMonths = 36;
  let interestRateApr = 8.5; // Fixed annual add-on rate %

  async function initLoanCalculator() {
    bindEvents();
    await parseUrlCar();
    recalculate();
  }

  async function parseUrlCar() {
    const params = new URLSearchParams(window.location.search);
    const carId = Number(params.get('carId') || params.get('id'));
    if (carId && global.KabuyoApi && global.KabuyoApi.cars) {
      try {
        const car = await global.KabuyoApi.cars.get(carId);
        if (car && car.price) {
          carPrice = Number(car.price);
          const priceInput = document.getElementById('loan-price-input');
          if (priceInput) priceInput.value = carPrice;
          const subTitle = document.getElementById('loan-selected-car-name');
          if (subTitle) subTitle.textContent = car.title;
        }
      } catch (err) {
        console.warn('Could not load specific car for loan calculator:', err);
      }
    }
  }

  function bindEvents() {
    // Price input
    const priceInput = document.getElementById('loan-price-input');
    if (priceInput) {
      priceInput.addEventListener('input', (e) => {
        const val = Number(e.target.value.replace(/\D/g, '')) || 0;
        carPrice = val;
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
          recalculate();
        }
      });
    });

    // Car preset buttons
    document.querySelectorAll('.loan-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document
          .querySelectorAll('.loan-preset-btn')
          .forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const price = Number(btn.getAttribute('data-price'));
        if (price) {
          carPrice = price;
          if (priceInput) priceInput.value = price;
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
    // Total Interest = Net Principal * (Annual Rate / 100) * (Months / 12)
    const years = termMonths / 12;
    const totalInterest = Math.round(netPrincipal * (interestRateApr / 100) * years);
    const totalPayable = netPrincipal + totalInterest;
    const monthlyAmortization = termMonths > 0 ? Math.round(totalPayable / termMonths) : 0;

    // Update DOM readouts
    setText('readout-dp-pct', `${downPaymentPct}%`);
    setText('readout-dp-amount', `(₱${downPaymentAmount.toLocaleString('en-PH')})`);
    setText('readout-net-principal', `₱${netPrincipal.toLocaleString('en-PH')}`);
    setText('readout-apr-val', `${interestRateApr.toFixed(2)}%`);
    setText('readout-monthly-main', `₱${monthlyAmortization.toLocaleString('en-PH')}`);
    setText('readout-summary-principal', `₱${netPrincipal.toLocaleString('en-PH')}`);
    setText('readout-summary-interest', `₱${totalInterest.toLocaleString('en-PH')}`);
    setText('readout-summary-total', `₱${totalPayable.toLocaleString('en-PH')}`);
    setText(
      'readout-tenure-note',
      `Over ${termMonths} months at ${interestRateApr.toFixed(2)}% p.a.`
    );
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }
})(window);
