import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useBodyClass } from '../hooks/useBodyClass';
import { Car } from '../types';

export const TestDrivePage: React.FC = () => {
  useBodyClass('td-page-body');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const carId = Number(searchParams.get('carId')) || 1;

  const [fullName, setFullName] = useState(user?.fullName || user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  const [preferredTime, setPreferredTime] = useState('10:00');
  const [driverLicense, setDriverLicense] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Fetch car details
  const { data: car, isLoading } = useQuery({
    queryKey: ['test-drive-car', carId],
    queryFn: () => api.cars.get(carId),
  });

  const testDriveMutation = useMutation({
    mutationFn: () =>
      api.testDrives.book({
        carId,
        buyerName: fullName.trim(),
        buyerEmail: email.trim(),
        buyerPhone: phone.trim(),
        scheduledAt: `${preferredDate}T${preferredTime}:00`,
        notes: notes.trim() || undefined,
      }),
    onSuccess: (data: any) => {
      const ref = data?.testDrive?.reference || data?.reference || '#KB-TD-2026';
      navigate(`/booking-confirmation?reference=${encodeURIComponent(ref)}`);
    },
    onError: (err: any) => {
      setError(err?.message || 'Failed to book test drive. Please check your slot selection.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      setError('Please provide your complete contact details.');
      return;
    }

    testDriveMutation.mutate();
  };

  if (isLoading) {
    return (
      <div style={{ padding: '80px 20px', textAlign: 'center', color: '#9ca3af', minHeight: '60vh' }}>
        Preparing vehicle test-drive dossier...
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
      {/* Hero Header */}
      <section className="td-hero">
        <div className="td-protocol-badge">
          <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>
            speed
          </span>
          <span>CONCIERGE TRIAL PROTOCOL &bull; 60-MINUTE UNHURRIED DRIVE</span>
        </div>
        <h1 className="td-hero-title">Schedule Your Private Test Drive</h1>
        <p className="td-hero-sub">
          Experience verified engineering on open circuit or scenic Batangas routes with an assigned atelier
          specialist.
        </p>
      </section>

      {/* Two-Column Primary Workspace Grid */}
      <main className="td-workspace-container" style={{ paddingBottom: '80px' }}>
        <div className="td-workspace-grid">
          {/* LEFT COLUMN: Vehicle Telemetry & Atelier Guidance (5 Cols) */}
          <aside>
            <div className="td-car-display-card">
              <div className="td-card-header-badge">
                <div className="td-badge-pill">
                  <span className="td-badge-dot"></span>
                  <span>TIER-1 VERIFIED PASS &bull; LOT #{car?.stockNo || '088'}</span>
                </div>
                <span className="td-atelier-code">CJM-ATELIER-PH</span>
              </div>

              <div className="td-car-img-wrap">
                <img
                  src={car?.primaryImage || '/assets/car-innova.png'}
                  alt={title}
                  id="td-car-img"
                  className="td-car-img"
                />
              </div>

              <div>
                <h2 className="td-car-title" id="td-car-title">
                  {title}
                </h2>
                <div className="td-car-specs-strip" id="td-car-specs">
                  <span>{car?.transmissionLabel || 'Automatic'}</span> &bull;{' '}
                  <span>{car?.fuelLabel || 'Diesel'}</span> &bull;{' '}
                  <span>{car?.mileageLabel || `${car?.mileageKm || 0} KM`}</span>
                </div>
              </div>

              <div className="td-valuation-matrix">
                <div>
                  <span className="td-val-eyebrow">CASH OUTRIGHT VALUATION</span>
                  <div className="td-val-cash" id="td-val-cash">
                    {car?.priceLabel || `₱${Number(car?.price || 0).toLocaleString('en-PH')}`}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className="td-val-eyebrow">BESPOKE FINANCING</span>
                  <div className="td-val-finance" id="td-val-finance">
                    Est. ₱{Math.round(Number(car?.price || 0) * 0.024).toLocaleString('en-PH')}/mo
                  </div>
                </div>
              </div>

              <div className="td-location-box">
                <span className="material-symbols-outlined" style={{ fontSize: '18px', color: '#111' }}>
                  pin_drop
                </span>
                <div>
                  <div className="td-location-title">Batangas Flagship Pavilion</div>
                  <div className="td-location-address">Calayaan, Sta. Teresita, Batangas</div>
                  <div style={{ fontSize: '10px', color: '#555', marginTop: '2px' }}>
                    Or VIP Doorstep Delivery in Metro Manila
                  </div>
                </div>
              </div>
            </div>

            {/* Protocol & Preparation Panel */}
            <div className="td-protocol-panel" style={{ marginTop: '20px' }}>
              <h3 className="td-protocol-title">Test Drive Protocol &amp; Preparation</h3>

              <div className="td-protocol-item">
                <div className="td-protocol-icon-box">
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                    timer
                  </span>
                </div>
                <div>
                  <h4 className="td-protocol-item-title">DURATION</h4>
                  <p className="td-protocol-item-desc">
                    60 minutes unhurried dynamic drive spanning highway grade and urban elevation circuits.
                  </p>
                </div>
              </div>

              <div className="td-protocol-item">
                <div className="td-protocol-icon-box">
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                    badge
                  </span>
                </div>
                <div>
                  <h4 className="td-protocol-item-title">REQUIRED CREDENTIALS</h4>
                  <p className="td-protocol-item-desc">
                    Valid Philippine or International Driver's License and secondary government photo ID.
                  </p>
                </div>
              </div>
            </div>
          </aside>

          {/* RIGHT COLUMN: Booking Form */}
          <div className="td-form-card">
            <h2 className="td-form-title">Concierge Reservation Details</h2>
            <p className="td-form-subtitle">
              Select your preferred appointment window. Our liaison concierge confirms availability within two hours.
            </p>

            {error && (
              <div
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  marginBottom: '20px',
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#f87171',
                  fontSize: '12px',
                }}
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div className="auth-field">
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    className="auth-input-dark"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Maria Santos"
                    style={{ width: '100%', padding: '12px' }}
                    required
                  />
                </div>
                <div className="auth-field">
                  <label className="form-label">Email Address *</label>
                  <input
                    type="email"
                    className="auth-input-dark"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.ph"
                    style={{ width: '100%', padding: '12px' }}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div className="auth-field">
                  <label className="form-label">Mobile Number (ph) *</label>
                  <input
                    type="tel"
                    className="auth-input-dark"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09XXXXXXXXX"
                    style={{ width: '100%', padding: '12px' }}
                    required
                  />
                </div>
                <div className="auth-field">
                  <label className="form-label">Driver's License No. (Optional)</label>
                  <input
                    type="text"
                    className="auth-input-dark"
                    value={driverLicense}
                    onChange={(e) => setDriverLicense(e.target.value)}
                    placeholder="N01-XX-XXXXXX"
                    style={{ width: '100%', padding: '12px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div className="auth-field">
                  <label className="form-label">Preferred Date *</label>
                  <input
                    type="date"
                    className="auth-input-dark"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    style={{ width: '100%', padding: '12px' }}
                    required
                  />
                </div>
                <div className="auth-field">
                  <label className="form-label">Preferred Time Window *</label>
                  <select
                    className="auth-input-dark"
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    style={{ width: '100%', padding: '12px' }}
                  >
                    <option value="09:00">09:00 AM (Morning Route)</option>
                    <option value="11:00">11:00 AM (Late Morning)</option>
                    <option value="14:00">02:00 PM (Afternoon Circuit)</option>
                    <option value="16:00">04:00 PM (Golden Hour Sunset Drive)</option>
                  </select>
                </div>
              </div>

              <div className="auth-field" style={{ marginBottom: '24px' }}>
                <label className="form-label">Route Preferences / Requests</label>
                <textarea
                  className="auth-input-dark"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Specify if you prefer highway acceleration, suspension testing, or steep hill climbing tests..."
                  style={{ width: '100%', padding: '12px', resize: 'vertical' }}
                ></textarea>
              </div>

              <button
                type="submit"
                className="btn-auth-white"
                disabled={testDriveMutation.isPending}
                style={{ width: '100%', padding: '14px', fontSize: '13px', cursor: 'pointer' }}
              >
                {testDriveMutation.isPending ? 'Confirming Concierge Slot...' : 'Confirm Test Drive Appointment'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};
