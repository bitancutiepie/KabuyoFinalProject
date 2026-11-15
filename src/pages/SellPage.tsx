import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useBodyClass } from '../hooks/useBodyClass';

const VEHICLE_DATA: Record<string, string[]> = {
  Toyota: ['Vios', 'Innova', 'Fortuner', 'Hilux', 'Wigo', 'Raize', 'Avanza', 'Rush', 'Corolla Altis', 'Camry', 'Hiace', 'Land Cruiser Prado'],
  Mitsubishi: ['Montero Sport', 'Adventure', 'Xpander', 'Mirage', 'L300', 'Strada', 'Pajero', 'Outlander'],
  Isuzu: ['Sportivo', 'D-Max', 'mu-X', 'Crosswind', 'Trooper'],
  Honda: ['City', 'Civic', 'CR-V', 'BR-V', 'Brio', 'HR-V', 'Accord', 'Jazz'],
  Nissan: ['Navara', 'Terra', 'Almera', 'Urvan', 'Kicks', 'X-Trail'],
  Ford: ['Ranger', 'Everest', 'Territory', 'EcoSport', 'Fiesta', 'Focus'],
  Hyundai: ['Starex', 'Tucson', 'Accent', 'Santa Fe', 'Creta', 'Kona'],
  Kia: ['Seltos', 'Sportage', 'Stonic', 'Soluto', 'Carnival', 'Picanto'],
  Suzuki: ['Ertiga', 'Vitara', 'Jimny', 'Swift', 'Dzire', 'Celerio', 'APV'],
  Mazda: ['Mazda2', 'Mazda3', 'CX-3', 'CX-5', 'CX-8', 'BT-50'],
  Chevrolet: ['Trailblazer', 'Colorado', 'Spark', 'Sail', 'Captiva'],
  Subaru: ['Forester', 'XV', 'Outback', 'Impreza', 'WRX'],
  MG: ['ZS', 'HS', '5', 'RX5'],
  Geely: ['Coolray', 'Azkarra', 'Okavango', 'Emgrand'],
  BYD: ['Atto 3', 'Dolphin', 'Seal', 'Tang'],
};

const PHOTO_SHOTS = [
  { id: 'front-three-quarter', title: 'Front three-quarter', guide: { x: 15, y: 9 }, tip: 'Stand about 3 m off the front corner at eye level and keep the whole front and one side in frame.' },
  { id: 'front-straight', title: 'Front straight-on', guide: { x: 50, y: 6 }, tip: 'Center the car and fill the frame with its full width, headlights clearly visible.' },
  { id: 'engine-bay', title: 'Engine bay', guide: { x: 50, y: 18 }, tip: 'Open the hood and frame the whole engine bay from above the grille.' },
  { id: 'dashboard', title: 'Dashboard + odometer', guide: { x: 50, y: 33 }, tip: 'Turn the ignition on, avoid glare, and make sure the odometer digits are readable.' },
  { id: 'interior', title: 'Interior / seats', guide: { x: 50, y: 47 }, tip: 'Open a door, use daylight, and show the front and rear seats.' },
  { id: 'driver-side', title: 'Driver side profile', guide: { x: 8, y: 56 }, tip: 'Step back until both wheels and the whole side are in frame; hold the camera level.' },
  { id: 'passenger-side', title: 'Passenger side profile', guide: { x: 92, y: 56 }, tip: 'Repeat from the other side, showing both wheels and the full length.' },
  { id: 'rear-three-quarter', title: 'Rear three-quarter', guide: { x: 85, y: 88 }, tip: 'Shoot from a rear corner so the tail lights, bumper, and one side are visible.' },
  { id: 'rear-straight', title: 'Rear straight-on', guide: { x: 50, y: 94 }, tip: 'Face the rear squarely, keep the camera level, and show the plate area.' },
  { id: 'wheels', title: 'Wheels / tires', guide: { x: 22, y: 76 }, tip: 'Take a close-up of the tread and rim; repeat for each wheel if possible.' },
];

const DRAFT_KEY = 'kabuyo-sell-draft-v1';

function makeRef() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `KBY-${ymd}-${rand}`;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 }).format(amount || 0);
}

