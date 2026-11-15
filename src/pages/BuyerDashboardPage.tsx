import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useBodyClass } from '../hooks/useBodyClass';
import { Reservation, TestDrive } from '../types';

export const BuyerDashboardPage: React.FC = () => {
  useBodyClass('buyer-dash-body');
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const { data: reservationsData } = useQuery({
    queryKey: ['buyer-reservations'],
    queryFn: () => api.reservations.list(),
  });

  const { data: testDrivesData } = useQuery({
    queryKey: ['buyer-test-drives'],
    queryFn: () => api.testDrives.list(),
  });

  const reservations: Reservation[] = reservationsData?.items || [];
  const testDrives: TestDrive[] = testDrivesData?.items || [];

  const activeHold = reservations.find((r) => r.status === 'active');
  const clientName = user?.fullName || user?.full_name || 'Client';

  const handleLogout = async () => {
    await logout();
    navigate('/');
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
      <div className="bd-shell">
        {/* Left Sidebar */}
        <aside className="bd-sidebar">
          <div>
            <div className="bd-client-id-pill">
              <div className="bd-client-avatar">
                <span className="material-symbols-outlined" style={{ fontSize: '24px' }}>
                  verified_user
                </span>
              </div>
              <div>
                <h2 className="bd-client-name" id="bd-user-name">
                  {clientName}
                </h2>
                <span className="bd-client-tier">TIER-1 VERIFIED BUYER</span>
              </div>
            </div>

            <nav className="bd-nav-menu" aria-label="Buyer Navigation">
              <Link to="/buyer-dashboard" className="bd-nav-item is-active">
                <span className="material-symbols-outlined">dashboard</span>
                <span>Account Overview</span>
              </Link>
              <Link to="/my-reservations" className="bd-nav-item">
                <span className="material-symbols-outlined">lock_clock</span>
                <span>My Reservations</span>
              </Link>
              <Link to="/test-drive" className="bd-nav-item">
                <span className="material-symbols-outlined">directions_car</span>
                <span>Book Test Drive</span>
              </Link>
              <Link to="/cars" className="bd-nav-item">
                <span className="material-symbols-outlined">explore</span>
                <span>Browse Fleet</span>
              </Link>
              <Link to="/sell" className="bd-nav-item">
                <span className="material-symbols-outlined">sell</span>
                <span>Sell a Car</span>
              </Link>
            </nav>
          </div>

          <div className="bd-sidebar-footer">
            <button
              type="button"
              className="bd-signout-btn"
              id="bd-signout-btn"
              onClick={handleLogout}
              style={{ cursor: 'pointer', background: 'transparent', border: 'none', color: '#f87171' }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                logout
              </span>
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Right Main Content */}
        <main className="bd-main-content">
          <div className="bd-welcome-banner">
            <div>
              <h1 className="bd-welcome-title">
                Welcome back, <span id="bd-welcome-name">{clientName.split(' ')[0]}</span>
              </h1>
              <p className="bd-welcome-subtitle">
                Here is an overview of your active automotive allocations and atelier appointments.
              </p>
            </div>
          </div>

          {/* Metrics */}
          <div className="bd-metrics-row">
            <div className="bd-metric-card">
              <span className="bd-metric-label">ACTIVE 48-HR HOLDS</span>
              <div className="bd-metric-val" id="bd-metric-holds-val">
                {reservations.filter((r) => r.status === 'active').length}
              </div>
              <span className="bd-metric-note">Under exclusive pavilion allocation</span>
            </div>
            <div className="bd-metric-card">
              <span className="bd-metric-label">SCHEDULED TEST DRIVES</span>
              <div className="bd-metric-val">
                {testDrives.filter((t) => t.status === 'pending' || t.status === 'confirmed').length}
              </div>
              <span className="bd-metric-note">Atelier circuit sessions</span>
            </div>
          </div>

          {/* Active Hold Spotlight Card */}
          {activeHold ? (
            <section className="bd-hold-spotlight" style={{ marginTop: '24px' }}>
              <div className="bd-hold-header">
                <h2 className="bd-hold-title">Current Exclusive Reservation Hold</h2>
                <span
                  style={{
                    fontFamily: "'Lexend', sans-serif",
                    fontSize: '11px',
                    color: '#bde8cf',
                    background: 'rgba(189,232,207,0.1)',
                    padding: '4px 10px',
                    borderRadius: '4px',
                  }}
                >
                  48-HOUR ATELIER LOCK ACTIVE
                </span>
              </div>

              <div className="bd-hold-car-row">
                <img
                  src={activeHold.car?.primaryImage || '/assets/car-innova.png'}
                  alt="Reserved Car"
                  id="bd-spotlight-img"
                  className="bd-hold-img"
                />
                <div>
                  <h3 className="bd-hold-car-name" id="bd-spotlight-title">
                    {activeHold.car?.year} {activeHold.car?.brand} {activeHold.car?.model}
                  </h3>
                  <div className="bd-hold-car-details" id="bd-spotlight-specs">
                    Lot #{activeHold.car?.stockNo || '088'} &bull; Ref {activeHold.reference} &bull;{' '}
                    {activeHold.car?.fuelLabel || 'Diesel'}
                  </div>
                  <div
                    style={{
                      fontFamily: "'Manrope', sans-serif",
                      fontWeight: 700,
                      fontSize: '22px',
                      color: '#ffffff',
                    }}
                    id="bd-spotlight-price"
                  >
                    ₱{Number(activeHold.car?.price || activeHold.totalPrice || 0).toLocaleString('en-PH')}
                  </div>
                </div>
                <div>
                  <Link
                    to={`/reservation-confirmation?reference=${encodeURIComponent(activeHold.reference)}`}
                    id="bd-spotlight-receipt-btn"
                    className="bd-hold-btn-receipt"
                    style={{ textDecoration: 'none' }}
                  >
                    View Hold Receipt
                  </Link>
                </div>
              </div>
            </section>
          ) : (
            <div
              className="lg-glass"
              style={{
                marginTop: '24px',
                padding: '36px',
                borderRadius: '20px',
                textAlign: 'center',
                color: '#9ca3af',
              }}
            >
              <p style={{ margin: 0, fontSize: '14px' }}>
                You have no active 48-hour vehicle holds.{' '}
                <Link to="/cars" style={{ color: '#fff', textDecoration: 'underline' }}>
                  Explore verified showroom inventory &rarr;
                </Link>
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
