import React, { useState, useMemo, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { useBodyClass } from '../hooks/useBodyClass';
import { Car, Review } from '../types';
import { BookmarkSimple, ShareNetwork, CaretLeft, CaretRight } from '@phosphor-icons/react';

export const CarDetailsPage: React.FC = () => {
  useBodyClass('', {
    backgroundColor: '#0b0c0e',
    backgroundImage: "url('/assets/figma-radial-bg.png')",
    backgroundSize: 'cover',
    backgroundAttachment: 'fixed',
    backgroundPosition: 'center top',
  });

  const { id } = useParams<{ id: string }>();
  const carId = Number(id);
  const queryClient = useQueryClient();

  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Direct Bank Term Planner state
  const [dpPercent, setDpPercent] = useState(20);
  const [termMonths, setTermMonths] = useState(36);
  const [interestRate, setInterestRate] = useState(6.5);

  // Review modal state
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [reviewError, setReviewError] = useState('');

  // Fetch car details
  const { data: car, isLoading, error } = useQuery({
    queryKey: ['car-details', carId],
    queryFn: () => api.cars.get(carId),
    enabled: !isNaN(carId),
  });

  // Fetch reviews
  const { data: reviewsData } = useQuery({
    queryKey: ['car-reviews', carId],
    queryFn: () => api.cars.reviews(carId),
    enabled: !isNaN(carId),
  });

  // Fetch similar cars
  const { data: similarData } = useQuery({
    queryKey: ['similar-cars', car?.brand],
    queryFn: () => api.cars.list({ brand: car?.brand, limit: 3 }),
    enabled: !!car?.brand,
  });

  const reviews: Review[] = reviewsData?.items || [];
  const similarCars: Car[] = (similarData?.items || []).filter((c) => c.id !== carId).slice(0, 3);

  // Photo gallery images
  const images = useMemo(() => {
    if (!car) return [];
    if (car.images && car.images.length > 0) {
      return car.images.map((img) => img.url);
    }
    return [
      car.primaryImage || '/assets/car-innova.png',
      '/assets/car-innova.png',
      '/assets/car-innova.png',
      '/assets/car-innova.png',
    ];
  }, [car]);

  // Financing calculation
  const carPrice = Number(car?.price || 0);
  const downPaymentAmount = Math.round(carPrice * (dpPercent / 100));
  const principal = carPrice - downPaymentAmount;
  const totalInterest = principal * (interestRate / 100) * (termMonths / 12);
  const monthlyPayment = termMonths > 0 ? Math.round((principal + totalInterest) / termMonths) : 0;

  // Review mutation
  const reviewMutation = useMutation({
    mutationFn: () =>
      api.cars.submitReview(carId, {
        authorName: reviewAuthor,
        rating: reviewRating,
        body: reviewBody,
      }),
    onSuccess: () => {
      setReviewSuccess('Thank you! Your review has been submitted for verification.');
      setReviewAuthor('');
      setReviewBody('');
      queryClient.invalidateQueries({ queryKey: ['car-reviews', carId] });
      setTimeout(() => {
        setReviewModalOpen(false);
        setReviewSuccess('');
      }, 2000);
    },
    onError: (err: any) => {
      setReviewError(err?.message || 'Failed to submit review.');
    },
  });

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    if (!reviewAuthor.trim() || !reviewBody.trim()) {
      setReviewError('Please provide both your name and feedback.');
      return;
    }
    reviewMutation.mutate();
  };

  // Keyboard navigation for photo gallery
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft') {
        setActiveImageIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
      } else if (e.key === 'ArrowRight') {
        setActiveImageIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [images.length]);

  if (isLoading) {
    return (
      <main className="page-wrapper main-content-layout" style={{ paddingTop: '24px', paddingBottom: '60px' }}>
        <div className="kb-skeleton-card" style={{ height: '140px', marginBottom: '24px' }}></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: '36px' }}>
          <div className="kb-skeleton-card" style={{ height: '480px' }}></div>
          <div className="kb-skeleton-card" style={{ height: '480px' }}></div>
        </div>
      </main>
    );
  }

  if (error || !car) {
    return (
      <div style={{ padding: '80px 20px', textAlign: 'center', minHeight: '60vh' }}>
        <h2 style={{ color: '#fff', fontSize: '24px', marginBottom: '12px' }}>Vehicle Not Found</h2>
        <p style={{ color: '#9ca3af', marginBottom: '24px' }}>
          The requested vehicle listing may have been sold or removed.
        </p>
        <Link to="/cars" className="btn-browse" style={{ textDecoration: 'none' }}>
          Return to Inventory
        </Link>
      </div>
    );
  }

  const title = `${car.year} ${car.brand} ${car.model} ${car.variant || ''}`.trim();
  const activeImage = images[activeImageIndex] || car.primaryImage || '/assets/car-innova.png';
  const deposit = Math.round(carPrice * 0.02);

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
      {/* Vehicle Headline & Key Metric Banner (Node 88:92) */}
      <div className="detail-headline">
        <div className="detail-headline-inner">
          <div className="detail-headline-copy">
            <h1 className="detail-title" id="cd-title">
              {title}
            </h1>
            <p className="detail-subtitle" id="cd-subtitle">
              {car.cityHub || 'Sta. Teresita, Batangas'} &bull; {car.bodyLabel || 'Certified Vehicle'}
            </p>
          </div>

          <div className="detail-price">
            <div className="detail-price-label">Cash price guarantee</div>
            <div className="detail-price-value" id="cd-price">
              {car.priceLabel || `₱${carPrice.toLocaleString('en-PH')}`}
            </div>
            <div className="detail-price-note" id="cd-note">
              All transfer taxes and registration included
            </div>
            <div className="detail-price-actions">
              <button type="button" aria-label="Save this vehicle" style={{ cursor: 'pointer' }}>
                <BookmarkSimple size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Share this vehicle"
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({ title, url: window.location.href });
                  } else {
                    navigator.clipboard.writeText(window.location.href);
                    alert('Link copied to clipboard!');
                  }
                }}
              >
                <ShareNetwork size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Layout: Gallery & Specs + Sticky Driveaway Action Card */}
      <main className="page-wrapper main-content-layout" style={{ paddingTop: '10px', paddingBottom: '60px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: '36px', alignItems: 'start' }}>
          {/* Left Column: Gallery Stage + Specs Grid */}
          <div>
            {/* Editorial Vehicle Gallery Stage */}
            <div className="editorial-gallery-stage" id="vehicle-editorial-gallery">
              <div className="editorial-stage-viewport">
                <img id="cd-hero" src={activeImage} alt={title} />

                {/* Stage Navigation Arrows */}
                <button
                  type="button"
                  className="detail-arrow detail-arrow--prev"
                  aria-label="Previous view"
                  onClick={() =>
                    setActiveImageIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1))
                  }
                >
                  <CaretLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="detail-arrow detail-arrow--next"
                  aria-label="Next view"
                  onClick={() =>
                    setActiveImageIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0))
                  }
                >
                  <CaretRight size={18} aria-hidden="true" />
                </button>

                {/* Counter Badge */}
                <div className="detail-counter" id="cd-counter">
                  {String(activeImageIndex + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
                </div>
              </div>

              {/* Angle Selector Bar */}
              <div className="editorial-angle-bar" id="editorial-angle-bar">
                {['Front 3/4', 'Side Profile', 'Cabin Interior', 'Engine Bay'].map((chip, idx) => (
                  <button
                    key={chip}
                    type="button"
                    className={`angle-selector-chip ${activeImageIndex === idx ? 'is-active' : ''}`}
                    onClick={() => setActiveImageIndex(idx % images.length)}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>
                      {idx === 0
                        ? 'view_in_ar'
                        : idx === 1
                        ? 'directions_car'
                        : idx === 2
                        ? 'airline_seat_recline_extra'
                        : 'settings'}
                    </span>
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            {/* Gallery Thumbnails */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${Math.min(images.length, 5)}, 1fr)`,
                gap: '12px',
                marginBottom: '36px',
              }}
              id="cd-thumbs"
            >
              {images.slice(0, 5).map((url, idx) => (
                <div
                  key={idx}
                  data-shot={idx}
                  onClick={() => setActiveImageIndex(idx)}
                  tabIndex={0}
                  role="button"
                  aria-label={`View photo angle ${idx + 1}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setActiveImageIndex(idx);
                  }}
                  style={{
                    height: '68px',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    border: idx === activeImageIndex ? '2px solid #ffffff' : '1px solid rgba(255,255,255,0.12)',
                    opacity: idx === activeImageIndex ? 1 : 0.6,
                    transform: idx === activeImageIndex ? 'scale(1.04)' : 'none',
                    boxShadow: idx === activeImageIndex ? '0 0 14px rgba(255,255,255,0.35)' : 'none',
                    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              ))}
            </div>
          </div>

          {/* Right column: reserve card */}
          <div>
            <div className="detail-action-card">
              <span className="detail-price-label">All-inclusive driveaway price</span>
              <div className="detail-price-value" id="cd-allin">
                {car.priceLabel || `₱${carPrice.toLocaleString('en-PH')}`}
              </div>
              <p className="detail-price-note">
                A 2% deposit (₱{deposit.toLocaleString('en-PH')}) holds this car for 48 hours.
              </p>
              {car.status === 'sold' ? (
                <div
                  style={{
                    display: 'block',
                    textAlign: 'center',
                    marginTop: '16px',
                    padding: '14px',
                    borderRadius: '12px',
                    background: 'rgba(255,255,255,0.06)',
                    color: '#9ca3af',
                    fontWeight: 600,
                  }}
                >
                  Vehicle Already Sold
                </div>
              ) : car.status === 'reserved' ? (
                <div
                  style={{
                    display: 'block',
                    textAlign: 'center',
                    marginTop: '16px',
                    padding: '14px',
                    borderRadius: '12px',
                    background: 'rgba(245, 158, 11, 0.1)',
                    border: '1px solid rgba(245, 158, 11, 0.3)',
                    color: '#f59e0b',
                    fontWeight: 600,
                  }}
                >
                  Currently on 48h Hold
                </div>
              ) : (
                <Link
                  to={`/reserve?carId=${car.id}`}
                  id="cd-reserve"
                  className="btn-auth-white"
                  style={{
                    display: 'block',
                    textAlign: 'center',
                    marginTop: '16px',
                    textDecoration: 'none',
                    fontWeight: 600,
                  }}
                >
                  Reserve this car
                </Link>
              )}

              <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
                <Link
                  to={`/test-drive?carId=${car.id}`}
                  className="btn-dashboard"
                  style={{
                    flex: 1,
                    textAlign: 'center',
                    padding: '10px 14px',
                    fontSize: '12px',
                    textDecoration: 'none',
                    justifyContent: 'center',
                  }}
                >
                  Book Test Drive
                </Link>
                <Link
                  to={`/contact?subject=Inquiry on ${encodeURIComponent(title)}`}
                  className="btn-dashboard"
                  style={{
                    flex: 1,
                    textAlign: 'center',
                    padding: '10px 14px',
                    fontSize: '12px',
                    textDecoration: 'none',
                    justifyContent: 'center',
                  }}
                >
                  Ask Question
                </Link>
              </div>
            </div>

            <div className="detail-showroom-card">
              <div className="detail-showroom-label">Showroom viewing</div>
              <p style={{ margin: 0, fontSize: '12px', lineHeight: 1.7, color: '#9ca3af' }}>
                Monday to Saturday, 9am to 6pm. Call ahead and we will have the car cleaned and ready for you.
              </p>
            </div>
          </div>
        </div>

        {/* Vehicle Specifications (88:163) */}
        <section className="detail-specs" style={{ marginTop: '40px' }}>
          <div className="detail-specs-head">
            <h2>Vehicle specifications</h2>
            <span>Verified provenance data</span>
          </div>

          <div className="detail-specs-grid" id="cd-specs">
            <div className="detail-spec">
              <span>Stock No.</span>
              <strong>{car.stockNo}</strong>
            </div>
            <div className="detail-spec">
              <span>Model Year</span>
              <strong>{car.year}</strong>
            </div>
            <div className="detail-spec">
              <span>Body Style</span>
              <strong>{car.bodyLabel || 'SUV / MPV'}</strong>
            </div>
            <div className="detail-spec">
              <span>Transmission</span>
              <strong>{car.transmissionLabel || car.transmission}</strong>
            </div>
            <div className="detail-spec">
              <span>Fuel Type</span>
              <strong>{car.fuelLabel || car.fuelType}</strong>
            </div>
            <div className="detail-spec">
              <span>Mileage</span>
              <strong>{car.mileageLabel || `${Number(car.mileageKm || 0).toLocaleString('en-PH')} km`}</strong>
            </div>
            <div className="detail-spec">
              <span>Viewing Hub</span>
              <strong>{car.cityHub || 'Sta. Teresita, Batangas'}</strong>
            </div>
            <div className="detail-spec">
              <span>Assurance Level</span>
              <strong>{car.assuranceLabel || '160-Point Certified'}</strong>
            </div>
          </div>
        </section>

        {/* Section: Certified 160-Point Mechanical Inspection Dossier */}
        <section className="inspection-dossier-card" style={{ marginTop: '40px' }}>
          <div className="inspection-dossier-header">
            <div>
              <h2 className="inspection-dossier-title">
                <span className="material-symbols-outlined" style={{ fontSize: '24px', color: '#ffffff' }}>
                  fact_check
                </span>
                160-Point Mechanical Inspection Dossier
              </h2>
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: '12px',
                  color: '#8b949e',
                  margin: '4px 0 0 0',
                }}
              >
                Inspected on-site at CJM Auto Garage, Sta. Teresita, Batangas. Fully road-tested with zero structural compromises.
              </p>
            </div>
            <span className="inspection-verified-tag">
              <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>
                check_circle
              </span>
              100% Passed
            </span>
          </div>

          <div className="inspection-checklist-grid">
            <div className="inspection-item">
              <span className="material-symbols-outlined inspection-item-icon">check_circle</span>
              <div>
                <div className="inspection-item-label">Powertrain &amp; Compression</div>
                <div className="inspection-item-desc">
                  Engine block verified leak-free, clean cold-start compression test, OEM manifold intact.
                </div>
              </div>
            </div>
            <div className="inspection-item">
              <span className="material-symbols-outlined inspection-item-icon">check_circle</span>
              <div>
                <div className="inspection-item-label">Transmission &amp; Drivetrain</div>
                <div className="inspection-item-desc">
                  Clean gear engagement, clutch/torque converter lockup verified, differential fluids fresh.
                </div>
              </div>
            </div>
            <div className="inspection-item">
              <span className="material-symbols-outlined inspection-item-icon">check_circle</span>
              <div>
                <div className="inspection-item-label">Braking &amp; Hydraulic System</div>
                <div className="inspection-item-desc">
                  Minimum 80% brake pad life remaining, ABS sensor diagnostics clean, rotors surfaced.
                </div>
              </div>
            </div>
            <div className="inspection-item">
              <span className="material-symbols-outlined inspection-item-icon">check_circle</span>
              <div>
                <div className="inspection-item-label">Chassis &amp; Structural Rails</div>
                <div className="inspection-item-desc">
                  Zero frame distortion or flood markers. Factory weld integrity and crossmembers certified.
                </div>
              </div>
            </div>
            <div className="inspection-item">
              <span className="material-symbols-outlined inspection-item-icon">check_circle</span>
              <div>
                <div className="inspection-item-label">Cabin &amp; Electrical Electronics</div>
                <div className="inspection-item-desc">
                  Dual air-conditioning calibrated to factory spec, full instrument cluster OBD-II diagnostics clear.
                </div>
              </div>
            </div>
            <div className="inspection-item">
              <span className="material-symbols-outlined inspection-item-icon">check_circle</span>
              <div>
                <div className="inspection-item-label">LTO Provenance &amp; Clean Title</div>
                <div className="inspection-item-desc">
                  Original OR/CR verified against the LTO registry. Clean title guarantee with zero police alarm.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section: Direct Bank Term Planner */}
        <div className="detail-calc" style={{ marginTop: '40px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '24px',
              borderBottom: '1px solid rgba(255,255,255,0.06)',
              paddingBottom: '16px',
            }}
          >
            <div>
              <div className="detail-calc-eyebrow">Financing estimator</div>
              <div className="detail-calc-title">Direct bank term planner</div>
            </div>
            <div style={{ fontSize: '11px', color: '#9ca3af' }}>
              Prime Bank Rates (BDO, BPI, Security Bank)
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '24px',
              marginBottom: '32px',
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '12px',
                  marginBottom: '8px',
                }}
              >
                <span className="detail-calc-label">Down payment</span>
                <strong style={{ color: '#fff' }} id="cd-dp-label">
                  ₱{downPaymentAmount.toLocaleString('en-PH')} ({dpPercent}%)
                </strong>
              </div>
              <input
                type="range"
                min="15"
                max="50"
                value={dpPercent}
                onChange={(e) => setDpPercent(Number(e.target.value))}
                id="cd-dp"
                style={{ width: '100%', accentColor: '#fff' }}
              />
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '11px',
                  color: '#9ca3af',
                  marginTop: '4px',
                }}
              >
                <span>15%</span>
                <span>30%</span>
                <span>50%</span>
              </div>
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '12px',
                  marginBottom: '8px',
                }}
              >
                <span className="detail-calc-label">Term horizon</span>
                <strong style={{ color: '#fff' }} id="cd-term-label">
                  {termMonths} Months
                </strong>
              </div>
              <input
                type="range"
                min="12"
                max="60"
                step="12"
                value={termMonths}
                onChange={(e) => setTermMonths(Number(e.target.value))}
                id="cd-term"
                style={{ width: '100%', accentColor: '#fff' }}
              />
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '11px',
                  color: '#9ca3af',
                  marginTop: '4px',
                }}
              >
                <span>12 Mo</span>
                <span>36 Mo</span>
                <span>60 Mo</span>
              </div>
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '12px',
                  marginBottom: '8px',
                }}
              >
                <span className="detail-calc-label">Annual add-on</span>
                <strong style={{ color: '#fff' }} id="cd-rate-label">
                  {interestRate.toFixed(1)}% p.a.
                </strong>
              </div>
              <input
                type="range"
                min="5"
                max="9"
                step="0.5"
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                id="cd-rate"
                style={{ width: '100%', accentColor: '#fff' }}
              />
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '11px',
                  color: '#9ca3af',
                  marginTop: '4px',
                }}
              >
                <span>5.0%</span>
                <span>7.0%</span>
                <span>9.0%</span>
              </div>
            </div>
          </div>

          <div className="detail-calc-results">
            <div>
              <div className="detail-calc-kicker">Estimated monthly installment</div>
              <div
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '32px',
                  fontWeight: 600,
                  color: '#fff',
                }}
                id="cd-monthly"
              >
                ₱{monthlyPayment.toLocaleString('en-PH')}{' '}
                <span style={{ fontSize: '14px', fontWeight: 400, color: '#9ca3af' }}>/ month</span>
              </div>
            </div>

            <div>
              <div className="detail-calc-kicker">Financed principal</div>
              <div
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '18px',
                  fontWeight: 600,
                  color: '#fff',
                }}
                id="cd-principal"
              >
                ₱{principal.toLocaleString('en-PH')}
              </div>
            </div>

            <div>
              <div className="detail-calc-kicker">Fast-track loan approval</div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#2ecc71' }}>
                48 Hours Notice
              </div>
            </div>

            <Link
              to="/loan-calculator"
              className="btn-auth-white"
              style={{
                width: 'auto',
                padding: '10px 22px',
                textDecoration: 'none',
                fontSize: '11px',
              }}
            >
              Apply for Loan
            </Link>
          </div>
        </div>

        {/* Section: Certified Inclusions & Factory Equipment */}
        <div className="detail-inclusions" style={{ marginTop: '40px' }}>
          <div className="detail-section-head">
            <div className="detail-eyebrow">PROVENANCE ASSURANCE &amp; FEATURES</div>
            <h2 className="detail-section-title">CERTIFIED INCLUSIONS &amp; FACTORY EQUIPMENT</h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
            {[
              {
                img: '/assets/det_150_Point_Multi_Point_Diagnost.png',
                title: '150-Point Multi-Point Diagnostic Pass',
                desc: 'Full OBD-II scan without pending fault codes; alternator and battery health 96%.',
              },
              {
                img: '/assets/det_Full_Leather_Upholstery_with_3.png',
                title: 'Full Leather Upholstery with 3-Row Seating',
                desc: 'Supple taupe leather with folding rear bench for modular luggage versatility.',
              },
              {
                img: '/assets/det_Touchscreen_Infotainment___Rev.png',
                title: 'Touchscreen Infotainment & Reverse Camera',
                desc: 'Bluetooth hands-free audio, USB inputs, with high-definition park assist sensors.',
              },
              {
                img: '/assets/det_Dual_High_Output_Manual_Air_Co.png',
                title: 'Dual High-Output Manual Air Conditioning',
                desc: 'Rear ceiling-mounted individual rotary louvers for second and third rows.',
              },
              {
                img: '/assets/det_Factory_Alloy_Wheels_with_85__.png',
                title: 'Factory Alloy Wheels with 85% Tread Tires',
                desc: '15-inch multi-spoke OEM alloys wrapped in all-terrain Bridgestone Duelers.',
              },
              {
                img: '/assets/det_Dual_Front_SRS_Airbags___Antil.png',
                title: 'Dual Front SRS Airbags & Antilock Braking',
                desc: 'Rigid side-impact door beams with factory high-tensile safety passenger cell.',
              },
              {
                img: '/assets/det_Complete_Original_LTO_OR_CR___.png',
                title: 'Complete Original LTO OR/CR & 2 Keys',
                desc: 'Unencumbered Philippine documentation ready for instantaneous PNP-HPG clearance.',
              },
              {
                img: '/assets/det_48_Hour_Money_Back_Guarantee.png',
                title: '48-Hour Money-Back Guarantee',
                desc: 'Complete peace of mind return assurance if condition falls below threshold.',
              },
            ].map((item, idx) => (
              <div
                key={idx}
                style={{
                  background: '#111317',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '16px',
                  overflow: 'hidden',
                }}
              >
                <div style={{ height: '130px' }}>
                  <img
                    src={item.img}
                    alt={item.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
                <div style={{ padding: '16px' }}>
                  <div style={{ fontWeight: 600, color: '#fff', fontSize: '13px', marginBottom: '6px' }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: '11px', color: '#9ca3af', lineHeight: 1.5 }}>{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section: Vehicle Overview & Condition Report */}
        <div className="detail-condition" style={{ marginTop: '40px' }}>
          <div className="detail-eyebrow">INSPECTION DOSSIER &middot; CONDITION ASSESSMENT</div>
          <h2 className="detail-section-title">VEHICLE OVERVIEW &amp; CONDITION REPORT</h2>

          <div
            style={{
              fontSize: '13px',
              color: '#9ca3af',
              lineHeight: 1.7,
              marginBottom: '32px',
            }}
          >
            <p>
              {car.description ||
                `${title} is in immaculate mechanical condition, fully certified by the CJM Auto Garage diagnostic team. Every maintenance record is on file, and the vehicle has passed all highway and compression stress tests with zero warning markers.`}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
            <div className="detail-condition-item">
              <div style={{ fontWeight: 600, color: '#fff', fontSize: '13px', marginBottom: '4px' }}>
                Assurance
              </div>
              <div style={{ fontSize: '11px', color: '#6b7280' }}>
                {car.assuranceLabel || '160-Point Certified'}
              </div>
            </div>
            <div className="detail-condition-item">
              <div style={{ fontWeight: 600, color: '#fff', fontSize: '13px', marginBottom: '4px' }}>
                Condition
              </div>
              <div style={{ fontSize: '11px', color: '#6b7280' }}>Pre-Owned Clean Title</div>
            </div>
            <div className="detail-condition-item">
              <div style={{ fontWeight: 600, color: '#fff', fontSize: '13px', marginBottom: '4px' }}>
                Viewing hub
              </div>
              <div style={{ fontSize: '11px', color: '#6b7280' }}>
                {car.cityHub || 'Sta. Teresita, Batangas'}
              </div>
            </div>
          </div>
        </div>

        {/* Section: Verified Buyer Reviews & Feedback */}
        <div className="detail-reviews-section" style={{ marginTop: '60px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              marginBottom: '24px',
              flexWrap: 'wrap',
              gap: '16px',
            }}
          >
            <div>
              <div className="detail-eyebrow">COMMUNITY &amp; BUYER EXPERIENCES</div>
              <h2 className="detail-section-title">VERIFIED REVIEWS &amp; OWNER RATINGS</h2>
            </div>
            <button
              type="button"
              id="btn-open-review-modal"
              className="btn-auth-white"
              style={{
                width: 'auto',
                padding: '10px 20px',
                fontSize: '12px',
                cursor: 'pointer',
                textDecoration: 'none',
              }}
              onClick={() => setReviewModalOpen(true)}
            >
              Write a Review
            </button>
          </div>

          <div id="cd-reviews-list" className="detail-reviews-grid">
            {reviews.length === 0 ? (
              <div
                style={{
                  fontSize: '13px',
                  color: '#9ca3af',
                  gridColumn: '1 / -1',
                  padding: '24px',
                  background: '#111317',
                  borderRadius: '12px',
                  border: '1px solid rgba(255,255,255,0.06)',
                  textAlign: 'center',
                }}
              >
                No verified owner reviews yet. Be the first to share your driving impressions!
              </div>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  style={{
                    background: '#111317',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '16px',
                    padding: '20px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '12px',
                    }}
                  >
                    <div style={{ fontWeight: 600, color: '#fff', fontSize: '14px' }}>
                      {rev.authorName}
                    </div>
                    <div style={{ color: '#f59e0b', fontSize: '14px' }}>
                      {'★'.repeat(rev.rating)}
                      {'☆'.repeat(Math.max(0, 5 - rev.rating))}
                    </div>
                  </div>
                  <p style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: 1.6, margin: 0 }}>
                    "{rev.body}"
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Section: Similar Curated Philippine Inventory */}
        {similarCars.length > 0 && (
          <div style={{ marginTop: '60px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                marginBottom: '24px',
              }}
            >
              <div>
                <div className="detail-eyebrow">Peer comparisons</div>
                <h2 className="detail-section-title">Similar curated Philippine inventory</h2>
              </div>
              <Link
                to="/cars"
                style={{
                  fontFamily: 'var(--font-label)',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#9ca3af',
                  textDecoration: 'none',
                }}
              >
                Explore All &rarr;
              </Link>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }} id="cd-similar">
              {similarCars.map((sim) => (
                <article key={sim.id} className="car-card">
                  <div className="car-image-container">
                    <img
                      src={sim.primaryImage || '/assets/car-innova.png'}
                      alt={sim.title}
                      loading="lazy"
                    />
                    <span className={`car-badge is-${sim.status || 'available'}`}>
                      <i className="car-badge-dot" aria-hidden="true"></i>
                      {sim.statusLabel || 'Available'}
                    </span>
                  </div>
                  <span className="car-make">{sim.brand}</span>
                  <div className="car-title-row">
                    <h3 className="car-title">{sim.title}</h3>
                  </div>
                  <div className="car-price">
                    {sim.priceLabel || `₱${Number(sim.price).toLocaleString('en-PH')}`}
                  </div>
                  <Link
                    to={`/cars/${sim.id}`}
                    className="btn-card-details"
                    style={{ textDecoration: 'none' }}
                  >
                    <i className="ph ph-eye ph-light"></i>
                    <span>View Details</span>
                  </Link>
                </article>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Review Submission Modal */}
      {reviewModalOpen && (
        <div
          id="review-modal-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.8)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
          onClick={() => setReviewModalOpen(false)}
        >
          <div
            className="review-modal-card"
            style={{
              background: '#111317',
              border: '1px solid rgba(255,255,255,0.15)',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '520px',
              padding: '28px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px',
              }}
            >
              <div>
                <span
                  style={{
                    fontFamily: 'var(--font-label)',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: '#a1a4aa',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  Vehicle Feedback
                </span>
                <h3
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: '20px',
                    fontWeight: 600,
                    color: '#fff',
                    margin: '4px 0 0',
                  }}
                >
                  Share Your Experience
                </h3>
              </div>
              <button
                type="button"
                id="btn-close-review-modal"
                onClick={() => setReviewModalOpen(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#9ca3af',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '4px',
                }}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form id="car-review-form" onSubmit={handleSubmitReview}>
              <div style={{ marginBottom: '18px' }}>
                <label
                  style={{
                    display: 'block',
                    fontFamily: 'var(--font-label)',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: '#a1a4aa',
                    textTransform: 'uppercase',
                    marginBottom: '8px',
                  }}
                >
                  Rating
                </label>
                <div id="review-star-picker" style={{ display: 'flex', gap: '8px', cursor: 'pointer' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span
                      key={star}
                      className="material-symbols-outlined review-star"
                      data-val={star}
                      style={{
                        fontSize: '28px',
                        color: star <= reviewRating ? '#f59e0b' : '#4b5563',
                      }}
                      onClick={() => setReviewRating(star)}
                    >
                      star
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label
                  htmlFor="review-author"
                  style={{
                    display: 'block',
                    fontFamily: 'var(--font-label)',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: '#a1a4aa',
                    textTransform: 'uppercase',
                    marginBottom: '8px',
                  }}
                >
                  Your Name / Screen Name
                </label>
                <input
                  type="text"
                  id="review-author"
                  name="authorName"
                  value={reviewAuthor}
                  onChange={(e) => setReviewAuthor(e.target.value)}
                  placeholder="e.g. Maria Santos"
                  required
                  style={{
                    width: '100%',
                    background: '#16191f',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    padding: '12px 14px',
                    color: '#fff',
                    fontFamily: 'var(--font-body)',
                    fontSize: '13px',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ marginBottom: '22px' }}>
                <label
                  htmlFor="review-body"
                  style={{
                    display: 'block',
                    fontFamily: 'var(--font-label)',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: '#a1a4aa',
                    textTransform: 'uppercase',
                    marginBottom: '8px',
                  }}
                >
                  Comments &amp; Driving Experience
                </label>
                <textarea
                  id="review-body"
                  name="body"
                  rows={4}
                  value={reviewBody}
                  onChange={(e) => setReviewBody(e.target.value)}
                  placeholder="Describe the vehicle's driving dynamics, fuel efficiency, cabin comfort, or condition..."
                  style={{
                    width: '100%',
                    background: '#16191f',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    padding: '12px 14px',
                    color: '#fff',
                    fontFamily: 'var(--font-body)',
                    fontSize: '13px',
                    outline: 'none',
                    resize: 'vertical',
                    boxSizing: 'border-box',
                  }}
                ></textarea>
              </div>

              {reviewError && (
                <div
                  style={{
                    padding: '12px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    marginBottom: '16px',
                    background: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#f87171',
                  }}
                >
                  {reviewError}
                </div>
              )}

              {reviewSuccess && (
                <div
                  style={{
                    padding: '12px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    marginBottom: '16px',
                    background: 'rgba(46, 204, 113, 0.1)',
                    border: '1px solid rgba(46, 204, 113, 0.3)',
                    color: '#2ecc71',
                  }}
                >
                  {reviewSuccess}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button
                  type="button"
                  id="btn-cancel-review"
                  onClick={() => setReviewModalOpen(false)}
                  style={{
                    padding: '10px 18px',
                    fontSize: '12px',
                    background: 'transparent',
                    border: '1px solid rgba(255,255,255,0.2)',
                    color: '#fff',
                    borderRadius: '8px',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  id="btn-submit-review"
                  className="btn-auth-white"
                  disabled={reviewMutation.isPending}
                  style={{ padding: '10px 22px', fontSize: '12px', border: 'none', cursor: 'pointer' }}
                >
                  {reviewMutation.isPending ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
