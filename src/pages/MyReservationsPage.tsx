import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useBodyClass } from '../hooks/useBodyClass';
import { Reservation } from '../types';

export const MyReservationsPage: React.FC = () => {
  useBodyClass('reservations-body');
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'cancelled'>('all');

  const { data: reservationsData, isLoading } = useQuery({
    queryKey: ['my-reservations'],
    queryFn: () => api.reservations.list(),
  });

  const reservations: Reservation[] = reservationsData?.items || [];

  const cancelMutation = useMutation({
    mutationFn: (reference: string) => api.reservations.cancel(reference),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-reservations'] });
    },
  });

  // Calculate KPIs
  const activeCount = reservations.filter((r) => r.status === 'active').length;
  const totalReservedValue = reservations
    .filter((r) => r.status === 'active')
    .reduce((sum, r) => sum + Number(r.totalPrice || r.car?.price || 0), 0);
  const totalDeposits = reservations
    .filter((r) => r.status === 'active')
    .reduce((sum, r) => sum + Number(r.depositAmount || 0), 0);

  const filtered = reservations.filter((r) => {
    if (filter === 'all') return true;
    return r.status === filter;
  });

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
      {/* Sub-header Breadcrumb Bar */}
      <div className="sub-header-bar reservations-subheader">
        <div className="breadcrumbs">
          <Link to="/">Atelier home</Link>
          <span className="separator">/</span>
          <Link to="/buyer-dashboard">My account</Link>
          <span className="separator">/</span>
          <span className="current">Reservation escrow</span>
        </div>

        <div className="operational-status-wrap">
          <span className="operational-badge reservations-status-badge">
            <span className="reservations-status-dot" aria-hidden="true"></span>
            <span>Hold Ledger Online</span>
          </span>
          <span className="reservations-status-note">48-Hour Allocation Window Enforced</span>
        </div>
      </div>

      <main className="page-wrapper reservations-page" id="main-content" style={{ paddingBottom: '80px' }}>
        {/* Page heading */}
        <section className="reservations-hero" aria-labelledby="reservations-title">
          <div>
            <p className="reservations-eyebrow">CLIENT LEDGER &middot; SIMULATED ESCROW</p>
            <h1 className="reservations-title" id="reservations-title">
              My reservations
            </h1>
            <p className="reservations-lede">
              Every hold you place takes a vehicle off the public showroom for exactly 48 hours. The timer below is
              calculated from the moment the hold was created, so it stays accurate even if this page is left open or
              your device sleeps.
            </p>
          </div>

          <div className="reservations-hero-actions">
            <Link to="/cars" className="btn-auth-white reservations-hero-btn" style={{ textDecoration: 'none' }}>
              <span>Browse inventory</span>
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
          </div>
        </section>

        {/* KPI strip */}
        <section className="reservations-kpis" aria-label="Reservation summary">
          <article className="kpi-card">
            <span className="kpi-label">Active holds</span>
            <span className="kpi-value" id="kpi-active">
              {activeCount}
            </span>
            <span className="kpi-hint">Vehicles withdrawn from the showroom</span>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">EXPIRING &lt; 6H</span>
            <span className="kpi-value" id="kpi-expiring">
              0
            </span>
            <span className="kpi-hint">Settle or release before the timer ends</span>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">Reserved value</span>
            <span className="kpi-value" id="kpi-value">
              ₱{totalReservedValue.toLocaleString('en-PH')}
            </span>
            <span className="kpi-hint">Cash list price still on hold</span>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">Deposits held</span>
            <span className="kpi-value" id="kpi-deposits">
              ₱{totalDeposits.toLocaleString('en-PH')}
            </span>
            <span className="kpi-hint">2.0% simulated holding deposit</span>
          </article>
        </section>

        {/* Filter tabs */}
        <nav className="tab-strip" id="filter-tabs" aria-label="Filter reservations" style={{ margin: '32px 0 20px' }}>
          {(['all', 'active', 'completed', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              className={`tab-btn ${filter === tab ? 'is-active' : ''}`}
              onClick={() => setFilter(tab)}
              style={{ cursor: 'pointer', textTransform: 'capitalize' }}
            >
              {tab} (
              {tab === 'all' ? reservations.length : reservations.filter((r) => r.status === tab).length}
              )
            </button>
          ))}
        </nav>

        {/* Reservations Ledger */}
        {isLoading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#9ca3af' }}>Loading ledger entries...</div>
        ) : filtered.length === 0 ? (
          <div
            className="lg-glass"
            style={{
              padding: '48px 24px',
              textAlign: 'center',
              borderRadius: '20px',
              color: '#9ca3af',
              fontSize: '14px',
            }}
          >
            No reservations found in this category.{' '}
            <Link to="/cars" style={{ color: '#fff', textDecoration: 'underline' }}>
              Explore showroom fleet &rarr;
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {filtered.map((res) => {
              const car = res.car;
              const isHoldActive = res.status === 'active';
              return (
                <div
                  key={res.id}
                  className="lg-glass"
                  style={{
                    padding: '24px',
                    borderRadius: '20px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '20px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <img
                      src={car?.primaryImage || '/assets/car-innova.png'}
                      alt={car?.title || 'Car'}
                      style={{ width: '100px', height: '65px', objectFit: 'cover', borderRadius: '10px' }}
                    />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: '#fff' }}>{res.reference}</span>
                        <span
                          className={`car-badge is-${res.status}`}
                          style={{ fontSize: '10px', padding: '2px 8px' }}
                        >
                          {res.status.toUpperCase()}
                        </span>
                      </div>
                      <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#fff', margin: '2px 0' }}>
                        {car?.year} {car?.brand} {car?.model}
                      </h3>
                      <p style={{ fontSize: '12px', color: '#9ca3af', margin: 0 }}>
                        Deposit: ₱{Number(res.depositAmount || 0).toLocaleString('en-PH')} &bull; Balance: ₱
                        {Number(res.remainingBalance || 0).toLocaleString('en-PH')}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Link
                      to={`/reservation-confirmation?reference=${encodeURIComponent(res.reference)}`}
                      className="btn-browse"
                      style={{ padding: '8px 16px', fontSize: '12px', textDecoration: 'none' }}
                    >
                      View Receipt
                    </Link>

                    {isHoldActive && (
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Release hold on ${res.reference}?`)) {
                            cancelMutation.mutate(res.reference);
                          }
                        }}
                        style={{
                          background: 'transparent',
                          border: '1px solid rgba(239, 68, 68, 0.4)',
                          color: '#f87171',
                          padding: '8px 14px',
                          borderRadius: '999px',
                          fontSize: '12px',
                          cursor: 'pointer',
                        }}
                      >
                        Cancel Hold
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
