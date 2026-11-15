import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AmbientLight } from './AmbientLight';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { useCompare } from '../../context/CompareContext';
import { useGlassInteractions } from '../../hooks/useGlassInteractions';
import { api } from '../../services/api';

export const AppLayout: React.FC = () => {
  useGlassInteractions();
  const { selectedIds, clearCompare, removeCar } = useCompare();
  const location = useLocation();

  const isComparePage = location.pathname === '/compare';
  const isAdminPage = location.pathname.startsWith('/admin');

  // Query cars data so docked compare chips have titles & images
  const { data: carsData } = useQuery({
    queryKey: ['cars-compare-preview'],
    queryFn: () => api.cars.list({ limit: 60 }),
    enabled: selectedIds.length > 0,
    staleTime: 60000,
  });

  const selectedCars = selectedIds.map(
    (id) =>
      carsData?.items?.find((c) => c.id === id) || {
        id,
        title: `Vehicle #${id}`,
        primaryImage: '/assets/car-innova.png',
      }
  );

  return (
    <div
      className="main-site-content site-revealed"
      id="main-site"
      style={{ position: 'relative', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}
    >
      {/* Background Ambient Lighting (Glassmorphism 2.0) */}
      <AmbientLight />

      {/* Primary Floating Navbar */}
      {!isComparePage && <Navbar />}

      {/* Main Routed View */}
      <main style={{ flex: 1, position: 'relative', zIndex: 1 }}>
        <Outlet />
      </main>

      {/* Footer */}
      {!isAdminPage && <Footer />}

      {/* Floating Docked Compare Drawer (matches public/cars.html lines 320-345) */}
      {selectedIds.length > 0 && !isComparePage && !isAdminPage && (
        <div className="docked-compare-drawer" role="region" aria-label="Parallel spec matrix compare drawer">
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
                <span style={{ fontFamily: 'var(--font-label)', fontSize: '11px', fontWeight: 600, color: '#fff' }}>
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

          {/* Selected Chips with Thumbnails */}
          <div id="compare-drawer-chips" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {selectedCars.map((car) => (
              <div className="docked-compare-chip" key={car.id}>
                <img src={car.primaryImage || '/assets/car-innova.png'} alt={car.title} />
                <span>{car.title}</span>
                <span
                  className="compare-chip-x"
                  style={{ cursor: 'pointer', color: '#6b7280', fontSize: '14px', marginLeft: '4px' }}
                  onClick={() => (removeCar ? removeCar(car.id) : null)}
                  title={`Remove ${car.title}`}
                >
                  &times;
                </span>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button
              id="compare-clear-all"
              type="button"
              onClick={clearCompare}
              style={{
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                fontFamily: 'var(--font-label)',
                fontSize: '11px',
                fontWeight: 600,
                color: '#9ca3af',
                textDecoration: 'none',
              }}
            >
              Clear all
            </button>
            <Link
              to={`/compare?ids=${selectedIds.join(',')}`}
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
              <span id="compare-action-text">
                Compare ({selectedIds.length} vehicle{selectedIds.length === 1 ? '' : 's'})
              </span>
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