export const SellPage: React.FC = () => {
  useBodyClass('', {
    backgroundColor: '#0b0c0e',
    backgroundImage: "url('/assets/figma-radial-bg.png')",
    backgroundSize: 'cover',
    backgroundAttachment: 'fixed',
    backgroundPosition: 'center top',
  });

  const navigate = useNavigate();

  // Vehicle info state
  const [brand, setBrand] = useState('');
  const [brandOther, setBrandOther] = useState('');
  const [model, setModel] = useState('');
  const [modelOther, setModelOther] = useState('');
  const [year, setYear] = useState('');
  const [mileage, setMileage] = useState('');
  const [transmission, setTransmission] = useState('');
  const [transmissionOther, setTransmissionOther] = useState('');
  const [fuel, setFuel] = useState('');
  const [fuelOther, setFuelOther] = useState('');
  const [condition, setCondition] = useState('');
  const [accident, setAccident] = useState('');
  const [owners, setOwners] = useState('');
  const [records, setRecords] = useState('');
  const [issues, setIssues] = useState('');
  const [priceRaw, setPriceRaw] = useState('');

  // Seller info state
  const [sellerName, setSellerName] = useState('');
  const [sellerContact, setSellerContact] = useState('');
  const [sellerEmail, setSellerEmail] = useState('');
  const [consent, setConsent] = useState(false);

  // Photos state: mapping shotId -> { file: File, url: string }
  const [photos, setPhotos] = useState<Record<string, { file: File; url: string }>>({});
  const [targetShot, setTargetShot] = useState<string | null>(null);

  // Meta state
  const [refId] = useState(() => makeRef());
  const [preparedDate] = useState(() =>
    new Date().toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' })
  );
  const [draftStatus, setDraftStatus] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState<string | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Active step rail tracking
  const [activeStep, setActiveStep] = useState('section-vehicle');

  // Load draft on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const d = JSON.parse(saved);
        if (d.brand) setBrand(d.brand);
        if (d.brandOther) setBrandOther(d.brandOther);
        if (d.model) setModel(d.model);
        if (d.modelOther) setModelOther(d.modelOther);
        if (d.year) setYear(d.year);
        if (d.mileage) setMileage(d.mileage);
        if (d.transmission) setTransmission(d.transmission);
        if (d.transmissionOther) setTransmissionOther(d.transmissionOther);
        if (d.fuel) setFuel(d.fuel);
        if (d.fuelOther) setFuelOther(d.fuelOther);
        if (d.condition) setCondition(d.condition);
        if (d.accident) setAccident(d.accident);
        if (d.owners) setOwners(d.owners);
        if (d.records) setRecords(d.records);
        if (d.issues) setIssues(d.issues);
        if (d.price) setPriceRaw(d.price);
        if (d.sellerName) setSellerName(d.sellerName);
        if (d.sellerContact) setSellerContact(d.sellerContact);
        if (d.sellerEmail) setSellerEmail(d.sellerEmail);
        if (d.consent !== undefined) setConsent(Boolean(d.consent));
        setDraftStatus('Draft restored. Photos must be added again.');
      }
    } catch {
      // ignore
    }
  }, []);

  // Auto-save draft on changes (excluding photos)
  useEffect(() => {
    const d = {
      brand,
      brandOther,
      model,
      modelOther,
      year,
      mileage,
      transmission,
      transmissionOther,
      fuel,
      fuelOther,
      condition,
      accident,
      owners,
      records,
      issues,
      price: priceRaw,
      sellerName,
      sellerContact,
      sellerEmail,
      consent,
    };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    } catch {
      // ignore
    }
  }, [
    brand,
    brandOther,
    model,
    modelOther,
    year,
    mileage,
    transmission,
    transmissionOther,
    fuel,
    fuelOther,
    condition,
    accident,
    owners,
    records,
    issues,
    priceRaw,
    sellerName,
    sellerContact,
    sellerEmail,
    consent,
  ]);

  // Price calculations
  const grossPrice = Number(priceRaw.replace(/[^\d]/g, '')) || 0;
  const commission = grossPrice * 0.065;
  const netPayout = grossPrice - commission;

  // Effective brand/model labels
  const effectiveBrand = brand === '__other' ? brandOther : brand;
  const effectiveModel = (brand === '__other' || model === '__other') ? modelOther : model;
  const effectiveTrans = transmission === '__other' ? transmissionOther : transmission;
  const effectiveFuel = fuel === '__other' ? fuelOther : fuel;

  // Save draft explicitly
  const handleSaveDraft = () => {
    const d = {
      brand,
      brandOther,
      model,
      modelOther,
      year,
      body,
      mileage,
      transmission,
      transmissionOther,
      fuel,
      fuelOther,
      condition,
      accident,
      owners,
      records,
      issues,
      price: priceRaw,
      sellerName,
      sellerContact,
      sellerEmail,
      consent,
    };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
      setDraftStatus('Draft saved in this browser. Photos are not stored — re-add them if you reload.');
    } catch {
      setDraftStatus('This browser could not save the draft.');
    }
  };

  // Photo handlers
  const handlePhotoSelect = (shotId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setDraftStatus('Please choose an image file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setDraftStatus('That photo is over 10 MB. Please choose a smaller one.');
      return;
    }

    if (photos[shotId]) {
      URL.revokeObjectURL(photos[shotId].url);
    }

    const url = URL.createObjectURL(file);
    setPhotos((prev) => ({ ...prev, [shotId]: { file, url } }));
    setDraftStatus('');
  };

  const handlePhotoRemove = (shotId: string) => {
    if (photos[shotId]) {
      URL.revokeObjectURL(photos[shotId].url);
      setPhotos((prev) => {
        const next = { ...prev };
        delete next[shotId];
        return next;
      });
    }
    if (fileInputRefs.current[shotId]) {
      fileInputRefs.current[shotId]!.value = '';
    }
  };

  const triggerUpload = (shotId: string) => {
    setTargetShot(shotId);
    setTimeout(() => setTargetShot(null), 1200);
    fileInputRefs.current[shotId]?.click();
  };

  // Missing items calculation
  const missingItems = useMemo(() => {
    const items: string[] = [];
    if (!effectiveBrand) items.push('Car brand');
    if (!effectiveModel) items.push('Car model');
    if (!year) items.push('Model year');
    if (!mileage) items.push('Mileage');
    if (!effectiveTrans) items.push('Transmission');
    if (!effectiveFuel) items.push('Fuel type');
    if (grossPrice <= 0) items.push('Desired selling price');
    const missingPhotosCount = PHOTO_SHOTS.filter((s) => !photos[s.id]).length;
    if (missingPhotosCount > 0) {
      items.push(`${missingPhotosCount} required photo${missingPhotosCount > 1 ? 's' : ''}`);
    }
    if (!sellerName) items.push('Full name');
    if (!sellerContact) items.push('Contact number');
    if (!consent) items.push('Consent confirmation');
    return items;
  }, [
    effectiveBrand,
    effectiveModel,
    year,
    mileage,
    effectiveTrans,
    effectiveFuel,
    grossPrice,
    photos,
    sellerName,
    sellerContact,
    consent,
  ]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveStep(id);
      el.classList.add('is-highlight');
      setTimeout(() => el.classList.remove('is-highlight'), 1200);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmissionError(null);
    setFieldErrors({});

    if (missingItems.length > 0) {
      setSubmissionError('Please complete all required fields and photos before submitting.');
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('brand', brand);
      if (brand === '__other') formData.append('brandOther', brandOther);
      formData.append('model', model);
      if (model === '__other' || brand === '__other') formData.append('modelOther', modelOther);
      formData.append('year', year);
      formData.append('mileage', mileage);
      formData.append('transmission', transmission);
      if (transmission === '__other') formData.append('transmissionOther', transmissionOther);
      formData.append('fuel', fuel);
      if (fuel === '__other') formData.append('fuelOther', fuelOther);
      formData.append('condition', condition);
      formData.append('accident', accident);
      formData.append('owners', owners);
      formData.append('records', records);
      formData.append('issues', issues);
      formData.append('price', String(grossPrice));
      formData.append('sellerName', sellerName);
      formData.append('sellerContact', sellerContact);
      formData.append('sellerEmail', sellerEmail);
      formData.append('consent', consent ? 'true' : 'false');

      // Append photos and shotTypes in aligned order
      Object.keys(photos).forEach((shotId) => {
        const item = photos[shotId];
        if (item && item.file) {
          formData.append('photos', item.file, item.file.name);
          formData.append('shotTypes', shotId);
        }
      });

      const res = await api.sell.submit(formData);
      const generatedRef = res.refNo || refId;
      setSubmissionSuccess(generatedRef);
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setSubmissionError(err?.message || 'Submission failed. Please check the form.');
      if (err?.fields) {
        setFieldErrors(err.fields);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrintDossier = () => {
    window.print();
  };

  const handleStartAgain = () => {
    setSubmissionSuccess(null);
    setBrand('');
    setBrandOther('');
    setModel('');
    setModelOther('');
    setYear('');
    setMileage('');
    setPriceRaw('');
    setPhotos({});
  };

  const photoCount = Object.keys(photos).length;

  return (
    <div className="sell-page-wrapper" style={{ position: 'relative' }}>
      {/* Hero Section */}
      <div className="sell-hero">
        <div className="sell-hero-inner">
          <h1 className="sell-hero-title">
            Sell your car<br />
            <span>With confidence</span>
          </h1>
          <p className="sell-hero-lead">
            Skip the marketplace chaos. Consign with KaBuyo: transparent 6.5% commission, full verified dossier, and
            showcase placement at CJM Auto Garage in Sta. Teresita, Batangas.
          </p>

          <div className="sell-hero-actions">
            <button
              type="button"
              className="btn-auth-white"
              onClick={() => scrollToSection('section-vehicle')}
            >
              <span className="ph ph-plus-circle" aria-hidden="true"></span>
              <span>Start your submission</span>
            </button>
            <a href="#section-pricing" className="btn-dashboard" onClick={(e) => { e.preventDefault(); scrollToSection('section-pricing'); }}>
              <span className="ph ph-calculator" aria-hidden="true"></span>
              <span>Calculate payout</span>
            </a>
          </div>

          <ol className="sell-steps" aria-label="Consignment steps">
            <li className="sell-step-card">
              <span className="sell-step-num">01</span>
              <div>
                <strong>Submit Vehicle Specs</strong>
                <p>Tell us the make, model, condition, and asking price.</p>
              </div>
            </li>
            <li className="sell-step-card">
              <span className="sell-step-num">02</span>
              <div>
                <strong>On-Site Inspection</strong>
                <p>Bring the vehicle for verification at CJM Auto Garage.</p>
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

      {/* Main Consignment Body */}
      <main className="page-wrapper main-content-layout sell-page" style={{ paddingTop: '10px', paddingBottom: '80px' }}>
        <div className="sell-intro">
          <div className="sell-eyebrow">Seller submission</div>
          <h2 className="sell-title">Tell us about your vehicle</h2>
          <p className="sell-subtitle">Provide the following details so our team can assess and approve your listing.</p>
        </div>

        {submissionSuccess ? (
          /* Success Screen */
          <section className="sell-success is-visible" aria-live="polite">
            <div className="sell-success-icon" aria-hidden="true">
              <span className="ph ph-check" style={{ fontSize: '32px' }}></span>
            </div>
            <div className="sell-success-eyebrow">Consignment submission received</div>
            <h3 className="sell-success-title">Your vehicle dossier has been created.</h3>
            <p className="sell-success-copy">
              Reference: <strong id="success-ref">{submissionSuccess}</strong>. Our inspection team at CJM Auto Garage will
              review your details within 24 hours. Keep this reference code for your records.
            </p>
            <div className="sell-success-actions">
              <button type="button" className="btn-auth-white" onClick={handlePrintDossier}>
                <span className="ph ph-printer" aria-hidden="true"></span>
                <span>Print / save as PDF</span>
              </button>
              <button type="button" className="btn-ghost" onClick={handleStartAgain}>
                <span className="ph ph-arrow-counter-clockwise" aria-hidden="true"></span>
                <span>Start another submission</span>
              </button>
            </div>
          </section>
        ) : (
          <div className="sell-shell">
            {/* Left Progress Rail */}
            <aside className="sell-rail" aria-label="Application progress">
              <div className="sell-rail-card lg-glass">
                <p className="sell-rail-eyebrow">Application</p>
                <ol className="sell-rail-steps">
                  <li>
                    <a
                      href="#section-vehicle"
                      className={activeStep === 'section-vehicle' ? 'is-active' : ''}
                      onClick={(e) => { e.preventDefault(); scrollToSection('section-vehicle'); }}
                    >
                      <span className="sell-rail-num">01</span>
                      <span className="sell-rail-label">Vehicle</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href="#section-photos"
                      className={activeStep === 'section-photos' ? 'is-active' : ''}
                      onClick={(e) => { e.preventDefault(); scrollToSection('section-photos'); }}
                    >
                      <span className="sell-rail-num">02</span>
                      <span className="sell-rail-label">Photos</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href="#section-seller"
                      className={activeStep === 'section-seller' ? 'is-active' : ''}
                      onClick={(e) => { e.preventDefault(); scrollToSection('section-seller'); }}
                    >
                      <span className="sell-rail-num">03</span>
                      <span className="sell-rail-label">Seller</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href="#section-review"
                      className={activeStep === 'section-review' ? 'is-active' : ''}
                      onClick={(e) => { e.preventDefault(); scrollToSection('section-review'); }}
                    >
                      <span className="sell-rail-num">04</span>
                      <span className="sell-rail-label">Review</span>
                    </a>
                  </li>
                </ol>
              </div>

              <div className="sell-rail-card lg-glass sell-rail-card--need">
                <p className="sell-rail-eyebrow">What you'll need</p>
                <ul className="sell-rail-needs">
                  <li>
                    <span className="ph ph-car" aria-hidden="true"></span>Year, mileage & transmission
                  </li>
                  <li>
                    <span className="ph ph-camera" aria-hidden="true"></span>10 vehicle photos (all angles)
                  </li>
                  <li>
                    <span className="ph ph-phone" aria-hidden="true"></span>Philippine mobile number
                  </li>
                </ul>
              </div>

              {draftStatus && (
                <div style={{ marginTop: '12px', fontSize: '11px', color: '#9ca3af', lineHeight: 1.5 }}>
                  {draftStatus}
                </div>
              )}
            </aside>

            {/* Main Form Body */}
            <div className="sell-shell-main">
              <div className="sell-layout sell-layout--single">
                <form id="sell-form" className="sell-widget" onSubmit={handleSubmit} noValidate>
                  {submissionError && (
                    <p id="sell-alert" className="sell-alert is-visible is-error" role="alert">
                      {submissionError}
                    </p>
                  )}

                  {/* STEP 1: VEHICLE INFORMATION */}
                  <section className="sell-section" id="section-vehicle">
                    <header className="sell-section-head">
                      <span className="sell-step">Step 01 of 04</span>
                      <h3>Vehicle information</h3>
                      <p>Start with the basic details of the car you want to sell.</p>
                    </header>

                    {/* Identity */}
                    <div className="sell-subblock">
                      <p className="sell-subblock-title">
                        <span className="ph ph-identification-card" aria-hidden="true"></span>Identity
                      </p>

                      <div className="sell-grid">
                        <div className={`field ${fieldErrors.brand ? 'has-error' : ''}`}>
                          <label className="form-label" htmlFor="car-brand">Car brand</label>
                          <select
                            id="car-brand"
                            name="brand"
                            className="auth-input-dark"
                            value={brand}
                            onChange={(e) => {
                              const val = e.target.value;
                              setBrand(val);
                              setModel('');
                            }}
                            required
                          >
                            <option value="">Select brand</option>
                            {Object.keys(VEHICLE_DATA).map((b) => (
                              <option key={b} value={b}>{b}</option>
                            ))}
                            <option value="__other">Other (not listed)</option>
                          </select>
                          {brand === '__other' && (
                            <input
                              id="car-brand-other"
                              name="brandOther"
                              type="text"
                              className="auth-input-dark field-other"
                              placeholder="Type the car brand"
                              value={brandOther}
                              onChange={(e) => setBrandOther(e.target.value)}
                              style={{ marginTop: '8px' }}
                            />
                          )}
                        </div>

                        <div className={`field ${fieldErrors.model ? 'has-error' : ''}`}>
                          <label className="form-label" htmlFor="car-model">Car model</label>
                          {brand === '__other' ? (
                            <input
                              id="car-model-other"
                              name="modelOther"
                              type="text"
                              className="auth-input-dark"
                              placeholder="Type the car model"
                              value={modelOther}
                              onChange={(e) => setModelOther(e.target.value)}
                            />
                          ) : (
                            <select
                              id="car-model"
                              name="model"
                              className="auth-input-dark"
                              value={model}
                              onChange={(e) => setModel(e.target.value)}
                              disabled={!brand}
                              required
                            >
                              <option value="">{brand ? 'Select model' : 'Select brand first'}</option>
                              {(VEHICLE_DATA[brand] || []).map((m) => (
                                <option key={m} value={m}>{m}</option>
                              ))}
                              {brand && <option value="__other">Other (not listed)</option>}
                            </select>
                          )}
                          {model === '__other' && brand !== '__other' && (
                            <input
                              id="car-model-other"
                              name="modelOther"
                              type="text"
                              className="auth-input-dark field-other"
                              placeholder="Type the car model"
                              value={modelOther}
                              onChange={(e) => setModelOther(e.target.value)}
                              style={{ marginTop: '8px' }}
                            />
                          )}
                        </div>
                      </div>

                      <div className="sell-grid">
                        <div className={`field ${fieldErrors.year ? 'has-error' : ''}`}>
                          <label className="form-label" htmlFor="car-year">Model year</label>
                          <input
                            id="car-year"
                            name="year"
                            type="number"
                            min="1950"
                            max="2026"
                            step="1"
                            className="auth-input-dark"
                            placeholder="e.g. 2021"
                            value={year}
                            onChange={(e) => setYear(e.target.value)}
                            required
                          />
                        </div>
                        <div className={`field ${fieldErrors.mileage ? 'has-error' : ''}`}>
                          <label className="form-label" htmlFor="car-mileage">Mileage (km)</label>
                          <input
                            id="car-mileage"
                            name="mileage"
                            type="text"
                            inputMode="numeric"
                            className="auth-input-dark"
                            placeholder="e.g. 35,000"
                            value={mileage}
                            onChange={(e) => setMileage(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                    </div>

                    {/* Powertrain */}
                    <div className="sell-subblock">
                      <p className="sell-subblock-title">
                        <span className="ph ph-engine" aria-hidden="true"></span>Powertrain
                      </p>

                      <div className="sell-grid">
                        <div className="field">
                          <label className="form-label" htmlFor="car-transmission">Transmission</label>
                          <select
                            id="car-transmission"
                            name="transmission"
                            className="auth-input-dark"
                            value={transmission}
                            onChange={(e) => setTransmission(e.target.value)}
                            required
                          >
                            <option value="">Select transmission</option>
                            <option value="Automatic">Automatic</option>
                            <option value="Manual">Manual</option>
                            <option value="CVT">CVT</option>
                            <option value="__other">Other (not listed)</option>
                          </select>
                          {transmission === '__other' && (
                            <input
                              id="car-transmission-other"
                              name="transmissionOther"
                              type="text"
                              className="auth-input-dark field-other"
                              placeholder="Type the transmission"
                              value={transmissionOther}
                              onChange={(e) => setTransmissionOther(e.target.value)}
                              style={{ marginTop: '8px' }}
                            />
                          )}
                        </div>

                        <div className="field">
                          <label className="form-label" htmlFor="car-fuel">Fuel type</label>
                          <select
                            id="car-fuel"
                            name="fuel"
                            className="auth-input-dark"
                            value={fuel}
                            onChange={(e) => setFuel(e.target.value)}
                            required
                          >
                            <option value="">Select fuel type</option>
                            <option value="Gasoline">Gasoline</option>
                            <option value="Diesel">Diesel</option>
                            <option value="Hybrid">Hybrid</option>
                            <option value="Plug-in Hybrid">Plug-in Hybrid</option>
                            <option value="Electric (EV)">Electric (EV)</option>
                            <option value="Lpg">LPG</option>
                            <option value="__other">Other (not listed)</option>
                          </select>
                          {fuel === '__other' && (
                            <input
                              id="car-fuel-other"
                              name="fuelOther"
                              type="text"
                              className="auth-input-dark field-other"
                              placeholder="Type the fuel type"
                              value={fuelOther}
                              onChange={(e) => setFuelOther(e.target.value)}
                              style={{ marginTop: '8px' }}
                            />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* History & condition */}
                    <div className="sell-subblock">
                      <p className="sell-subblock-title">
                        <span className="ph ph-wrench" aria-hidden="true"></span>History &amp; condition
                      </p>

                      <div className="sell-grid">
                        <div className="field">
                          <label className="form-label" htmlFor="car-condition">Overall condition</label>
                          <select
                            id="car-condition"
                            name="condition"
                            className="auth-input-dark"
                            value={condition}
                            onChange={(e) => setCondition(e.target.value)}
                          >
                            <option value="">Select condition</option>
                            <option value="Excellent">Excellent</option>
                            <option value="Good">Good</option>
                            <option value="Fair">Fair</option>
                            <option value="Needs repair">Needs repair</option>
                          </select>
                        </div>

                        <div className="field">
                          <label className="form-label" htmlFor="car-accident">Accident history</label>
                          <select
                            id="car-accident"
                            name="accident"
                            className="auth-input-dark"
                            value={accident}
                            onChange={(e) => setAccident(e.target.value)}
                          >
                            <option value="">Select</option>
                            <option value="No">No</option>
                            <option value="Yes">Yes</option>
                            <option value="Unsure">Unsure</option>
                          </select>
                        </div>
                      </div>

                      <div className="sell-grid">
                        <div className="field">
                          <label className="form-label" htmlFor="car-owners">Previous owners</label>
                          <select
                            id="car-owners"
                            name="owners"
                            className="auth-input-dark"
                            value={owners}
                            onChange={(e) => setOwners(e.target.value)}
                          >
                            <option value="">Select</option>
                            <option value="1">1</option>
                            <option value="2">2</option>
                            <option value="3">3</option>
                            <option value="4+">4+</option>
                          </select>
                        </div>

                        <div className="field">
                          <label className="form-label" htmlFor="car-records">Maintenance records</label>
                          <select
                            id="car-records"
                            name="records"
                            className="auth-input-dark"
                            value={records}
                            onChange={(e) => setRecords(e.target.value)}
                          >
                            <option value="">Select</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                            <option value="Partial">Partial</option>
                          </select>
                        </div>
                      </div>

                      <div className="field">
                        <label className="form-label" htmlFor="car-issues">Known issues (optional)</label>
                        <textarea
                          id="car-issues"
                          name="issues"
                          rows={3}
                          className="auth-input-dark"
                          placeholder="Mention any dents, scratches, warning lights, or repairs needed."
                          value={issues}
                          onChange={(e) => setIssues(e.target.value)}
                        ></textarea>
                      </div>
                    </div>

                    {/* Pricing subblock */}
                    <div className="sell-subblock sell-subblock--price" id="section-pricing">
                      <p className="sell-subblock-title">
                        <span className="ph ph-tag" aria-hidden="true"></span>Asking price
                      </p>

                      <div className={`field sell-price-field ${fieldErrors.price ? 'has-error' : ''}`}>
                        <label className="form-label" htmlFor="sell-price">Desired selling price (₱)</label>
                        <div className="sell-price-input">
                          <span className="sell-price-prefix" aria-hidden="true">₱</span>
                          <input
                            id="sell-price"
                            name="price"
                            type="text"
                            inputMode="numeric"
                            className="auth-input-dark"
                            placeholder="e.g. 850,000"
                            value={priceRaw}
                            onChange={(e) => setPriceRaw(e.target.value)}
                            required
                          />
                        </div>
                      </div>

                      <div className="calculator-box" style={{ marginTop: '20px', padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '13px', color: '#b6bdc4' }}>
                          <span>Target list price:</span>
                          <strong id="price-gross" style={{ color: '#fff' }}>{formatCurrency(grossPrice)}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '13px', color: '#b6bdc4' }}>
                          <span>KaBuyo Fee (6.5%) consignment commission:</span>
                          <strong id="price-commission" style={{ color: '#f87171' }}>&minus; {formatCurrency(commission)}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '13px', color: '#b6bdc4' }}>
                          <span>Online listing & showroom placement:</span>
                          <span style={{ color: '#2ecc71', fontWeight: 600 }}>FREE (₱0)</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0 4px', marginTop: '8px', borderTop: '1px solid rgba(255,255,255,0.1)', fontSize: '15px' }}>
                          <span style={{ color: '#fff', fontWeight: 600 }}>Net Seller Payout (93.5%):</span>
                          <strong id="price-net" style={{ color: '#ffffff', fontSize: '18px', fontWeight: 700 }}>{formatCurrency(netPayout)}</strong>
                        </div>
                      </div>

                      <p className="sell-note">You can discuss the final selling price with the dealership after review.</p>
                    </div>
                  </section>

                  {/* STEP 2: PHOTOS & CONDITION */}
                  <section className="sell-section" id="section-photos">
                    <header className="sell-section-head">
                      <span className="sell-step">Step 02 of 04</span>
                      <h3>Vehicle photos</h3>
                      <p>Good photos help us understand your car before inspection.</p>
                    </header>

                    <div className="photo-card">
                      <div className="photo-card-head">
                        <h4>
                          <span className="ph ph-camera" aria-hidden="true"></span>Upload vehicle photos
                        </h4>
                        <p>Add clear photos of the front, rear, sides, interior, and dashboard.</p>
                      </div>

                      <div className="photo-progress">
                        <span className="photo-progress-label">
                          <span className="ph ph-list-checks" aria-hidden="true"></span>Required photos
                        </span>
                        <span className="photo-progress-count">
                          <strong id="photo-count">{photoCount}</strong> / <span id="photo-total">10</span> added
                        </span>
                      </div>

                      <div id="angle-guide" className="angle-guide">
                        <div className="angle-guide-head">
                          <h4>Where to take each photo</h4>
                          <p>Tap the + beside an angle to upload that shot, or tap its number on the car.</p>
                        </div>

                        <div className="angle-guide-body">
                          {/* Top-down stage */}
                          <div className="angle-guide-stage">
                            <div className="angle-guide-frame">
                              <img
                                src="/assets/sell-angle-guide.png"
                                alt="Top-down view of a car showing where to stand for each required photo"
                              />
                              {PHOTO_SHOTS.map((shot, idx) => (
                                <button
                                  key={shot.id}
                                  type="button"
                                  className={`angle-marker ${photos[shot.id] ? 'has-photo' : ''}`}
                                  style={{ left: `${shot.guide.x}%`, top: `${shot.guide.y}%` }}
                                  data-shot={shot.id}
                                  title={shot.title}
                                  aria-label={`Add ${shot.title} photo`}
                                  onClick={() => triggerUpload(shot.id)}
                                >
                                  {idx + 1}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Legend list */}
                          <ol className="angle-legend">
                            {PHOTO_SHOTS.map((shot, idx) => {
                              const photo = photos[shot.id];
                              const isTarget = targetShot === shot.id;
                              return (
                                <li
                                  key={shot.id}
                                  className={`angle-shot ${photo ? 'has-photo' : ''} ${isTarget ? 'is-target' : ''}`}
                                  data-shot={shot.id}
                                  title={shot.tip}
                                >
                                  <span className="angle-legend-num">{idx + 1}</span>
                                  <span className="angle-shot-title">{shot.title}</span>
                                  {photo && (
                                    <span className="angle-shot-thumb">
                                      <img src={photo.url} alt={shot.title} />
                                    </span>
                                  )}
                                  {photo ? (
                                    <button
                                      type="button"
                                      className="angle-remove"
                                      aria-label={`Remove ${shot.title} photo`}
                                      onClick={() => handlePhotoRemove(shot.id)}
                                    >
                                      <span className="angle-remove-glyph" aria-hidden="true">&times;</span>
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      className="angle-add"
                                      aria-label={`Add ${shot.title} photo`}
                                      onClick={() => triggerUpload(shot.id)}
                                    >
                                      <span className="angle-add-glyph" aria-hidden="true">+</span>
                                    </button>
                                  )}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    hidden
                                    ref={(el) => (fileInputRefs.current[shot.id] = el)}
                                    onChange={(e) => handlePhotoSelect(shot.id, e)}
                                  />
                                </li>
                              );
                            })}
                          </ol>
                        </div>
                      </div>
                    </div>

                    <p className="photo-note">Suggested: 4&ndash;8 clear photos. Each angle is required before submitting.</p>
                  </section>

                  {/* STEP 3: SELLER INFORMATION */}
                  <section className="sell-section" id="section-seller">
                    <header className="sell-section-head">
                      <span className="sell-step">Step 03 of 04</span>
                      <h3>Seller information</h3>
                      <p>Tell us how the dealership can contact you.</p>
                    </header>

                    <div className="sell-grid">
                      <div className={`field ${fieldErrors.sellerName ? 'has-error' : ''}`}>
                        <label className="form-label" htmlFor="seller-name">Full name</label>
                        <input
                          id="seller-name"
                          name="sellerName"
                          type="text"
                          className="auth-input-dark"
                          placeholder="Enter your full name"
                          value={sellerName}
                          onChange={(e) => setSellerName(e.target.value)}
                          required
                        />
                      </div>

                      <div className={`field ${fieldErrors.sellerContact ? 'has-error' : ''}`}>
                        <label className="form-label" htmlFor="seller-contact">Contact number</label>
                        <input
                          id="seller-contact"
                          name="sellerContact"
                          type="tel"
                          className="auth-input-dark"
                          placeholder="e.g. 09XX XXX XXXX"
                          value={sellerContact}
                          onChange={(e) => setSellerContact(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className={`field ${fieldErrors.sellerEmail ? 'has-error' : ''}`} style={{ marginTop: '16px' }}>
                      <label className="form-label" htmlFor="seller-email">Email address (optional)</label>
                      <input
                        id="seller-email"
                        name="sellerEmail"
                        type="email"
                        className="auth-input-dark"
                        placeholder="e.g. name@email.com"
                        value={sellerEmail}
                        onChange={(e) => setSellerEmail(e.target.value)}
                      />
                    </div>
                  </section>

                  {/* STEP 4: REVIEW & CONSENT */}
                  <section className="sell-section" id="section-review">
                    <header className="sell-section-head">
                      <span className="sell-step">Step 04 of 04</span>
                      <h3>Review &amp; consent</h3>
                      <p>Confirm your information before submitting the request.</p>
                    </header>

                    <div className="dossier" id="review-dossier">
                      <div className="dossier-head">
                        <div>
                          <div className="dossier-eyebrow">Seller submission dossier</div>
                          <div className="dossier-ref">Ref: <strong>{refId}</strong> &middot; Prepared {preparedDate}</div>
                        </div>
                        <div className={`dossier-status ${missingItems.length === 0 ? 'is-ready' : ''}`}>
                          {missingItems.length === 0 ? 'Ready for review' : 'Draft'}
                        </div>
                      </div>

                      {/* Vehicle section */}
                      <section className="dossier-section">
                        <div className="dossier-section-head">
                          <h4>Vehicle</h4>
                          <button type="button" className="dossier-edit" onClick={() => scrollToSection('section-vehicle')}>
                            <svg className="dossier-edit-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                              <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                            </svg>
                            <span>Edit</span>
                          </button>
                        </div>
                        <dl className="dossier-rows">
                          <div className="dossier-row"><dt>Brand / model</dt><dd>{`${effectiveBrand} ${effectiveModel}`.trim() || '—'}</dd></div>
                          <div className="dossier-row"><dt>Model year</dt><dd>{year || '—'}</dd></div>
                          <div className="dossier-row"><dt>Mileage</dt><dd>{mileage ? `${mileage} km` : '—'}</dd></div>
                          <div className="dossier-row"><dt>Transmission</dt><dd>{effectiveTrans || '—'}</dd></div>
                          <div className="dossier-row"><dt>Fuel type</dt><dd>{effectiveFuel || '—'}</dd></div>
                          <div className="dossier-row"><dt>Overall condition</dt><dd>{condition || '—'}</dd></div>
                          <div className="dossier-row"><dt>Accident history</dt><dd>{accident || '—'}</dd></div>
                          <div className="dossier-row"><dt>Previous owners</dt><dd>{owners || '—'}</dd></div>
                          <div className="dossier-row"><dt>Maintenance records</dt><dd>{records || '—'}</dd></div>
                          {issues && <div className="dossier-row"><dt>Known issues</dt><dd>{issues}</dd></div>}
                        </dl>
                      </section>

                      {/* Pricing section */}
                      <section className="dossier-section">
                        <div className="dossier-section-head">
                          <h4>Pricing</h4>
                          <button type="button" className="dossier-edit" onClick={() => scrollToSection('section-pricing')}>
                            <svg className="dossier-edit-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                              <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                            </svg>
                            <span>Edit</span>
                          </button>
                        </div>
                        <dl className="dossier-rows">
                          <div className="dossier-row"><dt>Desired selling price</dt><dd>{formatCurrency(grossPrice)}</dd></div>
                          <div className="dossier-row"><dt>KaBuyo commission (6.5%)</dt><dd style={{ color: '#f87171' }}>&minus; {formatCurrency(commission)}</dd></div>
                          <div className="dossier-row"><dt>You receive</dt><dd style={{ fontWeight: 700, color: '#fff' }}>{formatCurrency(netPayout)}</dd></div>
                        </dl>
                      </section>

                      {/* Photos section */}
                      <section className="dossier-section">
                        <div className="dossier-section-head">
                          <h4>Photos ({photoCount}/{PHOTO_SHOTS.length})</h4>
                          <button type="button" className="dossier-edit" onClick={() => scrollToSection('section-photos')}>
                            <svg className="dossier-edit-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                              <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                            </svg>
                            <span>Edit</span>
                          </button>
                        </div>
                        <div className="dossier-thumbs">
                          {PHOTO_SHOTS.map((shot) => {
                            const p = photos[shot.id];
                            if (p) {
                              return (
                                <figure key={shot.id} className="dossier-thumb">
                                  <img src={p.url} alt={shot.title} />
                                  <figcaption>{shot.title}</figcaption>
                                </figure>
                              );
                            }
                            return (
                              <figure key={shot.id} className="dossier-thumb is-missing">
                                <span className="dossier-missing-glyph" aria-hidden="true">&mdash;</span>
                                <figcaption>{shot.title}</figcaption>
                              </figure>
                            );
                          })}
                        </div>
                      </section>

                      {/* Seller section */}
                      <section className="dossier-section">
                        <div className="dossier-section-head">
                          <h4>Seller</h4>
                          <button type="button" className="dossier-edit" onClick={() => scrollToSection('section-seller')}>
                            <svg className="dossier-edit-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                              <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                            </svg>
                            <span>Edit</span>
                          </button>
                        </div>
                        <dl className="dossier-rows">
                          <div className="dossier-row"><dt>Full name</dt><dd>{sellerName || '—'}</dd></div>
                          <div className="dossier-row"><dt>Contact number</dt><dd>{sellerContact || '—'}</dd></div>
                          <div className="dossier-row"><dt>Email address</dt><dd>{sellerEmail || '—'}</dd></div>
                        </dl>
                      </section>
                    </div>

                    <label className="checkbox-label sell-consent">
                      <input
                        type="checkbox"
                        id="sell-consent"
                        name="consent"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                        required
                      />
                      <span>
                        I confirm that the submitted vehicle information is accurate, and I agree to the terms and conditions for selling my car.
                      </span>
                    </label>

                    {missingItems.length > 0 && (
                      <div id="missing-list" className="missing-list">
                        <strong>Still missing:</strong> {missingItems.join(' · ')}
                      </div>
                    )}

                    <div className="sell-actions">
                      <button
                        type="submit"
                        id="sell-submit"
                        className="btn-auth-white"
                        disabled={isSubmitting || missingItems.length > 0}
                      >
                        <span className="ph ph-paper-plane-tilt" aria-hidden="true"></span>
                        <span>{isSubmitting ? 'Submitting...' : 'Submit for Review'}</span>
                      </button>
                      <button
                        type="button"
                        id="save-draft"
                        className="btn-ghost"
                        onClick={handleSaveDraft}
                      >
                        <span className="ph ph-floppy-disk" aria-hidden="true"></span>
                        <span>Save Draft</span>
                      </button>
                    </div>

                    <p id="draft-status" className="draft-status" role="status" aria-live="polite">
                      {draftStatus}
                    </p>
                  </section>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
