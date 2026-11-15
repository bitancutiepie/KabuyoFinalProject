import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { useCompare } from '../context/CompareContext';
import { useBodyClass } from '../hooks/useBodyClass';
import { Car } from '../types';

export const ComparePage: React.FC = () => {
  useBodyClass('compare-page-body');
  const { selectedIds, addCar, removeCar, clearCompare } = useCompare();
  const [searchParams] = useSearchParams();

  // If query params passed like ?ids=1,2,3
  const urlIds = searchParams.get('ids')?.split(',').map(Number).filter(Boolean) || [];
  const effectiveIds = selectedIds.length > 0 ? selectedIds : urlIds.length > 0 ? urlIds : [1, 4];

  // Fetch all cars for dropdown selection
  const { data: allCarsData } = useQuery({
    queryKey: ['all-cars-compare-list'],
    queryFn: () => api.cars.list({ limit: 50 }),
  });
  const allCars: Car[] = allCarsData?.items || [];

  // Fetch cars being compared
  const { data: compareData, isLoading } = useQuery({
    queryKey: ['compare-cars', effectiveIds],
    queryFn: () => api.cars.compare(effectiveIds),
    enabled: effectiveIds.length > 0,
  });

  const comparedCars: Car[] = compareData?.items || [];

  // Accordion state
  const [openGroups, setOpenGroups] = useState({
    valuation: true,
    mechanical: true,
    dimensions: true,
    provenance: true,
  });

  const toggleGroup = (key: keyof typeof openGroups) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev [key] }));
  };

  const handleSelectCar = (index: number, carId: number) => {
    if (!carId) return;
    const current = [...effectiveIds];
    current[index] = carId;
    // update compare context
    clearCompare();
    current.forEach((id) => addCar(id));
  };

  return (
    <div className="compare-page-body" style={{ minHeight: '100vh', paddingBottom: '80px' }}>
      {/* Hero Section (Figma 8032:43) */}
      <section className="compare-hero">
        <h1 className="compare-hero-title">COMPARE VEHICLES</h1>
        <p className="compare-hero-subtitle">Compare verified specs, pricing, and diagnostics side-by-side.</p>
      </section>

      {/* Master Comparison Table Card (Figma 8032:48) */}
      <main className="compare-board-container">
        <div className="compare-board">
          {/* Pinned Vehicle Header (Figma 8032:50) */}
          <div className="compare-pinned-header">
            <div
              className="compare-pinned-grid"
              style={{
                gridTemplateColumns: `260px repeat(${Math.max(1, comparedCars.length)}, 1fr)`,
              }}
            >
              {/* Left Summary Column */}
              <div className="compare-shortlist-col">
                <span className="compare-shortlist-label">YOUR SHORTLIST</span>
                <div className="compare-selector-wrap">
                  {[0, 1, 2].slice(0, Math.max(2, comparedCars.length)).map((slotIdx) => (
                    <select
                      key={slotIdx}
                      value={comparedCars[slotIdx]?.id || ''}
                      onChange={(e) => handleSelectCar(slotIdx, Number(e.target.value))}
                      className="compare-select-dropdown"
                      style={{ marginTop: slotIdx > 0 ? '8px' : '0' }}
                      aria-label={`Select Car ${slotIdx + 1}`}
                    >
                      <option value="">-- Choose Vehicle --</option>
                      {allCars.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.year} {c.brand} {c.model}
                        </option>
                      ))}
                    </select>
                  ))}
                  {comparedCars.length > 0 && (
                    <button
                      type="button"
                      onClick={clearCompare}
                      style={{
                        marginTop: '12px',
                        background: 'transparent',
                        border: 'none',
                        color: '#9ca3af',
                        fontSize: '11px',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      &times; Clear comparison
                    </button>
                  )}
                </div>
              </div>

              {/* Vehicle Columns */}
              {comparedCars.map((car) => {
                const isReserved = car.status === 'reserved';
                const isSold = car.status === 'sold';
                return (
                  <div key={car.id} className="compare-vehicle-col">
                    <div className="compare-vehicle-photo-wrap">
                      <img
                        src={car.primaryImage || '/assets/car-innova.png'}
                        alt={car.title}
                        className="compare-vehicle-photo"
                      />
                    </div>
                    <p className="compare-vehicle-year-brand">
                      {car.year} &middot; {car.brand.toUpperCase()}
                    </p>
                    <h2 className="compare-vehicle-name">{car.model}</h2>
                    <p className="compare-vehicle-price">
                      {car.priceLabel || `₱${Number(car.price).toLocaleString('en-PH')}`}
                    </p>
                    {isSold ? (
                      <span className="compare-btn-waitlist">Vehicle Sold</span>
                    ) : isReserved ? (
                      <span className="compare-btn-waitlist">Currently reserved</span>
                    ) : (
                      <Link
                        to={`/reserve?carId=${car.id}`}
                        className="compare-btn-reserve"
                        style={{ textDecoration: 'none' }}
                      >
                        <i className="ph ph-calendar-check ph-light"></i>
                        <span>Reserve this car</span>
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Accordion Specifications */}
          <div className="compare-specs-scroll">
            {/* 01 Core Valuation */}
            <div className="compare-accordion-group" id="group-core-valuation">
              <button
                type="button"
                className="compare-accordion-header"
                aria-expanded={openGroups.valuation}
                onClick={() => toggleGroup('valuation')}
              >
                <div className="compare-accordion-title-wrap">
                  <span className="compare-accordion-num">01</span>
                  <span className="compare-accordion-label">Core Valuation</span>
                </div>
                <span className="compare-accordion-icon">{openGroups.valuation ? '−' : '+'}</span>
              </button>
              {openGroups.valuation && (
                <div className="compare-accordion-content">
                  <div
                    className="compare-spec-row"
                    style={{ gridTemplateColumns: `260px repeat(${comparedCars.length}, 1fr)` }}
                  >
                    <div className="compare-spec-label-col">
                      <span className="compare-spec-label">Cash price</span>
                    </div>
                    {comparedCars.map((c) => (
                      <div key={c.id} className="compare-spec-val-col">
                        <span className="compare-val-primary">
                          {c.priceLabel || `₱${Number(c.price).toLocaleString('en-PH')}`}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div
                    className="compare-spec-row"
                    style={{ gridTemplateColumns: `260px repeat(${comparedCars.length}, 1fr)` }}
                  >
                    <div className="compare-spec-label-col">
                      <span className="compare-spec-label">2% Hold deposit</span>
                    </div>
                    {comparedCars.map((c) => (
                      <div key={c.id} className="compare-spec-val-col">
                        <span className="compare-val-secondary">
                          ₱{Math.round(Number(c.price || 0) * 0.02).toLocaleString('en-PH')}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div
                    className="compare-spec-row"
                    style={{ gridTemplateColumns: `260px repeat(${comparedCars.length}, 1fr)` }}
                  >
                    <div className="compare-spec-label-col">
                      <span className="compare-spec-label">Est. monthly financing</span>
                    </div>
                    {comparedCars.map((c) => (
                      <div key={c.id} className="compare-spec-val-col">
                        <span className="compare-val-secondary">
                          Est. ₱{Math.round(Number(c.price || 0) * 0.025).toLocaleString('en-PH')}/mo
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 02 Powertrain & Mechanical */}
            <div className="compare-accordion-group" id="group-mechanical">
              <button
                type="button"
                className="compare-accordion-header"
                aria-expanded={openGroups.mechanical}
                onClick={() => toggleGroup('mechanical')}
              >
                <div className="compare-accordion-title-wrap">
                  <span className="compare-accordion-num">02</span>
                  <span className="compare-accordion-label">Powertrain &amp; Mechanical</span>
                </div>
                <span className="compare-accordion-icon">{openGroups.mechanical ? '−' : '+'}</span>
              </button>
              {openGroups.mechanical && (
                <div className="compare-accordion-content">
                  <div
                    className="compare-spec-row"
                    style={{ gridTemplateColumns: `260px repeat(${comparedCars.length}, 1fr)` }}
                  >
                    <div className="compare-spec-label-col">
                      <span className="compare-spec-label">Transmission</span>
                    </div>
                    {comparedCars.map((c) => (
                      <div key={c.id} className="compare-spec-val-col">
                        <span className="compare-val-primary">{c.transmissionLabel || c.transmission}</span>
                      </div>
                    ))}
                  </div>

                  <div
                    className="compare-spec-row"
                    style={{ gridTemplateColumns: `260px repeat(${comparedCars.length}, 1fr)` }}
                  >
                    <div className="compare-spec-label-col">
                      <span className="compare-spec-label">Mileage</span>
                    </div>
                    {comparedCars.map((c) => (
                      <div key={c.id} className="compare-spec-val-col">
                        <span className="compare-val-primary">
                          {c.mileageLabel || `${Number(c.mileageKm || 0).toLocaleString('en-PH')} km`}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div
                    className="compare-spec-row"
                    style={{ gridTemplateColumns: `260px repeat(${comparedCars.length}, 1fr)` }}
                  >
                    <div className="compare-spec-label-col">
                      <span className="compare-spec-label">Fuel type</span>
                    </div>
                    {comparedCars.map((c) => (
                      <div key={c.id} className="compare-spec-val-col">
                        <span className="compare-val-secondary">{c.fuelLabel || c.fuelType}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 03 Physical Dimensions & Space */}
            <div className="compare-accordion-group" id="group-dimensions">
              <button
                type="button"
                className="compare-accordion-header"
                aria-expanded={openGroups.dimensions}
                onClick={() => toggleGroup('dimensions')}
              >
                <div className="compare-accordion-title-wrap">
                  <span className="compare-accordion-num">03</span>
                  <span className="compare-accordion-label">Physical Dimensions &amp; Space</span>
                </div>
                <span className="compare-accordion-icon">{openGroups.dimensions ? '−' : '+'}</span>
              </button>
              {openGroups.dimensions && (
                <div className="compare-accordion-content">
                  <div
                    className="compare-spec-row"
                    style={{ gridTemplateColumns: `260px repeat(${comparedCars.length}, 1fr)` }}
                  >
                    <div className="compare-spec-label-col">
                      <span className="compare-spec-label">Body Architecture</span>
                    </div>
                    {comparedCars.map((c) => (
                      <div key={c.id} className="compare-spec-val-col">
                        <span className="compare-val-primary">{c.bodyLabel || 'SUV / MPV'}</span>
                      </div>
                    ))}
                  </div>
                  <div
                    className="compare-spec-row"
                    style={{ gridTemplateColumns: `260px repeat(${comparedCars.length}, 1fr)` }}
                  >
                    <div className="compare-spec-label-col">
                      <span className="compare-spec-label">Showroom Location</span>
                    </div>
                    {comparedCars.map((c) => (
                      <div key={c.id} className="compare-spec-val-col">
                        <span className="compare-val-secondary">{c.cityHub || 'Sta. Teresita, Batangas'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 04 Provenance & Inspection */}
            <div className="compare-accordion-group" id="group-provenance">
              <button
                type="button"
                className="compare-accordion-header"
                aria-expanded={openGroups.provenance}
                onClick={() => toggleGroup('provenance')}
              >
                <div className="compare-accordion-title-wrap">
                  <span className="compare-accordion-num">04</span>
                  <span className="compare-accordion-label">Provenance &amp; Inspection</span>
                </div>
                <span className="compare-accordion-icon">{openGroups.provenance ? '−' : '+'}</span>
              </button>
              {openGroups.provenance && (
                <div className="compare-accordion-content">
                  <div
                    className="compare-spec-row"
                    style={{ gridTemplateColumns: `260px repeat(${comparedCars.length}, 1fr)` }}
                  >
                    <div className="compare-spec-label-col">
                      <span className="compare-spec-label">Diagnostic pass</span>
                    </div>
                    {comparedCars.map((c) => (
                      <div key={c.id} className="compare-spec-val-col">
                        <span className="compare-val-primary" style={{ color: '#2ecc71' }}>
                          ✓ 160-Point Certified Pass
                        </span>
                      </div>
                    ))}
                  </div>

                  <div
                    className="compare-spec-row"
                    style={{ gridTemplateColumns: `260px repeat(${comparedCars.length}, 1fr)` }}
                  >
                    <div className="compare-spec-label-col">
                      <span className="compare-spec-label">Title Status</span>
                    </div>
                    {comparedCars.map((c) => (
                      <div key={c.id} className="compare-spec-val-col">
                        <span className="compare-val-primary">Clean LTO Registered Title</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
