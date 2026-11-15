import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useBodyClass } from '../hooks/useBodyClass';
import { Car } from '../types';

export const ReservePage: React.FC = () => {
  useBodyClass('', {
    backgroundColor: '#0b0c0e',
    backgroundImage: "url('/assets/figma-radial-bg.png')",
    backgroundSize: 'cover',
    backgroundAttachment: 'fixed',
    backgroundPosition: 'center top',
  });

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const carId = Number(searchParams.get('carId')) || 1;

  // Form states
  const [buyerName, setBuyerName] = useState(user?.fullName || user?.full_name || '');
  const [buyerEmail, setBuyerEmail] = useState(user?.email || '');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [contactMethod, setContactMethod] = useState<'phone' | 'whatsapp' | 'email'>('phone');
  const [notes, setNotes] = useState('');
  const [paymentChannel, setPaymentChannel] = useState('card');
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Sync user details if logged in
  useEffect(() => {
    if (user) {
      if (!buyerName) setBuyerName(user.fullName || user.full_name || '');
      if (!buyerEmail) setBuyerEmail(user.email || '');
    }
  }, [user]);

  // Fetch vehicle details
  const { data: car, isLoading } = useQuery({
    queryKey: ['car-reserve', carId],
    queryFn: () => api.cars.get(carId),
  });

  const carPrice = Number(car?.price || 0);
  const depositAmount = Math.round(carPrice * 0.02);
  const remainingBalance = carPrice - depositAmount;

  // Reservation mutation
  const reserveMutation = useMutation({
    mutationFn: () =>
      api.reservations.create({
        carId,
        buyerPhone: buyerPhone.trim(),
        contactPreference: contactMethod,
        notes: notes.trim() || undefined,
      }),
    onSuccess: (data: any) => {
      const reservation = data?.reservation || data;
      navigate(`/reservation-confirmation?reference=${encodeURIComponent(reservation.reference)}`);
    },
    onError: (err: any) => {
      setError(err?.message || 'Failed to place reservation hold. The car might already be held.');
    },
  });

  const handleConfirmReservation = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      navigate('/signin', { state: { from: { pathname: `/reserve?carId=${carId}` } } });
      return;
    }

    if (!buyerPhone.trim()) {
      setError('Mobile phone number is required for SMS hold dispatch.');
      return;
    }

    if (!agreedTerms) {
      setError('You must acknowledge the 48-hour hold terms.');
      return;
    }

    reserveMutation.mutate();
  };

  if (isLoading) {
    return (
      <div style={{ padding: '80px 20px', textAlign: 'center', color: '#9ca3af', minHeight: '60vh' }}>
        Preparing allocation dossier...
      </div>
    );
  }

  const title = car ? `${car.year} ${car.brand} ${car.model}` : 'Selected Vehicle';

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
      {/* Page Hero Banner (Node 7823:49) */}
      <div className="reserve-hero">
        <h1 className="reserve-hero-title">Secure your reservation</h1>
        <p className="reserve-hero-sub">
          Place a priority 48-hour hold on this verified showroom vehicle. Staged exclusively for<br />
          you with escrow security guarantee.
        </p>
      </div>

      {/* Main Content Layout (2 Columns) */}
      <main className="page-wrapper main-content-layout reserve-page" style={{ paddingTop: '10px', paddingBottom: '80px' }}>
        <div className="reserve-grid" style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: '32px' }}>
          {/* Left Form Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
            {/* 3-Step Timeline Header */}
            <div className="reserve-stepper">
              <div className="reserve-step is-done">
                <span className="reserve-step-dot">&#10003;</span>
                <span className="reserve-step-text">
                  <strong>Step 1</strong>
                  <span>Review Car</span>
                </span>
              </div>
              <div className="reserve-step-line"></div>
              <div className="reserve-step is-active">
                <span className="reserve-step-dot">2</span>
                <span className="reserve-step-text">
                  <strong>STEP 2 &middot; CURRENT</strong>
                  <span>Reservation Details</span>
                </span>
              </div>
              <div className="reserve-step-line"></div>
              <div className="reserve-step is-pending">
                <span className="reserve-step-dot">3</span>
                <span className="reserve-step-text">
                  <strong>Step 3</strong>
                  <span>Confirm</span>
                </span>
              </div>
            </div>

            {/* Card 1: Buyer Information */}
            <div className="reserve-card">
              <div style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: 600, color: '#fff' }}>
                  1. Buyer information
                </h2>
                <span className="reserve-tag">Encrypted dossier</span>
              </div>
              <p className="reserve-sub" style={{ marginBottom: '24px' }}>
                Please provide primary contact information for verification and scheduling.
              </p>

              <form id="reserve-form" onSubmit={handleConfirmReservation} noValidate>
                <div className="reserve-row">
                  <div className="reserve-field">
                    <label className="form-label" htmlFor="buyer-name">
                      Full name *
                    </label>
                    <input
                      type="text"
                      id="buyer-name"
                      name="buyerName"
                      className="auth-input-dark"
                      placeholder="e.g. Eduardo Montinola"
                      autoComplete="name"
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="reserve-field">
                    <label className="form-label" htmlFor="buyer-email">
                      Email address *
                    </label>
                    <input
                      type="email"
                      id="buyer-email"
                      name="buyerEmail"
                      className="auth-input-dark"
                      placeholder="you@example.com"
                      autoComplete="email"
                      value={buyerEmail}
                      onChange={(e) => setBuyerEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="reserve-row" style={{ marginTop: '16px' }}>
                  <div className="reserve-field">
                    <label className="form-label" htmlFor="buyer-phone">
                      Mobile number (ph) *
                    </label>
                    <div className="reserve-phone">
                      <span className="reserve-phone-prefix">+63</span>
                      <input
                        type="tel"
                        id="buyer-phone"
                        name="buyerPhone"
                        className="auth-input-dark"
                        placeholder="9XX XXX XXXX"
                        autoComplete="tel"
                        value={buyerPhone}
                        onChange={(e) => setBuyerPhone(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <fieldset className="contact-choice">
                      <legend className="form-label">Preferred contact method</legend>
                      <div className="contact-choice-row">
                        <input
                          type="radio"
                          id="contact-phone"
                          name="contactMethod"
                          value="phone"
                          checked={contactMethod === 'phone'}
                          onChange={() => setContactMethod('phone')}
                        />
                        <label htmlFor="contact-phone">
                          <span className="material-symbols-outlined">call</span>Phone
                        </label>

                        <input
                          type="radio"
                          id="contact-whatsapp"
                          name="contactMethod"
                          value="whatsapp"
                          checked={contactMethod === 'whatsapp'}
                          onChange={() => setContactMethod('whatsapp')}
                        />
                        <label htmlFor="contact-whatsapp">
                          <span className="material-symbols-outlined">chat</span>WhatsApp
                        </label>

                        <input
                          type="radio"
                          id="contact-email"
                          name="contactMethod"
                          value="email"
                          checked={contactMethod === 'email'}
                          onChange={() => setContactMethod('email')}
                        />
                        <label htmlFor="contact-email">
                          <span className="material-symbols-outlined">mail</span>Email
                        </label>
                      </div>
                    </fieldset>
                  </div>
                </div>

                <div className="reserve-field" style={{ marginTop: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label className="form-label" htmlFor="buyer-notes">
                      Special requests or notes (optional)
                    </label>
                    <span className="reserve-charhint">Max 250 chars</span>
                  </div>
                  <textarea
                    className="reserve-textarea"
                    id="buyer-notes"
                    name="notes"
                    rows={3}
                    maxLength={250}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Specify preferred test drive time, gate access details, or mechanic inspection requirements..."
                  ></textarea>
                </div>
              </form>
            </div>

            {/* Card 2: Simulated Holding Deposit */}
            <div className="reserve-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: 600, color: '#fff' }}>
                  2. Simulated holding deposit
                </h2>
                <span className="compare-badge-pill tier-tag" style={{ fontSize: '9px' }}>
                  Simulated - No Real Payment Processed
                </span>
              </div>
              <p className="reserve-sub" style={{ marginBottom: '24px' }}>
                Locks the vehicle exclusively in your name for 48 hours.
              </p>

              <div className="reserve-deposit-box">
                <div>
                  <div className="reserve-micro">Deposit rate (2.0% of vehicle valuation)</div>
                  <div className="reserve-footnote" style={{ marginTop: '2px' }}>
                    Calculated automatically based on <span>₱{carPrice.toLocaleString('en-PH')}</span> cash list price
                  </div>
                </div>
                <div className="reserve-deposit-figure">
                  <span className="reserve-micro">Holding Fee:</span>
                  <span className="reserve-deposit-value" id="deposit-amount">
                    ₱{depositAmount.toLocaleString('en-PH')}
                  </span>
                  <span className="reserve-micro">PHP</span>
                </div>
              </div>

              <div className="reserve-micro-strong" style={{ marginBottom: '12px' }}>
                Select simulated payment channel
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '20px' }}>
                <div
                  className={`channel-card ${paymentChannel === 'card' ? 'is-selected' : ''}`}
                  onClick={() => setPaymentChannel('card')}
                  style={{ cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '20px', color: '#fff' }}>
                      credit_card
                    </span>
                    <span className="material-symbols-outlined" style={{ fontSize: '14px', color: '#fff' }}>
                      {paymentChannel === 'card' ? 'radio_button_checked' : 'radio_button_unchecked'}
                    </span>
                  </div>
                  <div className="channel-title" style={{ marginBottom: '2px' }}>
                    Credit / Debit Card
                  </div>
                  <div className="channel-sub">Visa, Mastercard, JCB</div>
                </div>

                <div
                  className={`channel-card ${paymentChannel === 'ewallet' ? 'is-selected' : ''}`}
                  onClick={() => setPaymentChannel('ewallet')}
                  style={{ cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '20px', color: '#9ca3af' }}>
                      account_balance_wallet
                    </span>
                    <span className="material-symbols-outlined" style={{ fontSize: '14px', color: '#6b7280' }}>
                      {paymentChannel === 'ewallet' ? 'radio_button_checked' : 'radio_button_unchecked'}
                    </span>
                  </div>
                  <div className="channel-title" style={{ marginBottom: '2px' }}>
                    Philippine E-Wallet
                  </div>
                  <div className="channel-sub">GCash, Maya QR Ph</div>
                </div>

                <div
                  className={`channel-card ${paymentChannel === 'bank' ? 'is-selected' : ''}`}
                  onClick={() => setPaymentChannel('bank')}
                  style={{ cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '20px', color: '#9ca3af' }}>
                      account_balance
                    </span>
                    <span className="material-symbols-outlined" style={{ fontSize: '14px', color: '#6b7280' }}>
                      {paymentChannel === 'bank' ? 'radio_button_checked' : 'radio_button_unchecked'}
                    </span>
                  </div>
                  <div className="channel-title" style={{ marginBottom: '2px' }}>
                    Direct Bank Wire
                  </div>
                  <div className="channel-sub">BDO, BPI, Metrobank</div>
                </div>
              </div>

              <div className="reserve-footnote" style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>
                  lock
                </span>
                <span>Test environment active; no real money is debited during this simulated transaction.</span>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label className="checkbox-label reserve-consent" style={{ alignItems: 'flex-start', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    id="terms"
                    name="terms"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    style={{ accentColor: '#fff', marginTop: '3px' }}
                  />
                  <span>
                    I understand this reservation expires in 48 hours. If the remaining balance or dealership purchase
                    contract is not confirmed within the 48-hour window, the vehicle allocation is automatically released
                    back to the verified public showroom.
                  </span>
                </label>
              </div>

              {error && (
                <p
                  id="reserve-alert"
                  className="reserve-alert"
                  role="alert"
                  style={{
                    display: 'block',
                    padding: '12px',
                    borderRadius: '8px',
                    marginBottom: '16px',
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#f87171',
                    fontSize: '12px',
                  }}
                >
                  {error}
                </p>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Link to={`/cars/${carId}`} className="reserve-back" style={{ textDecoration: 'none' }}>
                  &larr; BACK TO CAR
                </Link>

                <button
                  type="button"
                  id="confirm-reservation"
                  className="btn-auth-white"
                  onClick={handleConfirmReservation}
                  disabled={reserveMutation.isPending}
                  style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                >
                  <span>{reserveMutation.isPending ? 'Processing Hold...' : 'Confirm Reservation'}</span>
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                    arrow_forward
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Allocation Summary Column */}
          <div className="reserve-summary-col">
            <div
              style={{
                background: '#ffffff',
                borderRadius: '16px',
                overflow: 'hidden',
                color: '#111827',
                boxShadow: '0 30px 80px rgba(0,0,0,0.8)',
                marginBottom: '16px',
              }}
            >
              <div
                style={{
                  padding: '24px 28px 16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: '1px solid #f3f4f6',
                }}
              >
                <span className="summary-kicker">Allocation summary</span>
                <span
                  className="stock-tag"
                  style={{ padding: '4px 10px', background: '#111827', color: '#fff', borderRadius: '9999px' }}
                >
                  Stock #<span id="summary-stock">{car?.stockNo || 'KB-2026'}</span>
                </span>
              </div>

              {/* Car Photo */}
              <div style={{ position: 'relative', height: '180px' }}>
                <img
                  id="summary-image"
                  src={car?.primaryImage || '/assets/car-innova.png'}
                  alt={title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div style={{ position: 'absolute', bottom: '10px', left: '10px' }}>
                  <span id="summary-assurance" className="summary-photo-badge">
                    160-POINT PASS &middot; CERTIFIED CLEAN TITLE
                  </span>
                </div>
              </div>

              <div className="summary-body" style={{ padding: '24px 28px' }}>
                <div
                  id="summary-category"
                  style={{
                    fontFamily: 'var(--font-label)',
                    fontSize: '10px',
                    fontWeight: 600,
                    color: '#6b7280',
                    marginBottom: '4px',
                  }}
                >
                  {car?.bodyLabel || 'SUV'} &middot; {car?.transmissionLabel || 'AUTOMATIC'}
                </div>
                <h3
                  id="summary-title"
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: '18px',
                    fontWeight: 600,
                    color: '#111827',
                    marginBottom: '16px',
                  }}
                >
                  {title}
                </h3>

                {/* 3 Specs Pills */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '20px' }}>
                  <div style={{ background: '#374151', color: '#fff', borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '9px', opacity: 0.7 }}>Year</div>
                    <div style={{ fontSize: '12px', fontWeight: 600 }} id="summary-year">
                      {car?.year}
                    </div>
                  </div>
                  <div style={{ background: '#374151', color: '#fff', borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '9px', opacity: 0.7 }}>Mileage</div>
                    <div style={{ fontSize: '12px', fontWeight: 600 }} id="summary-mileage">
                      {car?.mileageLabel || `${car?.mileageKm || 0} km`}
                    </div>
                  </div>
                  <div style={{ background: '#374151', color: '#fff', borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '9px', opacity: 0.7 }}>Gearbox</div>
                    <div style={{ fontSize: '12px', fontWeight: 600 }} id="summary-gearbox">
                      {car?.transmissionLabel || 'Auto'}
                    </div>
                  </div>
                </div>

                {/* Financial breakdown table */}
                <div className="summary-row" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Agreed Vehicle Price:</span>
                    <strong style={{ color: '#111827' }} id="summary-price">
                      ₱{carPrice.toLocaleString('en-PH')}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Reservation Down Payment (2%):</span>
                    <strong style={{ color: '#111827' }} id="summary-deposit">
                      - ₱{depositAmount.toLocaleString('en-PH')}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>LTO Transfer &amp; Processing Fee:</span>
                    <strong style={{ color: '#111827' }}>₱0 (Included)</strong>
                  </div>
                  <div style={{ height: '1px', background: '#e5e7eb', margin: '4px 0' }}></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px' }}>
                    <strong className="summary-balance-label">Remaining balance:</strong>
                    <span
                      style={{
                        fontFamily: 'var(--font-heading)',
                        fontSize: '20px',
                        fontWeight: 600,
                        color: '#111827',
                      }}
                      id="summary-balance"
                    >
                      ₱{remainingBalance.toLocaleString('en-PH')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Lower Dark Hold Box */}
              <div
                style={{
                  background: '#111317',
                  color: '#fff',
                  padding: '20px 28px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '14px',
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: '22px', color: '#fff', flexShrink: 0, marginTop: '2px' }}
                >
                  timer
                </span>
                <div>
                  <div className="summary-hold-title">48-Hour reservation hold</div>
                  <div style={{ fontSize: '11px', color: '#9ca3af', lineHeight: 1.5 }}>
                    Upon confirmation, this vehicle is taken off the market and held in our showroom. You will have
                    exactly <strong>48:00:00</strong> to complete inspection and contract settlement.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
