import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { useBodyClass } from '../hooks/useBodyClass';

export const BookingConfirmationPage: React.FC = () => {
  useBodyClass('booking-confirm-body');

  const [searchParams] = useSearchParams();
  const ref = searchParams.get('ref') || 'KB-TD-90412';
  const date = searchParams.get('date') || 'Preferred Schedule Pending';
  const time = searchParams.get('time') || '10:00 AM (60 Mins)';
  const carId = Number(searchParams.get('carId')) || 1;

  const { data: car } = useQuery({
    queryKey: ['booking-car', carId],
    queryFn: () => api.cars.get(carId),
    enabled: !!carId,
  });

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '80px' }}>
      {/* Hero Header */}
      <section className="bc-hero">
        <div className="bc-pass-badge">
          <span className="material-symbols-outlined" style={{ fontSize: '32px', color: '#ffffff' }}>
            check_circle
          </span>
        </div>
        <h1 className="bc-hero-title">Your Test Drive Is Confirmed</h1>
        <p className="bc-hero-sub" id="bc-hero-message">
          An unhurried 60-minute dynamic evaluation session has been reserved for you at the Batangas Flagship Pavilion.
          Our atelier concierge team is staging the vehicle to factory calibration.
        </p>
      </section>

      {/* Structured Dashboard Grid */}
      <main className="bc-grid-container">
        <div className="bc-grid">
          {/* Left: Boarding Pass */}
          <div className="bc-pass-card">
            <div className="bc-pass-header">
              <div>
                <span className="bc-pass-eyebrow">ATELIER DYNAMIC PASS</span>
                <h2 className="bc-pass-number" id="bc-ref-number">
                  PASS #{ref}
                </h2>
              </div>
              <span className="material-symbols-outlined" style={{ fontSize: '28px', color: '#ffffff' }}>
                qr_code_2
              </span>
            </div>

            <div className="bc-countdown-bar">
              <span className="bc-countdown-label">STATUS &bull; CONFIRMED APPOINTMENT</span>
              <span className="bc-countdown-value" style={{ color: '#bde8cf' }}>
                READY FOR STAGING
              </span>
            </div>

            <div className="bc-details-matrix">
              <div className="bc-matrix-row">
                <span className="bc-matrix-label">Allocated Vehicle</span>
                <span className="bc-matrix-val" id="bc-car-title">
                  {car ? `${car.year} ${car.brand} ${car.model}` : '2021 Isuzu Sportivo X 2.5 Ddi'}
                </span>
              </div>
              <div className="bc-matrix-row">
                <span className="bc-matrix-label">Scheduled Date</span>
                <span className="bc-matrix-val" id="bc-scheduled-date">
                  {date}
                </span>
              </div>
              <div className="bc-matrix-row">
                <span className="bc-matrix-label">Time Window</span>
                <span className="bc-matrix-val" id="bc-scheduled-time">
                  {time}
                </span>
              </div>
              <div className="bc-matrix-row">
                <span className="bc-matrix-label">Pavilion Location</span>
                <span className="bc-matrix-val">Batangas Flagship Pavilion, Sta. Teresita</span>
              </div>
              <div className="bc-matrix-row">
                <span className="bc-matrix-label">Assigned Atelier Host</span>
                <span className="bc-matrix-val">Chief Technical Specialist</span>
              </div>
            </div>
          </div>

          {/* Right: Directives Card */}
          <div className="bc-directives-card">
            <h3 className="bc-directives-title">Atelier Directives &amp; Protocol</h3>

            <div className="bc-directive-step">
              <span className="bc-directive-num">1</span>
              <p className="bc-directive-text">
                Please arrive 10 minutes prior to your window for license check and driving profile calibration.
              </p>
            </div>

            <div className="bc-directive-step">
              <span className="bc-directive-num">2</span>
              <p className="bc-directive-text">
                Bring your original valid Philippine Driver’s License or International Permit along with 1 government ID.
              </p>
            </div>

            <div className="bc-directive-step">
              <span className="bc-directive-num">3</span>
              <p className="bc-directive-text">
                Enjoy our private pavilion lounge, espresso bar, and detailed telemetry debrief following your drive.
              </p>
            </div>

            <div className="bc-btn-group">
              <Link to="/cars" className="bc-btn-white">
                Explore More Fleet Cars
              </Link>
              <Link to="/" className="bc-btn-dark">
                Return to Home
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
