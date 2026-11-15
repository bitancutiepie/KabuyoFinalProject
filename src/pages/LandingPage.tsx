import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { useBodyClass } from '../hooks/useBodyClass';
import { Car } from '../types';
import { CaretDown, Check } from '@phosphor-icons/react';

export const LandingPage: React.FC = () => {
  useBodyClass('landing-page');
  const navigate = useNavigate();

  // Fullscreen video intro state
  const [introDismissed, setIntroDismissed] = useState(() => {
    try {
      return window.sessionStorage.getItem('kb:intro-skip') === '1';
    } catch {
      return false;
    }
  });
  const [introOut, setIntroOut] = useState(false);

  // Dropdown states for hero filter bar
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [makeOpen, setMakeOpen] = useState(false);
  const [bodyOpen, setBodyOpen] = useState(false);

  const [selectedBudget, setSelectedBudget] = useState('any');
  const [selectedBudgetLabel, setSelectedBudgetLabel] = useState('Any Budget');

  const [selectedMake, setSelectedMake] = useState('all');
  const [selectedMakeLabel, setSelectedMakeLabel] = useState('All Makes');

  const [selectedBody, setSelectedBody] = useState('all');
  const [selectedBodyLabel, setSelectedBodyLabel] = useState('All Types');

  const introVideoRef = useRef<HTMLVideoElement>(null);

  // Dismiss intro video
  const dismissIntro = () => {
    if (introDismissed) return;
    setIntroOut(true);
    try {
      window.sessionStorage.setItem('kb:intro-skip', '1');
    } catch {}
    setTimeout(() => {
      setIntroDismissed(true);
    }, 1800);
  };

  useEffect(() => {
    if (introDismissed) return;
    const timer = setTimeout(dismissIntro, 8000);
    return () => clearTimeout(timer);
  }, [introDismissed]);

  // Close dropdowns when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.custom-filter-dropdown')) {
        setBudgetOpen(false);
        setMakeOpen(false);
        setBodyOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBudgetOpen(false);
        setMakeOpen(false);
        setBodyOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Fetch featured cars from backend
  const { data: carsData, isLoading } = useQuery({
    queryKey: ['featured-cars'],
    queryFn: () => api.cars.list({ limit: 4, sort: 'newest' }),
  });

  const featuredCars: Car[] = (carsData?.items || []).slice(0, 4);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (selectedBudget !== 'any') params.set('budget', selectedBudget);
    if (selectedMake !== 'all') params.set('make', selectedMake);
    if (selectedBody !== 'all') params.set('bodyType', selectedBody);
    navigate(`/cars?${params.toString()}`);
  };

  return (
    <>
      {/* Fullscreen Video Intro Loader */}
      {!introDismissed && (
        <div
          id="loading-screen"
          className={`video-loader ${introOut ? 'video-loader--out' : ''}`}
          onClick={dismissIntro}
        >
          <video
            ref={introVideoRef}
            id="intro-video"
            className="video-loader__video"
            autoPlay
            muted
            playsInline
            onEnded={dismissIntro}
          >
            <source src="/assets/FinalBackground.mp4" type="video/mp4" />
          </video>
          <div className="video-loader__fade"></div>
        </div>
      )}

      {/* Dropdown backdrop (glass dim) */}
      {(budgetOpen || makeOpen || bodyOpen) && (
        <div
          className="filter-dropdown-backdrop"
          id="filter-backdrop"
          aria-hidden="true"
          style={{ display: 'block' }}
          onClick={() => {
            setBudgetOpen(false);
            setMakeOpen(false);
            setBodyOpen(false);
          }}
        ></div>
      )}

      <div className="page-wrapper">
        {/* Section 1: Hero Section (Figma Node 7948:502) */}
        <section className="hero-section" id="hero">
          <div className="hero-video-container">
            <video
              className="hero-bg-video"
              id="hero-bg-video"
              src="/assets/landing_hero_bg.mp4"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              aria-hidden="true"
            >
              <source src="/assets/landing_hero_bg.mp4" type="video/mp4" />
            </video>
            <div className="hero-vignette"></div>
          </div>

          <div className="lg-hero-stage">
            <div className="hero-content">
              <h1 className="hero-title lg-rise" style={{ ['--lg-i' as any]: 1 }}>
                DRIVE YOUR DREAM
                <span className="bold-line">CAR HOME TODAY</span>
              </h1>

              <p className="hero-description lg-rise" style={{ ['--lg-i' as any]: 2 }}>
                Find your perfect ride or get the best cash offer for your car today &mdash;right here in CJM Auto
                Garage Calayaan, Sta. Teresita, Batangas.
              </p>

              <div className="hero-buttons lg-rise" style={{ ['--lg-i' as any]: 3 }}>
                <Link to="/cars" className="btn-browse" id="btn-browse-cars" style={{ textDecoration: 'none' }}>
                  <i className="ph ph-car ph-light lg-icon btn-icon"></i>
                  <span>Browse Cars</span>
                </Link>
                <Link to="/compare" className="btn-dashboard" id="btn-compare-cars" style={{ textDecoration: 'none' }}>
                  <i className="ph ph-arrows-left-right ph-light lg-icon btn-icon"></i>
                  <span>Compare Cars</span>
                </Link>
              </div>
            </div>

            {/* Floating glass fact stack (decorative) */}
            <aside className="lg-hero-stack" aria-hidden="true">
              <div className="lg-hero-card lg-hero-card--main lg-glass">
                <span className="lg-card-kicker">THE KABUYO PROMISE</span>
                <span className="lg-card-metric">
                  48<span className="lg-card-unit">HR</span>
                </span>
                <span className="lg-card-label">Exclusive online hold</span>
                <span className="lg-card-rule"></span>
                <span className="lg-card-note">
                  Reserve a vehicle and the listing is locked to you while paperwork clears.
                </span>
              </div>

              <div className="lg-hero-card lg-hero-card--float-a lg-glass">
                <span className="material-symbols-outlined lg-card-icon">verified</span>
                <div>
                  <span className="lg-card-kicker">INSPECTION</span>
                  <span className="lg-card-value">180-point dossier</span>
                </div>
              </div>

              <div className="lg-hero-card lg-hero-card--float-b lg-glass">
                <span className="material-symbols-outlined lg-card-icon">location_on</span>
                <div>
                  <span className="lg-card-kicker">FLAGSHIP</span>
                  <span className="lg-card-value">Sta. Teresita, Batangas</span>
                </div>
              </div>
            </aside>

            <span className="lg-hero-halo" aria-hidden="true"></span>

            <a href="#brands" className="lg-scroll-cue" aria-label="Scroll to explore">
              <span className="lg-scroll-cue-line" aria-hidden="true"></span>
              <span>Explore</span>
            </a>
          </div>

          {/* Hero Filter Bar (Figma Node 7948:528) */}
          <div className="hero-filter-bar lg-glass lg-rise" id="hero-filter" style={{ ['--lg-i' as any]: 4 }}>
            {/* Dropdown 1: Budget Cap */}
            <div className="custom-filter-dropdown" id="dropdown-budget-container">
              <button
                type="button"
                className="filter-dropdown-trigger"
                id="btn-dropdown-budget"
                aria-haspopup="listbox"
                aria-expanded={budgetOpen}
                onClick={() => {
                  setBudgetOpen(!budgetOpen);
                  setMakeOpen(false);
                  setBodyOpen(false);
                }}
              >
                <div className="filter-trigger-text">
                  <span className="filter-label">Budget cap</span>
                  <span className="filter-value" id="selected-budget-val">
                    {selectedBudgetLabel}
                  </span>
                </div>
                <CaretDown size={14} className="filter-chevron" aria-hidden="true" />
              </button>
              {budgetOpen && (
                <div className="filter-dropdown-menu show" id="menu-dropdown-budget" role="listbox" style={{ display: 'block' }}>
                  {[
                    { val: 'any', label: 'Any Budget' },
                    { val: '300000', label: '₱300,000' },
                    { val: '400000', label: '₱400,000' },
                    { val: '500000', label: '₱500,000' },
                    { val: '600000', label: '₱600,000' },
                    { val: '800000', label: '₱800,000' },
                    { val: '1000000', label: '₱1,000,000' },
                    { val: '1500000', label: '₱1,500,000' },
                    { val: '2000000', label: '₱2,000,000+' },
                  ].map((opt) => (
                    <div
                      key={opt.val}
                      className={`filter-dropdown-item ${selectedBudget === opt.val ? 'active' : ''}`}
                      role="option"
                      onClick={() => {
                        setSelectedBudget(opt.val);
                        setSelectedBudgetLabel(opt.label);
                        setBudgetOpen(false);
                      }}
                    >
                      <span>{opt.label}</span>
                      {selectedBudget === opt.val && (
                        <Check size={14} className="check-icon" aria-hidden="true" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Dropdown 2: Make / Brand */}
            <div className="custom-filter-dropdown" id="dropdown-make-container">
              <button
                type="button"
                className="filter-dropdown-trigger"
                id="btn-dropdown-make"
                aria-haspopup="listbox"
                aria-expanded={makeOpen}
                onClick={() => {
                  setMakeOpen(!makeOpen);
                  setBudgetOpen(false);
                  setBodyOpen(false);
                }}
              >
                <div className="filter-trigger-text">
                  <span className="filter-label">Make / brand</span>
                  <span className="filter-value" id="selected-make-val">
                    {selectedMakeLabel}
                  </span>
                </div>
                <CaretDown size={14} className="filter-chevron" aria-hidden="true" />
              </button>
              {makeOpen && (
                <div className="filter-dropdown-menu show" id="menu-dropdown-make" role="listbox" style={{ display: 'block' }}>
                  {[
                    { val: 'all', label: 'All Makes' },
                    { val: 'Toyota', label: 'Toyota' },
                    { val: 'Isuzu', label: 'Isuzu' },
                    { val: 'Nissan', label: 'Nissan' },
                    { val: 'Mitsubishi', label: 'Mitsubishi' },
                    { val: 'Honda', label: 'Honda' },
                    { val: 'Ford', label: 'Ford' },
                    { val: 'Suzuki', label: 'Suzuki' },
                    { val: 'Kia', label: 'Kia' },
                  ].map((opt) => (
                    <div
                      key={opt.val}
                      className={`filter-dropdown-item ${selectedMake === opt.val ? 'active' : ''}`}
                      role="option"
                      onClick={() => {
                        setSelectedMake(opt.val);
                        setSelectedMakeLabel(opt.label);
                        setMakeOpen(false);
                      }}
                    >
                      <span>{opt.label}</span>
                      {selectedMake === opt.val && (
                        <Check size={14} className="check-icon" aria-hidden="true" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Dropdown 3: Body Type */}
            <div className="custom-filter-dropdown" id="dropdown-body-container">
              <button
                type="button"
                className="filter-dropdown-trigger"
                id="btn-dropdown-body"
                aria-haspopup="listbox"
                aria-expanded={bodyOpen}
                onClick={() => {
                  setBodyOpen(!bodyOpen);
                  setBudgetOpen(false);
                  setMakeOpen(false);
                }}
              >
                <div className="filter-trigger-text">
                  <span className="filter-label">Body type</span>
                  <span className="filter-value" id="selected-body-val">
                    {selectedBodyLabel}
                  </span>
                </div>
                <CaretDown size={14} className="filter-chevron" aria-hidden="true" />
              </button>
              {bodyOpen && (
                <div className="filter-dropdown-menu show" id="menu-dropdown-body" role="listbox" style={{ display: 'block' }}>
                  {[
                    { val: 'all', label: 'All Types' },
                    { val: 'Sedan', label: 'Sedan' },
                    { val: 'SUV', label: 'SUV' },
                    { val: 'Hatchback', label: 'Hatchback' },
                    { val: 'Pickup', label: 'Pickup' },
                    { val: 'MPV', label: 'MPV' },
                    { val: 'Van', label: 'Van' },
                  ].map((opt) => (
                    <div
                      key={opt.val}
                      className={`filter-dropdown-item ${selectedBody === opt.val ? 'active' : ''}`}
                      role="option"
                      onClick={() => {
                        setSelectedBody(opt.val);
                        setSelectedBodyLabel(opt.label);
                        setBodyOpen(false);
                      }}
                    >
                      <span>{opt.label}</span>
                      {selectedBody === opt.val && (
                        <Check size={14} className="check-icon" aria-hidden="true" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button type="button" className="btn-search-inventory" id="btn-search-inventory" onClick={handleSearch}>
              <i className="ph ph-magnifying-glass ph-light lg-icon btn-icon"></i>
              <span>Search Inventory</span>
            </button>
          </div>
        </section>

        {/* Section 2: Brand Logo Strip (Node 48:1318 / SECTION 2) */}
        <section className="brand-strip-section" id="brands">
          <div className="lg-brand-label" aria-hidden="true">
            <span></span>TRUSTED MARQUES<span></span>
          </div>
          <div className="brand-strip-container" id="brand-strip">
            {[
              { make: 'Isuzu', name: 'ISUZU', logo: '/assets/logos/isuzu.png' },
              { make: 'Nissan', name: 'NISSAN', logo: '/assets/logos/nissan.png' },
              { make: 'Mitsubishi', name: 'MITSUBISHI', logo: '/assets/logos/mitsubishi.png' },
              { make: 'Suzuki', name: 'SUZUKI', logo: '/assets/logos/suzuki.png' },
              { make: 'Toyota', name: 'TOYOTA', logo: '/assets/logos/toyota.png' },
              { make: 'Kia', name: 'KIA', logo: '/assets/logos/kia.png' },
              { make: 'Ford', name: 'FORD', logo: '/assets/logos/ford.png' },
              { make: 'Honda', name: 'HONDA', logo: '/assets/logos/honda.png' },
            ].map((brand) => (
              <Link key={brand.make} className="brand-tag" to={`/cars?make=${brand.make}`}>
                <span>{brand.name}</span>
                <div className="brand-logo-popover" aria-hidden="true">
                  <img
                    src={brand.logo}
                    alt={`${brand.make} logo`}
                    className="brand-logo-img"
                    width="56"
                    height="36"
                    loading="lazy"
                  />
                  <span className="brand-logo-name">{brand.make}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Background layer starting from Featured Cars */}
        <div className="page-bg-center">
          {/* Section 3: Featured Cars (Node 48:812) */}
          <section className="featured-section lg-section" id="cars">
            <div className="section-header">
              <div className="section-title-wrap">
                <div className="section-subtitle-tag">CURATED COLLECTION</div>
                <h2 className="section-title">Featured Cars</h2>
                <p className="section-desc">Hand-inspected, immaculate condition, available for immediate delivery.</p>
              </div>
              <Link to="/cars" className="section-link" id="link-view-all-cars">
                <span>View All Cars</span>
                <i className="ph ph-arrow-right ph-light lg-icon section-link-icon"></i>
              </Link>
            </div>

            <div className="cars-grid" id="featured-grid">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="kb-skeleton-card" style={{ height: '360px', minHeight: '360px' }}></div>
                ))
              ) : (
                featuredCars.map((car) => {
                  const title = [car.brand, car.model].filter(Boolean).join(' ');
                  const status = car.status || 'available';
                  const statusWord =
                    car.statusLabel || (status === 'reserved' ? 'Reserved' : status === 'sold' ? 'Sold' : 'Available');

                  return (
                    <article key={car.id} className="car-card">
                    <div className="car-image-container">
                      <img
                        src={car.primaryImage || '/assets/car-innova.png'}
                        alt={title}
                        loading="lazy"
                      />
                      <span className={`car-badge is-${status}`}>
                        <i className="car-badge-dot" aria-hidden="true"></i>
                        {statusWord}
                      </span>
                    </div>
                    <span className="car-make">{car.brand}</span>
                    <div className="car-title-row">
                      <h3 className="car-title">{title}</h3>
                      {car.variant && <span className="car-variant">({car.variant})</span>}
                    </div>
                    <div className="car-price">
                      {car.priceLabel || `₱${Number(car.price).toLocaleString('en-PH')}`}
                    </div>
                    <div className="car-specs-grid">
                      <div className="spec-item">
                        <span className="spec-label">Year</span>
                        <span className="spec-val">{car.year}</span>
                      </div>
                      <div className="spec-item">
                        <span className="spec-label">Mileage</span>
                        <span className="spec-val">
                          {car.mileageLabel || `${Number(car.mileageKm || 0).toLocaleString('en-PH')} km`}
                        </span>
                      </div>
                      <div className="spec-item">
                        <span className="spec-label">Trans</span>
                        <span className="spec-val">{car.transmissionLabel || car.transmission}</span>
                      </div>
                    </div>
                    <Link
                      to={`/cars/${car.id}`}
                      className="btn-card-details"
                      style={{ textDecoration: 'none' }}
                    >
                      <i className="ph ph-eye ph-light"></i>
                      <span>View Details</span>
                    </Link>
                  </article>
                );
              }))}
            </div>
          </section>

          {/* Section 5: How It Works / Proven Process (Figma Node 7948:220) */}
          <section className="process-section lg-section" id="process">
            <div className="process-layout">
              <div className="process-copy">
                <div className="headline-hollow">HOW CARBUYO WORKS</div>
                <div className="headline-solid">FROM SEARCH TO DRIVE</div>
                <p>
                  Browse vehicles, compare options, reserve a car or book a test drive. CARbuyo helps you connect with CJM
                  Auto Garage.
                </p>
              </div>

              <div className="process-cards-grid">
                <div className="process-card">
                  <span className="process-num">01</span>
                  <h3 className="process-card-title">Explore Available Cars</h3>
                  <p className="process-card-desc">Browse cars and compare details to find the right option for you.</p>
                </div>

                <div className="process-card">
                  <span className="process-num">02</span>
                  <h3 className="process-card-title">Reserve a Vehicle</h3>
                  <p className="process-card-desc">Request a reservation for a car and check its confirmation status.</p>
                </div>

                <div className="process-card">
                  <span className="process-num">03</span>
                  <h3 className="process-card-title">Book a Test Drive</h3>
                  <p className="process-card-desc">Choose a time to view and test drive the vehicle in person.</p>
                </div>

                <div className="process-card">
                  <span className="process-num">04</span>
                  <h3 className="process-card-title">Send an Inquiry</h3>
                  <p className="process-card-desc">Ask questions about pricing, terms and next steps with the seller.</p>
                </div>
              </div>
            </div>
          </section>

          {/* Section 9: Testimonials / Stories (Figma Node 7948:365) */}
          <section className="testimonials-section lg-section" id="testimonials">
            <div className="testimonials-header">
              <h2 className="section-title">Stories from Our Customers</h2>
              <p className="section-desc">
                Discretion, speed, and exact mechanical truthfulness are why people choose Kabuyo.
              </p>
            </div>

            <div className="testimonials-grid">
              <article className="testimonial-card card-1">
                <div className="testimonial-content">
                  <div>
                    <div className="handover-badge">
                      <i className="ph ph-handshake ph-light lg-icon handover-icon"></i>
                      <span>Proof of handover</span>
                    </div>
                    <div className="star-rating">
                      <i className="ph ph-star-fill ph-fill ph-light lg-icon star-icon"></i>
                      <i className="ph ph-star-fill ph-fill ph-light lg-icon star-icon"></i>
                      <i className="ph ph-star-fill ph-fill ph-light lg-icon star-icon"></i>
                      <i className="ph ph-star-fill ph-fill ph-light lg-icon star-icon"></i>
                      <i className="ph ph-star-fill ph-fill ph-light lg-icon star-icon"></i>
                    </div>
                    <p className="testimonial-quote">
                      &ldquo;Dineliver nila ang unit diretso dito sa taal ng maayos. Tugmang-tugma ang 180-point inspection
                      report nila sa naging findings ng sarili kong mekaniko.&rdquo;
                    </p>
                  </div>

                  <div className="client-meta">
                    <div className="client-avatar">EM</div>
                    <div className="client-info">
                      <span className="client-name">Eduardo Montinola</span>
                      <span className="client-purchase">Taal Batangas · Purchased Isuzu Pick-up</span>
                    </div>
                  </div>
                </div>
              </article>

              <article className="testimonial-card card-2">
                <div className="testimonial-content">
                  <div>
                    <div className="handover-badge">
                      <i className="ph ph-handshake ph-light lg-icon handover-icon"></i>
                      <span>Proof of handover</span>
                    </div>
                    <div className="star-rating">
                      <i className="ph ph-star-fill ph-fill ph-light lg-icon star-icon"></i>
                      <i className="ph ph-star-fill ph-fill ph-light lg-icon star-icon"></i>
                      <i className="ph ph-star-fill ph-fill ph-light lg-icon star-icon"></i>
                      <i className="ph ph-star-fill ph-fill ph-light lg-icon star-icon"></i>
                      <i className="ph ph-star-fill ph-fill ph-light lg-icon star-icon"></i>
                    </div>
                    <p className="testimonial-quote">
                      &ldquo;Na-hold ng 48-hour online reservation yung dalawang interesadong buyer habang inaayos ng bangko
                      ko ang credit line ko. Walang under-the-table na patong o bidding. Napaka-smooth at
                      propesyonal.&rdquo;
                    </p>
                  </div>

                  <div className="client-meta">
                    <div className="client-avatar">CZ</div>
                    <div className="client-info">
                      <span className="client-name">Carmela Zobel-Reyes</span>
                      <span className="client-purchase">Bauan, Batangas · Purchased Toyota Innova</span>
                    </div>
                  </div>
                </div>
              </article>

              <article className="testimonial-card card-3">
                <div className="testimonial-content">
                  <div>
                    <div className="handover-badge">
                      <i className="ph ph-handshake ph-light lg-icon handover-icon"></i>
                      <span>Proof of handover</span>
                    </div>
                    <div className="star-rating">
                      <i className="ph ph-star-fill ph-fill ph-light lg-icon star-icon"></i>
                      <i className="ph ph-star-fill ph-fill ph-light lg-icon star-icon"></i>
                      <i className="ph ph-star-fill ph-fill ph-light lg-icon star-icon"></i>
                      <i className="ph ph-star-fill ph-fill ph-light lg-icon star-icon"></i>
                      <i className="ph ph-star-fill ph-fill ph-light lg-icon star-icon"></i>
                    </div>
                    <p className="testimonial-quote">
                      &ldquo;4 na araw lang, nabenta agad ang Wigo ko sa 98% ng target price ko. Pagka-sign-off, pasok agad
                      ang bayad sa loob ng 2 oras.&rdquo;
                    </p>
                  </div>

                  <div className="client-meta">
                    <div className="client-avatar">RT</div>
                    <div className="client-info">
                      <span className="client-name">Rafael Tanjuatco</span>
                      <span className="client-purchase">Ibaan, Batangas · Consigned Toyota Wigo</span>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </section>

          {/* Section 10: Sell Your Car (Figma Node 8029:766) */}
          <section className="sell-cta" id="sell">
            <div className="sell-cta-inner lg-sell-panel lg-glass">
              <span className="lg-sell-badge" aria-hidden="true">
                <i className="ph ph-tag ph-light lg-icon"></i>Consignment
              </span>
              <div className="sell-cta-copy">
                <h2 className="sell-cta-title">
                  READY TO SELL<br />YOUR CAR?
                </h2>
                <p className="sell-cta-desc">
                  Submit your car details for review and appraisal. Our team will contact you to discuss requirements and
                  the next steps.
                </p>
                <Link to="/sell" className="sell-cta-btn" id="btn-submit-appraisal">
                  <i className="ph ph-arrow-right ph-light"></i>
                  <span>Submit Your Car Details</span>
                </Link>
              </div>

              <div className="sell-cta-phone">
                <img src="/assets/phone-mockup-figma.png" alt="KaBuyo consignment application" loading="lazy" />
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
};
