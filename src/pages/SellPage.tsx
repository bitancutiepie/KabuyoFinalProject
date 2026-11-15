import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const SellPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Form states
  const [brand, setBrand] = useState('Toyota');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('2021');
  const [mileageKm, setMileageKm] = useState('35000');
  const [bodyType, setBodyType] = useState('SUV');
  const [transmission, setTransmission] = useState('automatic');
  const [fuelType, setFuelType] = useState('diesel');
  const [askingPrice, setAskingPrice] = useState('850000');

  const [sellerName, setSellerName] = useState(user?.fullName || user?.full_name || '');
  const [sellerEmail, setSellerEmail] = useState(user?.email || '');
  const [sellerPhone, setSellerPhone] = useState('');
  const [locationCity, setLocationCity] = useState('Batangas');
  const [conditionNotes, setConditionNotes] = useState('');

  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [successRef, setSuccessRef] = useState<string | null>(null);

  // Commission breakdown
  const priceNum = Number(askingPrice) || 0;
  const commission = Math.round(priceNum * 0.065);
  const netPayout = priceNum - commission;

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedPhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const sellMutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append('brand', brand);
      formData.append('model', model.trim());
      formData.append('year', year);
      formData.append('mileageKm', mileageKm);
      formData.append('bodyType', bodyType);
      formData.append('transmission', transmission);
      formData.append('fuelType', fuelType);
      formData.append('askingPrice', askingPrice);
      formData.append('sellerName', sellerName.trim());
      formData.append('sellerEmail', sellerEmail.trim());
      formData.append('sellerPhone', sellerPhone.trim());
      formData.append('locationCity', locationCity.trim());
      if (conditionNotes.trim()) formData.append('conditionNotes', conditionNotes.trim());
      if (selectedPhoto) formData.append('photo', selectedPhoto);

      return api.consignments.submit(formData);
    },
    onSuccess: (data: any) => {
      const ref = data?.consignment?.reference || data?.reference || '#KB-SUB-2026';
      setSuccessRef(ref);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    onError: (err: any) => {
      setError(err?.message || 'Failed to submit consignment. Please verify all required fields.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!model.trim()) {
      setError('Vehicle model name is required.');
      return;
    }
    if (!sellerName.trim() || !sellerEmail.trim() || !sellerPhone.trim()) {
      setError('Please provide complete seller contact details.');
      return;
    }
    if (!selectedPhoto) {
      setError('Please upload at least one vehicle photo for verification.');
      return;
    }

    sellMutation.mutate();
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
      {/* Page Hero */}
      <div className="sell-hero">
        <div className="sell-hero-copy">
          <p className="sell-hero-eyebrow">
            <span className="ph ph-car" aria-hidden="true"></span>KaBuyo consignment
          </p>

          <h1 className="sell-hero-title">
            Sell your car<br />With confidence
          </h1>
          <p className="sell-hero-sub">
            Submit your vehicle details to CJM Auto Garage. We will review your request and guide you through the next
            steps.
          </p>

          <ul className="sell-hero-meta">
            <li>
              <span className="ph ph-clock" aria-hidden="true"></span>Reviewed within one business day
            </li>
            <li>
              <span className="ph ph-camera" aria-hidden="true"></span>Photo inspection dossier
            </li>
            <li>
              <span className="ph ph-chat-circle-dots" aria-hidden="true"></span>Guidance at every step
            </li>
          </ul>
        </div>

        <div className="sell-process lg-glass">
          <p className="sell-process-eyebrow">How it works</p>
          <ol className="sell-steps">
            <li className="sell-step-card">
              <span className="sell-step-num">01</span>
              <div>
                <strong>Share Your Car</strong>
                <p>Enter vehicle details and upload photos.</p>
              </div>
            </li>
            <li className="sell-step-card">
              <span className="sell-step-num">02</span>
              <div>
                <strong>Dealership Review</strong>
                <p>Our team checks your submission.</p>
              </div>
            </li>
            <li className="sell-step-card">
              <span className="sell-step-num">03</span>
              <div>
                <strong>Discuss Next Steps</strong>
                <p>Receive guidance about consignment payout.</p>
              </div>
            </li>
          </ol>
        </div>
      </div>

      {/* Seller Submission */}
      <main className="page-wrapper main-content-layout sell-page" style={{ paddingTop: '10px', paddingBottom: '80px' }}>
        <div className="sell-intro">
          <div className="sell-eyebrow">Seller submission</div>
          <h2 className="sell-title">Tell us about your vehicle</h2>
          <p className="sell-subtitle">Provide the following details so our team can assess and approve your listing.</p>
        </div>

        {successRef ? (
          <div
            className="lg-glass"
            style={{
              padding: '48px 32px',
              borderRadius: '24px',
              textAlign: 'center',
              maxWidth: '680px',
              margin: '0 auto',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'rgba(46, 204, 113, 0.2)',
                color: '#2ecc71',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 20px',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '36px' }}>
                check_circle
              </span>
            </div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', color: '#fff', marginBottom: '8px' }}>
              Consignment Dossier Received
            </h3>
            <p style={{ color: '#9ca3af', marginBottom: '24px', fontSize: '14px' }}>
              Your submission reference is <strong style={{ color: '#fff' }}>{successRef}</strong>. Our appraisal team
              at CJM Auto Garage will inspect your vehicle specs within one business day.
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn-auth-white"
                onClick={() => {
                  setSuccessRef(null);
                  setModel('');
                  setSelectedPhoto(null);
                  setPhotoPreview(null);
                }}
              >
                Submit Another Vehicle
              </button>
              <button
                type="button"
                className="btn-dashboard"
                onClick={() => navigate('/cars')}
              >
                Browse Fleet
              </button>
            </div>
          </div>
        ) : (
          <div className="sell-shell">
            {/* Progress rail */}
            <aside className="sell-rail" aria-label="Application progress">
              <div className="sell-rail-card lg-glass">
                <p className="sell-rail-eyebrow">Application</p>
                <ol className="sell-rail-steps">
                  <li>
                    <a href="#section-vehicle" className="is-active">
                      <span className="sell-rail-num">01</span>
                      <span className="sell-rail-label">Vehicle</span>
                    </a>
                  </li>
                  <li>
                    <a href="#section-photos">
                      <span className="sell-rail-num">02</span>
                      <span className="sell-rail-label">Photos</span>
                    </a>
                  </li>
                  <li>
                    <a href="#section-seller">
                      <span className="sell-rail-num">03</span>
                      <span className="sell-rail-label">Seller</span>
                    </a>
                  </li>
                </ol>
              </div>

              <div className="sell-rail-card lg-glass sell-rail-card--need">
                <p className="sell-rail-eyebrow">What you'll need</p>
                <ul className="sell-rail-needs">
                  <li>
                    <span className="ph ph-car" aria-hidden="true"></span>Year, mileage and transmission
                  </li>
                  <li>
                    <span className="ph ph-camera" aria-hidden="true"></span>Clear vehicle photo
                  </li>
                  <li>
                    <span className="ph ph-phone" aria-hidden="true"></span>Philippine mobile number
                  </li>
                </ul>
              </div>
            </aside>

            <div className="sell-shell-main">
              <div className="sell-layout sell-layout--single">
                <form id="sell-form" className="sell-widget" onSubmit={handleSubmit} noValidate>
                  {error && (
                    <div
                      style={{
                        padding: '14px',
                        borderRadius: '12px',
                        marginBottom: '24px',
                        background: 'rgba(239, 68, 68, 0.15)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        color: '#f87171',
                        fontSize: '13px',
                      }}
                    >
                      {error}
                    </div>
                  )}

                  {/* Section 1: Vehicle */}
                  <fieldset id="section-vehicle" className="sell-section">
                    <legend className="sell-section-title">
                      <span className="sell-section-num">01</span>Vehicle specifications
                    </legend>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '16px' }}>
                      <div className="auth-field">
                        <label className="form-label">Brand / Make *</label>
                        <select
                          className="auth-input-dark"
                          value={brand}
                          onChange={(e) => setBrand(e.target.value)}
                          style={{ width: '100%', padding: '12px' }}
                        >
                          {['Toyota', 'Isuzu', 'Mitsubishi', 'Honda', 'Ford', 'Nissan', 'Suzuki', 'Kia', 'Hyundai'].map(
                            (b) => (
                              <option key={b} value={b}>
                                {b}
                              </option>
                            )
                          )}
                        </select>
                      </div>

                      <div className="auth-field">
                        <label className="form-label">Model Name *</label>
                        <input
                          type="text"
                          className="auth-input-dark"
                          placeholder="e.g. Innova 2.8 V"
                          value={model}
                          onChange={(e) => setModel(e.target.value)}
                          style={{ width: '100%', padding: '12px' }}
                          required
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginTop: '16px' }}>
                      <div className="auth-field">
                        <label className="form-label">Model Year *</label>
                        <input
                          type="number"
                          className="auth-input-dark"
                          value={year}
                          onChange={(e) => setYear(e.target.value)}
                          style={{ width: '100%', padding: '12px' }}
                          required
                        />
                      </div>

                      <div className="auth-field">
                        <label className="form-label">Mileage (km) *</label>
                        <input
                          type="number"
                          className="auth-input-dark"
                          value={mileageKm}
                          onChange={(e) => setMileageKm(e.target.value)}
                          style={{ width: '100%', padding: '12px' }}
                          required
                        />
                      </div>

                      <div className="auth-field">
                        <label className="form-label">Body Architecture *</label>
                        <select
                          className="auth-input-dark"
                          value={bodyType}
                          onChange={(e) => setBodyType(e.target.value)}
                          style={{ width: '100%', padding: '12px' }}
                        >
                          {['SUV', 'MPV', 'Sedan', 'Pickup', 'Hatchback', 'Van'].map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '16px' }}>
                      <div className="auth-field">
                        <label className="form-label">Transmission</label>
                        <select
                          className="auth-input-dark"
                          value={transmission}
                          onChange={(e) => setTransmission(e.target.value)}
                          style={{ width: '100%', padding: '12px' }}
                        >
                          <option value="automatic">Automatic</option>
                          <option value="manual">Manual</option>
                        </select>
                      </div>

                      <div className="auth-field">
                        <label className="form-label">Fuel Type</label>
                        <select
                          className="auth-input-dark"
                          value={fuelType}
                          onChange={(e) => setFuelType(e.target.value)}
                          style={{ width: '100%', padding: '12px' }}
                        >
                          <option value="diesel">Diesel</option>
                          <option value="gasoline">Gasoline</option>
                        </select>
                      </div>
                    </div>

                    {/* Financial Payout Calculation */}
                    <div
                      style={{
                        marginTop: '24px',
                        padding: '20px',
                        borderRadius: '16px',
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.08)',
                      }}
                    >
                      <label className="form-label">Target Asking Price (PHP)</label>
                      <input
                        type="number"
                        className="auth-input-dark"
                        value={askingPrice}
                        onChange={(e) => setAskingPrice(e.target.value)}
                        style={{ width: '100%', padding: '12px', fontSize: '18px', fontWeight: 600, color: '#fff' }}
                        required
                      />
                      <div
                        style={{
                          marginTop: '16px',
                          display: 'grid',
                          gridTemplateColumns: 'repeat(3, 1fr)',
                          gap: '12px',
                          textAlign: 'center',
                        }}
                      >
                        <div style={{ background: '#181b21', padding: '10px', borderRadius: '10px' }}>
                          <div style={{ fontSize: '10px', color: '#9ca3af' }}>Gross Listing</div>
                          <div style={{ fontSize: '14px', fontWeight: 600, color: '#fff' }}>
                            ₱{priceNum.toLocaleString('en-PH')}
                          </div>
                        </div>
                        <div style={{ background: '#181b21', padding: '10px', borderRadius: '10px' }}>
                          <div style={{ fontSize: '10px', color: '#9ca3af' }}>KaBuyo Fee (6.5%)</div>
                          <div style={{ fontSize: '14px', fontWeight: 600, color: '#f87171' }}>
                            - ₱{commission.toLocaleString('en-PH')}
                          </div>
                        </div>
                        <div style={{ background: '#181b21', padding: '10px', borderRadius: '10px' }}>
                          <div style={{ fontSize: '10px', color: '#9ca3af' }}>Net Seller Payout (93.5%)</div>
                          <div style={{ fontSize: '14px', fontWeight: 600, color: '#2ecc71' }}>
                            ₱{netPayout.toLocaleString('en-PH')}
                          </div>
                        </div>
                      </div>
                    </div>
                  </fieldset>

                  {/* Section 2: Photos */}
                  <fieldset id="section-photos" className="sell-section" style={{ marginTop: '36px' }}>
                    <legend className="sell-section-title">
                      <span className="sell-section-num">02</span>Vehicle photography
                    </legend>
                    <p style={{ fontSize: '12px', color: '#9ca3af', margin: '8px 0 16px' }}>
                      Upload a high-resolution photo showing the vehicle's exterior condition.
                    </p>

                    <div
                      style={{
                        border: '2px dashed rgba(255,255,255,0.18)',
                        borderRadius: '16px',
                        padding: '32px 20px',
                        textAlign: 'center',
                        background: 'rgba(255,255,255,0.015)',
                        cursor: 'pointer',
                      }}
                      onClick={() => document.getElementById('photo-upload-input')?.click()}
                    >
                      <input
                        id="photo-upload-input"
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={handlePhotoChange}
                      />
                      {photoPreview ? (
                        <div>
                          <img
                            src={photoPreview}
                            alt="Vehicle preview"
                            style={{
                              maxWidth: '280px',
                              maxHeight: '180px',
                              borderRadius: '12px',
                              margin: '0 auto 12px',
                              objectFit: 'cover',
                            }}
                          />
                          <p style={{ fontSize: '12px', color: '#2ecc71' }}>Photo selected. Click to change.</p>
                        </div>
                      ) : (
                        <div>
                          <span className="material-symbols-outlined" style={{ fontSize: '36px', color: '#9ca3af', marginBottom: '8px' }}>
                            add_a_photo
                          </span>
                          <p style={{ color: '#fff', fontSize: '13px', fontWeight: 600, margin: '4px 0' }}>
                            Click to upload vehicle photo
                          </p>
                          <span style={{ fontSize: '11px', color: '#9ca3af' }}>JPG, PNG or WEBP up to 10MB</span>
                        </div>
                      )}
                    </div>
                  </fieldset>

                  {/* Section 3: Seller Contact */}
                  <fieldset id="section-seller" className="sell-section" style={{ marginTop: '36px' }}>
                    <legend className="sell-section-title">
                      <span className="sell-section-num">03</span>Seller information
                    </legend>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '16px' }}>
                      <div className="auth-field">
                        <label className="form-label">Full Name *</label>
                        <input
                          type="text"
                          className="auth-input-dark"
                          placeholder="e.g. Maria Santos"
                          value={sellerName}
                          onChange={(e) => setSellerName(e.target.value)}
                          style={{ width: '100%', padding: '12px' }}
                          required
                        />
                      </div>

                      <div className="auth-field">
                        <label className="form-label">Email Address *</label>
                        <input
                          type="email"
                          className="auth-input-dark"
                          placeholder="seller@domain.ph"
                          value={sellerEmail}
                          onChange={(e) => setSellerEmail(e.target.value)}
                          style={{ width: '100%', padding: '12px' }}
                          required
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '16px' }}>
                      <div className="auth-field">
                        <label className="form-label">Mobile Number *</label>
                        <input
                          type="tel"
                          className="auth-input-dark"
                          placeholder="09XXXXXXXXX"
                          value={sellerPhone}
                          onChange={(e) => setSellerPhone(e.target.value)}
                          style={{ width: '100%', padding: '12px' }}
                          required
                        />
                      </div>

                      <div className="auth-field">
                        <label className="form-label">Viewing Location *</label>
                        <input
                          type="text"
                          className="auth-input-dark"
                          placeholder="e.g. Sta. Teresita, Batangas"
                          value={locationCity}
                          onChange={(e) => setLocationCity(e.target.value)}
                          style={{ width: '100%', padding: '12px' }}
                          required
                        />
                      </div>
                    </div>

                    <div className="auth-field" style={{ marginTop: '16px' }}>
                      <label className="form-label">Notes &amp; Vehicle History (Optional)</label>
                      <textarea
                        className="auth-input-dark"
                        rows={3}
                        placeholder="Mention any custom accessories, service history records, or clean title remarks..."
                        value={conditionNotes}
                        onChange={(e) => setConditionNotes(e.target.value)}
                        style={{ width: '100%', padding: '12px', resize: 'vertical' }}
                      ></textarea>
                    </div>
                  </fieldset>

                  <div style={{ marginTop: '36px', display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="submit"
                      className="btn-auth-white"
                      disabled={sellMutation.isPending}
                      style={{ cursor: 'pointer', padding: '14px 28px', fontSize: '13px' }}
                    >
                      {sellMutation.isPending ? 'Transmitting Dossier...' : 'Submit Consignment Dossier'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
