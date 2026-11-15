import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { useBodyClass } from '../hooks/useBodyClass';

export const ReservationConfirmationPage: React.FC = () => {
  useBodyClass('res-confirm-body');
  const [searchParams] = useSearchParams();
  const ref = searchParams.get('reference') || searchParams.get('ref') || '';

  const { data: receiptData, isLoading } = useQuery({
    queryKey: ['reservation-receipt', ref],
    queryFn: () => api.reservations.receipt(ref),
    enabled: !!ref,
  });

  const reservation = receiptData?.reservation || receiptData;
  const car = receiptData?.car || reservation?.car;

  // Countdown timer
  const [timeLeft, setTimeLeft] = useState({ hours: 47, minutes: 59, seconds: 59, percent: 100 });

  useEffect(() => {
    if (!reservation?.expiresAt) return;
    const updateCountdown = () => {
      const now = new Date().getTime();
      const expires = new Date(reservation.expiresAt).getTime();
      const diff = Math.max(0, expires - now);

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      const totalHold = 48 * 60 * 60 * 1000;
      const percent = Math.min(100, Math.max(0, Math.round((diff / totalHold) * 100)));

      setTimeLeft({ hours, minutes, seconds, percent });
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [reservation?.expiresAt]);

  if (isLoading) {
    return (
      <div style={{ padding: '80px 20px', textAlign: 'center', color: '#9ca3af', minHeight: '60vh' }}>
        Retrieving official allocation voucher...
      </div>
    );
  }

  const carTitle = car
    ? `${car.year} ${car.brand} ${car.model} ${car.variant || ''}`.trim()
    : 'Reserved Vehicle';
  const price = Number(car?.price || reservation?.totalPrice || 0);
  const deposit = Number(reservation?.depositAmount || Math.round(price * 0.02));
  const balance = Number(reservation?.remainingBalance || price - deposit);

  return (
    <div
      style={{
        backgroundColor: '#0b0c0e',
        backgroundImage: "url('/assets/figma-radial-bg.png')",
        backgroundSize: 'cover',
        backgroundAttachment: 'fixed',
        backgroundPosition: 'center top',
        minHeight: '100vh',
        paddingBottom: '80px',
      }}
    >
      {/* Centered Success State (Figma 7840:8090) */}
      <section className="res-confirm-hero">
        <div className="res-confirm-pod">
          <div className="res-confirm-pod-inner">
            <span className="material-symbols-outlined" style={{ fontSize: '28px' }}>
              check
            </span>
          </div>
        </div>
        <h1 className="res-confirm-title">Your car is reserved</h1>
        <p className="res-confirm-subtitle">
          We have placed an exclusive 48-hour hold on this vehicle. Your reservation deposit has been safely escrowed
          and allocated to the Batangas Flagship Pavilion.
        </p>
      </section>

      {/* Main Grid: Countdown + Summary (Figma 7840:8111) */}
      <main className="res-confirm-grid-container">
        <div className="res-confirm-grid">
          {/* Left: Countdown Card (5 cols) */}
          <div className="res-countdown-card">
            <div className="res-hold-badge">
              <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>
                lock_clock
              </span>
              <span>EXCLUSIVE 48-HOUR ATELIER HOLD</span>
            </div>

            <div className="res-timer-display">
              <div className="res-timer-col">
                <span className="res-timer-num" id="cd-hours">
                  {String(timeLeft.hours).padStart(2, '0')}
                </span>
                <span className="res-timer-label">HOURS</span>
              </div>
              <span className="res-timer-colon">:</span>
              <div className="res-timer-col">
                <span className="res-timer-num" id="cd-minutes">
                  {String(timeLeft.minutes).padStart(2, '0')}
                </span>
                <span className="res-timer-label">MINUTES</span>
              </div>
              <span className="res-timer-colon">:</span>
              <div className="res-timer-col">
                <span className="res-timer-num" id="cd-seconds">
                  {String(timeLeft.seconds).padStart(2, '0')}
                </span>
                <span className="res-timer-label">SECONDS</span>
              </div>
            </div>

            {/* Progress Bar */}
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontFamily: "'Lexend', sans-serif",
                  fontSize: '11px',
                  color: '#a7afb0',
                  marginBottom: '6px',
                }}
              >
                <span>Hold validity</span>
                <span id="hold-percent">{timeLeft.percent}%</span>
              </div>
              <div
                style={{
                  width: '100%',
                  height: '6px',
                  background: '#222428',
                  borderRadius: '9999px',
                  overflow: 'hidden',
                }}
              >
                <div
                  id="hold-bar"
                  style={{
                    width: `${timeLeft.percent}%`,
                    height: '100%',
                    background: '#ffffff',
                    borderRadius: '9999px',
                    transition: 'width 0.3s ease',
                  }}
                ></div>
              </div>
            </div>

            <div className="res-meta-box">
              <div className="res-meta-row">
                <span className="res-meta-label">Reservation Ref</span>
                <span className="res-meta-val" id="reservation-ref">
                  {ref || reservation?.reference || '#KB-RES-HOLD'}
                </span>
              </div>
              <div className="res-meta-row">
                <span className="res-meta-label">Placed at</span>
                <span className="res-meta-val" id="created-at">
                  {reservation?.createdAt
                    ? new Date(reservation.createdAt).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })
                    : new Date().toLocaleDateString()}
                </span>
              </div>
              <div className="res-meta-row">
                <span className="res-meta-label">Expires at</span>
                <span className="res-meta-val" id="expires-at">
                  {reservation?.expiresAt
                    ? new Date(reservation.expiresAt).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })
                    : 'In 48 Hours'}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Vehicle & Receipt (7 cols) */}
          <div className="res-vehicle-card">
            <div className="res-vehicle-header">
              <img
                src={car?.primaryImage || '/assets/car-innova.png'}
                alt={carTitle}
                id="receipt-image"
                className="res-vehicle-img"
              />
              <div className="res-vehicle-info">
                <h2 className="res-vehicle-title" id="receipt-title">
                  {carTitle}
                </h2>
                <div id="receipt-chips" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                  <span className="compare-badge-pill" style={{ fontSize: '10px' }}>
                    Stock #{car?.stockNo || 'KB-2026'}
                  </span>
                  <span className="compare-badge-pill" style={{ fontSize: '10px' }}>
                    {car?.transmissionLabel || 'Automatic'}
                  </span>
                </div>
              </div>
            </div>

            <div className="res-payment-matrix">
              <div className="res-payment-row">
                <span className="res-payment-label">Vehicle Cash Price</span>
                <span className="res-payment-val" id="receipt-price">
                  ₱{price.toLocaleString('en-PH')}
                </span>
              </div>
              <div className="res-payment-row">
                <span className="res-payment-label">Holding Deposit (Escrowed 2%)</span>
                <span className="res-payment-val" id="receipt-deposit" style={{ color: '#bde8cf' }}>
                  ₱{deposit.toLocaleString('en-PH')}
                </span>
              </div>
              <div className="res-payment-row res-payment-total">
                <span className="res-payment-label" style={{ fontWeight: 600, color: '#ffffff' }}>
                  Balance Due upon Handover
                </span>
                <span
                  className="res-payment-val"
                  id="receipt-balance"
                  style={{ fontSize: '18px', fontWeight: 700, color: '#ffffff' }}
                >
                  ₱{balance.toLocaleString('en-PH')}
                </span>
              </div>
            </div>

            <div className="res-actions-wrap">
              <Link to="/my-reservations" className="res-btn-white" style={{ textDecoration: 'none' }}>
                View in My Reservations
              </Link>
              <Link
                to={`/test-drive?carId=${car?.id || reservation?.carId || ''}`}
                className="res-btn-dark"
                style={{ textDecoration: 'none' }}
              >
                Book a Test Drive
              </Link>
              <Link to="/cars" className="res-btn-dark" style={{ textDecoration: 'none' }}>
                Return to Fleet
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
