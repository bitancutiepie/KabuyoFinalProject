import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { useBodyClass } from '../hooks/useBodyClass';
import { Car } from '../types';

export const LoanCalculatorPage: React.FC = () => {
  useBodyClass('loan-page-body');
  const [price, setPrice] = useState(720000);
  const [dpPct, setDpPct] = useState(30);
  const [termMonths, setTermMonths] = useState(36);
  const [annualRate, setAnnualRate] = useState(6.5);

  // Fetch cars for presets
  const { data: carsData } = useQuery({
    queryKey: ['loan-calc-cars'],
    queryFn: () => api.cars.list({ limit: 4 }),
  });
  const cars: Car[] = carsData?.items || [];

  // Amortization math
  const dpAmount = Math.round(price * (dpPct / 100));
  const principal = Math.max(0, price - dpAmount);
  const totalInterest = principal * (annualRate / 100) * (termMonths / 12);
  const monthlyPayment = termMonths > 0 ? Math.round((principal + totalInterest) / termMonths) : 0;
  const totalPayment = principal + totalInterest;

  return (
    <div className="loan-page-body" style={{ minHeight: '100vh', paddingBottom: '80px' }}>
      {/* Hero & Page Titles (Figma 100:1717) */}
      <section className="loan-hero">
        <div className="loan-hero-titles">
          <h1 className="loan-hero-heading">FINANCE ESTIMATOR &amp; LOAN CALCULATOR</h1>
          <p className="loan-hero-subtitle">
            Calculate your tailored monthly amortization across verified partner banks (BDO, BPI, Security Bank,
            EastWest) with transparent interest terms and zero hidden appraisal fees.
          </p>
          <div className="loan-assurance-tag">
            <div className="loan-assurance-icon">
              <span className="material-symbols-outlined">verified_user</span>
            </div>
            <div className="loan-assurance-texts">
              <span className="loan-assurance-eyebrow">ACCREDITATION</span>
              <span className="loan-assurance-title">BSP-Regulated Rates</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Calculator Bento Grid (Figma 100:1747) */}
      <main className="loan-bento-container">
        <div className="loan-bento-grid">
          {/* LEFT SIDE: Glass Form Controller */}
          <div className="loan-glass-card">
            {/* 1. Car Selector Preset */}
            <div>
              <div className="loan-section-header">
                <h2 className="loan-label-title">SELECT VERIFIED INVENTORY VEHICLE</h2>
                <span className="loan-label-sub" id="loan-selected-car-name">
                  {cars.find((c) => Number(c.price) === price)?.title || 'Custom Amount'}
                </span>
              </div>
              <div className="loan-car-presets">
                {cars.slice(0, 3).map((car) => {
                  const carPrice = Number(car.price) || 0;
                  const isActive = carPrice === price;
                  return (
                    <button
                      key={car.id}
                      type="button"
                      className={`loan-preset-btn ${isActive ? 'is-active' : ''}`}
                      onClick={() => setPrice(carPrice)}
                      style={{ cursor: 'pointer' }}
                    >
                      <span className="loan-preset-badge">{car.bodyLabel || 'FLEET'}</span>
                      <div>
                        <p className="loan-preset-car-name">{car.title}</p>
                        <p className="loan-preset-price">₱{carPrice.toLocaleString('en-PH')}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Vehicle Price Input & Presets */}
            <div style={{ marginTop: '24px' }}>
              <div className="loan-section-header">
                <h2 className="loan-label-title">VEHICLE CASH VALUATION (PHP)</h2>
              </div>
              <div className="loan-input-row">
                <span className="loan-currency-prefix">₱</span>
                <input
                  type="number"
                  id="loan-price-input"
                  className="loan-text-input"
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value) || 0)}
                  aria-label="Vehicle Price"
                />
              </div>
              <div className="loan-chips-wrap">
                <span className="loan-chip-label">PRESETS:</span>
                {[500000, 720000, 1000000, 1500000, 2000000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`loan-chip-btn ${price === preset ? 'is-active' : ''}`}
                    onClick={() => setPrice(preset)}
                    style={{ cursor: 'pointer' }}
                  >
                    ₱{(preset / 1000).toFixed(0)}K
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Down Payment Slider & Controls */}
            <div className="loan-slider-box" style={{ marginTop: '24px' }}>
              <div className="loan-section-header">
                <h2 className="loan-label-title">DOWN PAYMENT CONTRIBUTION</h2>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'baseline' }}>
                  <span id="readout-dp-pct" style={{ fontFamily: "'Lexend', sans-serif", fontWeight: 700, fontSize: '20px', color: '#e3e2e5' }}>
                    {dpPct}%
                  </span>
                  <span id="readout-dp-amount" style={{ fontSize: '15px', color: '#c4c7c8' }}>
                    (₱{dpAmount.toLocaleString('en-PH')})
                  </span>
                </div>
              </div>
              <input
                type="range"
                id="loan-dp-slider"
                className="loan-range-slider"
                min="10"
                max="60"
                step="5"
                value={dpPct}
                onChange={(e) => setDpPct(Number(e.target.value))}
                aria-label="Down Payment Percentage"
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {[10, 20, 30, 40, 50].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      className={`loan-chip-btn loan-dp-btn ${dpPct === pct ? 'is-active' : ''}`}
                      onClick={() => setDpPct(pct)}
                      style={{ cursor: 'pointer' }}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'baseline' }}>
                  <span style={{ fontFamily: "'Lexend', sans-serif", fontSize: '11px', color: '#c4c7c8', textTransform: 'uppercase' }}>
                    NET LOAN PRINCIPAL:
                  </span>
                  <span
                    id="readout-net-principal"
                    style={{ fontFamily: "'Lexend', sans-serif", fontWeight: 600, fontSize: '16px', color: '#ffffff' }}
                  >
                    ₱{principal.toLocaleString('en-PH')}
                  </span>
                </div>
              </div>
            </div>

            {/* 4. Term Horizon */}
            <div style={{ marginTop: '24px' }}>
              <div className="loan-section-header">
                <h2 className="loan-label-title">LOAN HORIZON / TERM DURATION</h2>
                <span style={{ fontFamily: "'Lexend', sans-serif", fontWeight: 700, fontSize: '18px', color: '#fff' }}>
                  {termMonths} Months ({termMonths / 12} Yrs)
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                {[12, 24, 36, 48, 60].map((months) => (
                  <button
                    key={months}
                    type="button"
                    className={`loan-chip-btn ${termMonths === months ? 'is-active' : ''}`}
                    onClick={() => setTermMonths(months)}
                    style={{ flex: 1, padding: '10px 0', cursor: 'pointer' }}
                  >
                    {months} Mo
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT SIDE: Breakdown Card */}
          <div
            className="loan-glass-card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              background: 'linear-gradient(145deg, rgba(255,255,255,0.08) 0%, rgba(18,20,24,0.95) 100%)',
            }}
          >
            <div>
              <span className="summary-kicker">MONTHLY AMORTIZATION BREAKDOWN</span>
              <div style={{ marginTop: '16px', marginBottom: '24px' }}>
                <div style={{ fontSize: '12px', color: '#9ca3af' }}>Estimated monthly payment</div>
                <div style={{ fontFamily: 'var(--font-heading)', fontSize: '38px', fontWeight: 700, color: '#fff' }}>
                  ₱{monthlyPayment.toLocaleString('en-PH')}
                  <span style={{ fontSize: '16px', fontWeight: 400, color: '#9ca3af' }}> / month</span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                  <span style={{ color: '#9ca3af' }}>Vehicle Valuation:</span>
                  <strong style={{ color: '#fff' }}>₱{price.toLocaleString('en-PH')}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                  <span style={{ color: '#9ca3af' }}>Down Payment ({dpPct}%):</span>
                  <strong style={{ color: '#fff' }}>- ₱{dpAmount.toLocaleString('en-PH')}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                  <span style={{ color: '#9ca3af' }}>Financed Principal:</span>
                  <strong style={{ color: '#fff' }}>₱{principal.toLocaleString('en-PH')}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                  <span style={{ color: '#9ca3af' }}>Annual Add-On Interest ({annualRate}%):</span>
                  <strong style={{ color: '#f59e0b' }}>+ ₱{Math.round(totalInterest).toLocaleString('en-PH')}</strong>
                </div>
                <div style={{ height: '1px', background: 'rgba(255,255,255,0.08)', margin: '4px 0' }}></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                  <span style={{ color: '#fff', fontWeight: 600 }}>Total Loan Payout:</span>
                  <strong style={{ color: '#fff', fontSize: '16px' }}>₱{Math.round(totalPayment).toLocaleString('en-PH')}</strong>
                </div>
              </div>
            </div>

            <div style={{ marginTop: '32px' }}>
              <Link
                to="/cars"
                className="btn-auth-white"
                style={{
                  display: 'block',
                  textAlign: 'center',
                  padding: '14px 20px',
                  textDecoration: 'none',
                  fontWeight: 600,
                  fontSize: '13px',
                }}
              >
                Find Vehicles Within This Budget &rarr;
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
