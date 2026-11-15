import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { useCompare } from '../context/CompareContext';
import { useBodyClass } from '../hooks/useBodyClass';
import { Car } from '../types';

export const CarsPage: React.FC = () => {
  useBodyClass('', {
    backgroundColor: '#0b0c0e',
    backgroundImage: "url('/assets/figma-radial-bg.png')",
    backgroundSize: 'cover',
    backgroundAttachment: 'fixed',
    backgroundPosition: 'center top',
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const { selectedIds, toggleCar, clearCompare } = useCompare();

  // Filters state from URL
  const selectedMake = searchParams.get('make') || '';
  const selectedBody = searchParams.get('bodyType') || searchParams.get('body') || '';
  const selectedAssurance = searchParams.get('assurance') || '';
  const selectedTrans = searchParams.get('trans') || '';
  const selectedFuel = searchParams.get('fuel') || '';
  const sort = searchParams.get('sort') || 'newest';
  const query = searchParams.get('q') || '';

  const [minBudget, setMinBudget] = useState(400000);
  const [maxBudget, setMaxBudget] = useState(2500000);
  const [yearFrom, setYearFrom] = useState('2014');
  const [yearTo, setYearTo] = useState('2024');

  const minP = Math.max(0, Math.min(1, (minBudget - 400000) / (2500000 - 400000)));
  const maxP = Math.max(0, Math.min(1, (maxBudget - 400000) / (2500000 - 400000)));

  // Query vehicles from API
  const { data: carsData, isLoading } = useQuery({
    queryKey: ['cars-inventory', selectedMake, selectedBody, sort, query],
    queryFn: () =>
      api.cars.list({
        brand: selectedMake || undefined,
        bodyType: selectedBody || undefined,
        sort: sort || undefined,
        q: query || undefined,
        limit: 50,
      }),
  });

  const allCars: Car[] = carsData?.items || [];

  // Filter cars locally for sliders/ranges/assurance/trans/fuel
  const filteredCars = useMemo(() => {
    return allCars.filter((car) => {
      const price = Number(car.price) || 0;
      if (price < minBudget || price > maxBudget) return false;

      const year = Number(car.year) || 0;
      const yFrom = Number(yearFrom) || 0;
      const yTo = Number(yearTo) || 9999;
      if (year && (year < yFrom || year > yTo)) return false;

      if (selectedAssurance && car.assuranceLabel !== selectedAssurance) return false;
      if (
        selectedTrans &&
        car.transmission &&
        !car.transmission.toLowerCase().includes(selectedTrans.toLowerCase())
      ) {
        return false;
      }
      if (
        selectedFuel &&
        car.fuelType &&
        !car.fuelType.toLowerCase().includes(selectedFuel.toLowerCase())
      ) {
        return false;
      }

      return true;
    });
  }, [allCars, minBudget, maxBudget, yearFrom, yearTo, selectedAssurance, selectedTrans, selectedFuel]);

  const updateFilter = (key: string, val: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (val) {
      next.set(key, val);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  };

  const handleReset = (e: React.MouseEvent) => {
    e.preventDefault();
    setSearchParams(new URLSearchParams());
    setMinBudget(400000);
    setMaxBudget(2500000);
    setYearFrom('2014');
    setYearTo('2024');
  };

  return (
    <div
      style={{
        backgroundColor: '#0b0c0e',
        backgroundImage: "url('/assets/figma-radial-bg.png')",
        backgroundSize: 'cover',
        backgroundAttachment: 'fixed',
        backgroundPosition: 'center top',
        minHeight: '100vh',
      }}
    >
      <main className="page-wrapper main-content-layout" style={{ paddingTop: '24px', paddingBottom: '60px' }}>
        <div className="inventory-grid-layout" style={{ gridTemplateColumns: '320px 1fr', gap: '24px' }}>
          {/* Left Filters Sidebar */}
          <aside className="filters-sidebar">
            <div className="filter-head" style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '18px', color: '#fff' }}>
                  tune
                </span>
                <span className="filter-title" style={{ fontSize: '14px' }}>
                  Filters
                </span>
              </div>
              <a
                href="/cars"
                onClick={handleReset}
                className="filter-reset-link"
                style={{ color: '#9ca3af', fontSize: '11px', fontWeight: 600, textDecoration: 'none' }}
              >
                Reset all
              </a>
            </div>

            {/* Active Filter Chips */}
            <div id="active-chips" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '24px' }}>
              {selectedMake && (
                <span
                  className="compare-badge-pill"
                  style={{ cursor: 'pointer' }}
                  onClick={() => updateFilter('make', null)}
                >
                  Make: {selectedMake} &times;
                </span>
              )}
              {selectedBody && (
                <span
                  className="compare-badge-pill"
                  style={{ cursor: 'pointer' }}
                  onClick={() => updateFilter('bodyType', null)}
                >
                  Body: {selectedBody} &times;
                </span>
              )}
              {selectedTrans && (
                <span
                  className="compare-badge-pill"
                  style={{ cursor: 'pointer' }}
                  onClick={() => updateFilter('trans', null)}
                >
                  Trans: {selectedTrans} &times;
                </span>
              )}
              {selectedFuel && (
                <span
                  className="compare-badge-pill"
                  style={{ cursor: 'pointer' }}
                  onClick={() => updateFilter('fuel', null)}
                >
                  Fuel: {selectedFuel} &times;
                </span>
              )}
            </div>

            {/* Assurance Tier dropdown */}
            <details className="side-filter" open>
              <summary>
                <span className="side-filter-value">
                  {selectedAssurance ? selectedAssurance : 'Select assurance tier'}
                </span>
                <span className="material-symbols-outlined side-filter-chev">expand_more</span>
              </summary>
              <div className="side-filter-menu">
                <label className="filter-option">
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="checkbox"
                      name="assurance"
                      value="160-Point Certified"
                      checked={selectedAssurance === '160-Point Certified'}
                      onChange={(e) =>
                        updateFilter('assurance', e.target.checked ? '160-Point Certified' : null)
                      }
                      style={{ accentColor: '#fff' }}
                    />
                    <span>160-Point Certified</span>
                  </span>
                </label>
                <label className="filter-option">
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="checkbox"
                      name="assurance"
                      value="Clean Title Only"
                      checked={selectedAssurance === 'Clean Title Only'}
                      onChange={(e) =>
                        updateFilter('assurance', e.target.checked ? 'Clean Title Only' : null)
                      }
                      style={{ accentColor: '#fff' }}
                    />
                    <span>Clean Title Only</span>
                  </span>
                </label>
              </div>
            </details>

            {/* Manufacturer dropdown */}
            <details className="side-filter" open>
              <summary>
                <span className="side-filter-value">
                  {selectedMake ? selectedMake : 'Select manufacturer'}
                </span>
                <span className="material-symbols-outlined side-filter-chev">expand_more</span>
              </summary>
              <div className="side-filter-menu">
                {['Toyota', 'Isuzu', 'Mitsubishi', 'Honda', 'Ford', 'Nissan', 'Suzuki', 'Kia'].map((mfr) => (
                  <label key={mfr} className="filter-option">
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="checkbox"
                        name="mfr"
                        value={mfr}
                        checked={selectedMake.toLowerCase() === mfr.toLowerCase()}
                        onChange={(e) => updateFilter('make', e.target.checked ? mfr : null)}
                        style={{ accentColor: '#fff' }}
                      />
                      <span>{mfr}</span>
                    </span>
                  </label>
                ))}
              </div>
            </details>

            {/* Body Architecture */}
            <div className="filter-block">
              <div className="filter-head">
                <span className="filter-title">Body architecture</span>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {['SUV', 'MPV / AUV', 'SEDAN', 'PICKUP', 'HATCHBACK'].map((body) => {
                  const active =
                    selectedBody.toLowerCase() === body.toLowerCase() ||
                    (body === 'SEDAN' && selectedBody.toLowerCase() === 'sedan');
                  return (
                    <span
                      key={body}
                      className={`compare-badge-pill body-arch-pill ${active ? 'is-active' : ''}`}
                      style={{
                        padding: '4px 10px',
                        cursor: 'pointer',
                        background: active ? '#ffffff' : undefined,
                        color: active ? '#0b0c0e' : undefined,
                      }}
                      onClick={() => updateFilter('bodyType', active ? null : body)}
                    >
                      {body}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Budget Range */}
            <div className="filter-block">
              <div className="filter-head">
                <span className="filter-title">Budget range</span>
                <span style={{ fontSize: '11px', color: '#9ca3af' }}>PHP (₱)</span>
              </div>
              <div className="budget-values">
                <input
                  className="budget-value-input"
                  id="budget-min-value"
                  type="text"
                  value={`₱${minBudget.toLocaleString('en-PH')}`}
                  readOnly
                />
                <input
                  className="budget-value-input budget-value-input--end"
                  id="budget-max-value"
                  type="text"
                  value={`₱${maxBudget.toLocaleString('en-PH')}`}
                  readOnly
                />
              </div>
              <div className="budget-dual" style={{ '--min-p': minP, '--max-p': maxP } as React.CSSProperties}>
                <svg className="budget-car budget-car--min" viewBox="0 0 48 24" aria-hidden="true" focusable="false">
                  <path d="M2 19 L2 15.5 L9 14.5 L13 7.5 Q14 5.5 16.5 5.5 L31.5 5.5 Q34 5.5 35 7.5 L39 14.5 L46 15.5 L46 19 L40 19 A3.6 3.6 0 0 1 32.8 19 L16.4 19 A3.6 3.6 0 0 1 9.2 19 Z"/>
                </svg>
                <svg className="budget-car budget-car--max" viewBox="0 0 48 24" aria-hidden="true" focusable="false">
                  <path d="M2 19 L2 15.5 L9 14.5 L13 7.5 Q14 5.5 16.5 5.5 L31.5 5.5 Q34 5.5 35 7.5 L39 14.5 L46 15.5 L46 19 L40 19 A3.6 3.6 0 0 1 32.8 19 L16.4 19 A3.6 3.6 0 0 1 9.2 19 Z"/>
                </svg>
                <div className="budget-dual-track" aria-hidden="true"></div>
                <div className="budget-dual-fill" id="budget-fill" aria-hidden="true"></div>
                <input
                  id="budget-range-min"
                  type="range"
                  min="400000"
                  max="2500000"
                  step="10000"
                  value={minBudget}
                  onChange={(e) => {
                    const v = Math.min(Number(e.target.value), maxBudget - 50000);
                    setMinBudget(v);
                  }}
                  aria-label="Minimum budget"
                />
                <input
                  id="budget-range"
                  type="range"
                  min="400000"
                  max="2500000"
                  step="10000"
                  value={maxBudget}
                  onChange={(e) => {
                    const v = Math.max(Number(e.target.value), minBudget + 50000);
                    setMaxBudget(v);
                  }}
                  aria-label="Maximum budget"
                />
              </div>
              <div className="budget-hints">
                <span>Min: ₱{(minBudget / 1000).toFixed(0)}K</span>
                <span>Max: ₱{(maxBudget / 1000000).toFixed(1)}M</span>
              </div>
            </div>

            {/* Model Year Interval */}
            <div className="filter-block">
              <div className="filter-head">
                <span className="filter-title">Model year interval</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: '#9ca3af', display: 'block', marginBottom: '4px' }}>
                    From
                  </label>
                  <input
                    id="year-from"
                    type="text"
                    className="auth-input-dark"
                    value={yearFrom}
                    onChange={(e) => setYearFrom(e.target.value)}
                    style={{ padding: '8px 12px', fontSize: '12px', width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#9ca3af', display: 'block', marginBottom: '4px' }}>
                    To
                  </label>
                  <input
                    id="year-to"
                    type="text"
                    className="auth-input-dark"
                    value={yearTo}
                    onChange={(e) => setYearTo(e.target.value)}
                    style={{ padding: '8px 12px', fontSize: '12px', width: '100%' }}
                  />
                </div>
              </div>
            </div>

            {/* Transmission & Fuel Type */}
            <div className="filter-block" style={{ borderBottom: 'none' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <div
                    style={{
                      fontFamily: 'var(--font-label)',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: '#9ca3af',
                      marginBottom: '8px',
                    }}
                  >
                    Transmission
                  </div>
                  {['Automatic', 'Manual'].map((t) => (
                    <label key={t} className="filter-option" style={{ padding: '2px 0' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
                        <input
                          type="radio"
                          name="trans"
                          checked={selectedTrans.toLowerCase() === t.toLowerCase()}
                          onChange={() =>
                            updateFilter('trans', selectedTrans.toLowerCase() === t.toLowerCase() ? null : t)
                          }
                          style={{ accentColor: '#fff' }}
                        />
                        <span>{t}</span>
                      </span>
                    </label>
                  ))}
                </div>

                <div>
                  <div
                    style={{
                      fontFamily: 'var(--font-label)',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: '#9ca3af',
                      marginBottom: '8px',
                    }}
                  >
                    Fuel type
                  </div>
                  {['Diesel', 'Gasoline'].map((f) => (
                    <label key={f} className="filter-option" style={{ padding: '2px 0' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
                        <input
                          type="radio"
                          name="fuel"
                          checked={selectedFuel.toLowerCase() === f.toLowerCase()}
                          onChange={() =>
                            updateFilter('fuel', selectedFuel.toLowerCase() === f.toLowerCase() ? null : f)
                          }
                          style={{ accentColor: '#fff' }}
                        />
                        <span>{f}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                id="refine-btn"
                type="button"
                style={{
                  width: '100%',
                  padding: '12px',
                  background: '#22262e',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '10px',
                  fontFamily: 'var(--font-label)',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  marginTop: '12px',
                }}
              >
                Refine spec matrix
              </button>
            </div>
          </aside>

          {/* Right Content: Inventory Toolbar + Grid + Pagination */}
          <div>
            {/* Top Results Bar */}
            <div id="results-bar">
              <div className="results-headline-wrap">
                <span className="results-dot" aria-hidden="true"></span>
                <div className="results-headline-block">
                  <p id="results-headline">
                    Showing {filteredCars.length} of {allCars.length} Certified Vehicles
                  </p>
                  <p className="results-sub">Pre-inspected Philippine fleet units</p>
                </div>
              </div>

              <div className="results-tools">
                <label className="results-sort">
                  <span className="results-sort-label">Sort:</span>
                  <select
                    id="sort-select"
                    value={sort}
                    onChange={(e) => updateFilter('sort', e.target.value)}
                  >
                    <option value="newest">Newest Arrivals</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="year-desc">Year: Newest First</option>
                    <option value="mileage-asc">Mileage: Lowest First</option>
                  </select>
                </label>

                <div className="results-view">
                  <span className="material-symbols-outlined is-active">grid_view</span>
                  <span className="material-symbols-outlined">view_agenda</span>
                </div>
              </div>
            </div>

            {/* 3x2 Car Grid */}
            {isLoading ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#9ca3af' }}>
                Loading certified inventory...
              </div>
            ) : filteredCars.length === 0 ? (
              <div
                id="no-results"
                style={{
                  display: 'block',
                  textAlign: 'center',
                  padding: '56px 24px',
                  background: '#111317',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '18px',
                  color: '#9ca3af',
                  fontFamily: 'var(--font-body)',
                  fontSize: '14px',
                  lineHeight: 1.7,
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{ display: 'block', fontSize: '36px', color: '#9ca3af', marginBottom: '12px' }}
                >
                  search_off
                </span>
                <div
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: '16px',
                    fontWeight: 600,
                    color: '#fff',
                    marginBottom: '6px',
                  }}
                >
                  No Vehicles Found
                </div>
                <div>No vehicles match your current preferences. Try adjusting your filters to see more options.</div>
              </div>
            ) : (
              <div id="car-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
                {filteredCars.map((car) => {
                  const status = car.status || 'available';
                  const badgeWord =
                    car.statusLabel ||
                    (status === 'reserved' ? 'Reserved' : status === 'sold' ? 'Sold' : 'Available');
                  const specs = [
                    car.year,
                    car.mileageLabel || `${Number(car.mileageKm || 0).toLocaleString('en-PH')} km`,
                    `${car.fuelLabel || car.fuelType || ''} ${car.transmissionLabel || car.transmission || ''}`.trim(),
                  ]
                    .filter(Boolean)
                    .join(' • ');

                  const isCompared = selectedIds.includes(car.id);

                  return (
                    <div key={car.id} className="inventory-card" data-car-id={car.id}>
                      <div className="inv-media">
                        <img
                          src={car.primaryImage || '/assets/car-innova.png'}
                          alt={car.title}
                          loading="lazy"
                        />
                        <span className={`inv-badge is-${status}`}>
                          <i className="car-badge-dot" aria-hidden="true"></i>
                          {badgeWord}
                        </span>
                        <span className="inv-save material-symbols-outlined" aria-hidden="true">
                          bookmark
                        </span>
                      </div>

                      <div className="inv-body">
                        <div>
                          <div className="inv-brand">
                            <span>{car.brand}</span>
                            <span className="inv-hub">{car.cityHub || car.bodyLabel || 'Sta. Teresita'}</span>
                          </div>
                          <h3 className="inv-title">{car.title}</h3>
                          <p className="inv-meta">{specs}</p>
                        </div>

                        <div>
                          <div className="inv-fin">
                            <div>
                              <div className="inv-label">ALL-IN PRICE</div>
                              <div className="inv-price">
                                {car.priceLabel || `₱${Number(car.price).toLocaleString('en-PH')}`}
                              </div>
                            </div>
                            <div className="inv-fin-right">
                              <div className="inv-label">FINANCING</div>
                              <div className="inv-finance">
                                Est. ₱
                                {Number(
                                  car.monthlyEstimate || Math.round(Number(car.price || 0) * 0.024)
                                ).toLocaleString('en-PH')}
                                /mo
                              </div>
                            </div>
                          </div>

                          <div className="inv-actions">
                            <label className="inv-compare" style={{ cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={isCompared}
                                onChange={() => toggleCar(car.id)}
                              />
                              <span>COMPARE</span>
                            </label>
                            <Link
                              to={`/cars/${car.id}`}
                              className="btn-card-details"
                              style={{ textDecoration: 'none' }}
                            >
                              <i className="ph ph-eye ph-light"></i>
                              <span>View Details</span>
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Bottom Pagination Bar */}
            <div
              id="pagination-bar"
              style={{
                padding: '16px 24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '24px',
              }}
            >
              <div style={{ fontFamily: 'var(--font-label)', fontSize: '11px', fontWeight: 600, color: '#9ca3af' }}>
                <span id="results-count">
                  Displaying {filteredCars.length} of {allCars.length} filtered units
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Floating Docked Compare Drawer */}
      {selectedIds.length > 0 && (
        <div className="docked-compare-drawer" style={{ display: 'flex' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: '#22262e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                compare_arrows
              </span>
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    fontFamily: 'var(--font-label)',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: '#fff',
                  }}
                >
                  Parallel spec matrix
                </span>
                <span
                  id="compare-slot-count"
                  style={{
                    padding: '2px 6px',
                    background: '#22262e',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: '#fff',
                  }}
                >
                  {selectedIds.length} / 4 Slots
                </span>
              </div>
              <div id="compare-slot-text" style={{ fontSize: '11px', color: '#9ca3af' }}>
                {selectedIds.length} of 4 Vehicles Selected for Parallel Audit
              </div>
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button
              onClick={clearCompare}
              style={{
                background: 'transparent',
                border: 'none',
                fontFamily: 'var(--font-label)',
                fontSize: '11px',
                fontWeight: 600,
                color: '#9ca3af',
                cursor: 'pointer',
              }}
            >
              Clear all
            </button>
            <Link
              to="/compare"
              className="btn-auth-white"
              style={{
                padding: '10px 20px',
                fontSize: '12px',
                textDecoration: 'none',
                width: 'auto',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <span>Compare ({selectedIds.length} vehicles)</span>
              <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                arrow_forward
              </span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
