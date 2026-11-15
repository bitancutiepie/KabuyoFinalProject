import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useBodyClass } from '../hooks/useBodyClass';

export const ContactPage: React.FC = () => {
  useBodyClass('', {
    backgroundColor: '#0b0c0e',
    backgroundImage: "url('/assets/figma-radial-bg.png')",
    backgroundSize: 'cover',
    backgroundAttachment: 'fixed',
    backgroundPosition: 'center top',
  });

  const [searchParams] = useSearchParams();
  const initialSubject = searchParams.get('subject') || '';
  const { user } = useAuth();

  const [name, setName] = useState(user?.fullName || user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState(initialSubject ? `${initialSubject}\n\n` : '');
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inquiryMutation = useMutation({
    mutationFn: () =>
      api.inquiries.submit({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        message: message.trim(),
      }),
    onSuccess: () => {
      setSuccess(true);
      setMessage('');
    },
    onError: (err: any) => {
      setError(err?.message || 'Failed to dispatch inquiry. Please try again.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please fill in your name, email, and message.');
      return;
    }
    inquiryMutation.mutate();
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
      <main className="page-wrapper main-content-layout contact-page" style={{ paddingTop: '20px', paddingBottom: '80px' }}>
        {/* ===== Hero ===== */}
        <section className="contact-hero">
          <p className="contact-eyebrow">
            <span className="ph ph-chat-circle-dots" aria-hidden="true"></span>Liaison &amp; communications
          </p>
          <h1 className="contact-title">Direct concierge channels</h1>
          <p className="contact-hero-sub">
            Reach the CJM Auto Garage desk by phone, WhatsApp or email, or visit the Batangas flagship pavilion.
            Reception answers during posted hours.
          </p>
        </section>

        {/* ===== Concierge channels ===== */}
        <section className="contact-channels">
          <article className="channel-panel lg-glass">
            <p className="channel-kicker">
              <span className="ph ph-storefront" aria-hidden="true"></span>Physical atelier
            </p>
            <h2 className="channel-heading">CJM Auto Garage</h2>
            <p className="channel-copy">Calayaan, Sta. Teresita, Batangas 4206, Philippines.</p>
          </article>

          <article className="channel-panel lg-glass">
            <p className="channel-kicker">
              <span className="ph ph-phone" aria-hidden="true"></span>Concierge hotline
            </p>
            <a className="channel-heading" href="tel:+638889282896" style={{ textDecoration: 'none' }}>
              +63 (0) 888-KABUYO
            </a>
            <p className="channel-copy">Mon &ndash; Sat, 8:30 AM to 8:00 PM PHT. VIP direct paging operational 24/7.</p>
            <div className="channel-actions">
              <a className="channel-btn" href="tel:+638889282896" style={{ textDecoration: 'none' }}>
                <span className="ph ph-phone" aria-hidden="true"></span>
                <span>Call now</span>
              </a>
              <a
                className="channel-btn channel-btn--ghost"
                href="https://wa.me/639178882277"
                target="_blank"
                rel="noopener noreferrer"
                style={{ textDecoration: 'none' }}
              >
                <span className="ph ph-whatsapp-logo" aria-hidden="true"></span>
                <span>WhatsApp</span>
              </a>
            </div>
          </article>

          <article className="channel-panel lg-glass">
            <p className="channel-kicker">
              <span className="ph ph-envelope-simple" aria-hidden="true"></span>Digital correspondence
            </p>
            <a className="channel-mail" href="mailto:concierge@kabuyo.ph" style={{ textDecoration: 'none' }}>
              concierge@kabuyo.ph
            </a>
            <a className="channel-mail" href="mailto:inquiries@kabuyo.ph" style={{ textDecoration: 'none' }}>
              inquiries@kabuyo.ph
            </a>
            <p className="channel-copy">Encrypted attachments supported for title audits and appraisal dossiers.</p>
          </article>
        </section>

        {/* ===== Online Inquiry Dispatcher ===== */}
        <section
          className="lg-glass"
          style={{
            marginTop: '32px',
            padding: '36px 32px',
            borderRadius: '24px',
            border: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          <div style={{ marginBottom: '20px' }}>
            <span
              style={{
                fontFamily: 'var(--font-label)',
                fontSize: '11px',
                fontWeight: 600,
                color: '#a1a4aa',
                textTransform: 'uppercase',
              }}
            >
              Direct Message
            </span>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', color: '#fff', margin: '4px 0 0' }}>
              Dispatch an Inquiry
            </h2>
            <p style={{ color: '#9ca3af', fontSize: '13px', margin: '4px 0 0' }}>
              Leave a inquiry regarding a vehicle specification, viewing appointment, or document clearance.
            </p>
          </div>

          {success ? (
            <div
              style={{
                padding: '24px',
                borderRadius: '12px',
                background: 'rgba(46, 204, 113, 0.15)',
                border: '1px solid rgba(46, 204, 113, 0.3)',
                color: '#2ecc71',
                textAlign: 'center',
              }}
            >
              <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '6px' }}>Inquiry Dispatched</h3>
              <p style={{ fontSize: '13px', margin: 0 }}>
                Thank you for reaching out. Our liaison team at CJM Auto Garage will contact you promptly.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {error && (
                <div
                  style={{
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
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '16px' }}>
                <div className="auth-field">
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    className="auth-input-dark"
                    placeholder="e.g. Maria Santos"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={{ width: '100%', padding: '12px' }}
                    required
                  />
                </div>
                <div className="auth-field">
                  <label className="form-label">Email Address *</label>
                  <input
                    type="email"
                    className="auth-input-dark"
                    placeholder="you@domain.ph"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={{ width: '100%', padding: '12px' }}
                    required
                  />
                </div>
                <div className="auth-field">
                  <label className="form-label">Mobile Number (Optional)</label>
                  <input
                    type="tel"
                    className="auth-input-dark"
                    placeholder="09XXXXXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    style={{ width: '100%', padding: '12px' }}
                  />
                </div>
              </div>

              <div className="auth-field" style={{ marginBottom: '20px' }}>
                <label className="form-label">Inquiry Message *</label>
                <textarea
                  className="auth-input-dark"
                  rows={4}
                  placeholder="State your questions regarding the vehicle, financing, or showroom visit..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  style={{ width: '100%', padding: '12px', resize: 'vertical' }}
                  required
                ></textarea>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  className="btn-auth-white"
                  disabled={inquiryMutation.isPending}
                  style={{ cursor: 'pointer', padding: '12px 24px', fontSize: '13px' }}
                >
                  {inquiryMutation.isPending ? 'Transmitting...' : 'Send Message'}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* ===== Location & hours ===== */}
        <section className="location-section" style={{ marginTop: '36px' }}>
          <div className="location-head">
            <div>
              <p className="contact-eyebrow">
                <span className="ph ph-buildings" aria-hidden="true"></span>Atelier &amp; facilities
              </p>
              <h2 className="location-title">Batangas flagship pavilion</h2>
            </div>
            <a
              className="location-directions"
              href="https://maps.google.com/?q=CJM+Auto+Garage+Sta+Teresita+Batangas"
              target="_blank"
              rel="noopener noreferrer"
              style={{ textDecoration: 'none' }}
            >
              <span className="ph ph-navigation-arrow" aria-hidden="true"></span>
              <span>Get directions</span>
            </a>
          </div>

          <div className="location-grid">
            <div className="map-card">
              <div className="map-stage">
                <iframe
                  className="map-frame"
                  src="https://maps.google.com/maps?q=13.8690744,120.9709345&hl=en&z=17&t=m&output=embed"
                  title="Google map showing CJM Auto Garage in Calayaan, Sta. Teresita, Batangas"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                ></iframe>
              </div>

              <div className="map-bar">
                <div className="map-bar-id">
                  <span className="ph ph-map-pin" aria-hidden="true"></span>
                  <div>
                    <strong>CJM Auto Garage &mdash; atelier</strong>
                    <span>Calayaan, Sta. Teresita, Batangas</span>
                  </div>
                </div>
                <a
                  className="map-streetview"
                  href="https://www.google.com/maps/@13.8690744,120.9709345,161a,75y,336.55h,80.88t/data=!3m7!1e1!3m5!1siwk9VRerBph9WAm3q62hhA!2e0"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ textDecoration: 'none' }}
                >
                  <span className="ph ph-cube" aria-hidden="true"></span>
                  <span>Street view</span>
                </a>
              </div>
            </div>

            <div className="hours-card lg-glass">
              <div className="hours-head">
                <span>Hours of reception</span>
                <span>PHT (UTC+8)</span>
              </div>

              <div className="hours-row">
                <span>Monday &ndash; Friday</span>
                <strong>8:30 AM &ndash; 6:00 PM</strong>
              </div>
              <div className="hours-row">
                <span>Saturday</span>
                <strong>9:00 AM &ndash; 5:00 PM</strong>
              </div>
              <div className="hours-row">
                <span>Sunday</span>
                <em>By Confirmed Appointment</em>
              </div>

              <div className="facility-head">Campus infrastructure</div>
              <ul className="facility-list">
                <li>
                  <span className="ph ph-check-circle" aria-hidden="true"></span>
                  <div>
                    <strong>160-Point Diagnostic Inspection Bay</strong>
                    <span>Dyno systems, chassis alignment, and hydraulic lifts.</span>
                  </div>
                </li>
                <li>
                  <span className="ph ph-check-circle" aria-hidden="true"></span>
                  <div>
                    <strong>Climate-Controlled Vehicle Vault</strong>
                    <span>HEPA-filtered, 24/7 monitored and humidity logged.</span>
                  </div>
                </li>
                <li>
                  <span className="ph ph-check-circle" aria-hidden="true"></span>
                  <div>
                    <strong>Dedicated Client Lounge &amp; Registry</strong>
                    <span>Private transaction suites with high-speed fiber uplink.</span>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* ===== FAQ ===== */}
        <section className="faq-section" style={{ marginTop: '36px' }}>
          <div className="faq-head">
            <p className="contact-eyebrow">
              <span className="ph ph-chat-circle-dots" aria-hidden="true"></span>Intelligence &amp; protocols
            </p>
            <h2 className="faq-title">Frequently asked inquiries</h2>
            <p className="faq-sub">
              Everything you need to know regarding acquisitions, reservations, dossier verification, and
              escrow-secured consignment.
            </p>
          </div>

          <div className="faq-list">
            <details className="faq-item">
              <summary>
                How do I book an unhurried 60-minute test drive?
                <span className="ph ph-caret-down" aria-hidden="true"></span>
              </summary>
              <p>
                Open the vehicle you are interested in and choose <strong>Book VIP Private Test Drive</strong>. Pick a
                date and time, and a specialist confirms the slot with you within two hours during reception hours.
              </p>
            </details>

            <details className="faq-item">
              <summary>
                What is required to reserve a vehicle with escrow protection?
                <span className="ph ph-caret-down" aria-hidden="true"></span>
              </summary>
              <p>
                A verified account and a 2% holding deposit. The vehicle is withdrawn from the showroom for 48 hours and
                the deposit is recorded against the reservation reference on your receipt.
              </p>
            </details>

            <details className="faq-item">
              <summary>
                Can I browse certified inventory without registering an account?
                <span className="ph ph-caret-down" aria-hidden="true"></span>
              </summary>
              <p>
                Yes. The full inventory, specifications, inspection summaries and reviews are public. An account is only
                needed to reserve, book a test drive, or submit a car for consignment.
              </p>
            </details>

            <details className="faq-item">
              <summary>
                How does the consignment and &ldquo;Sell Your Car&rdquo; process work?
                <span className="ph ph-caret-down" aria-hidden="true"></span>
              </summary>
              <p>
                Submit the vehicle details and the required photo angles. Our team reviews the dossier, schedules an
                appraisal, and quotes a 6.5% commission that is only charged when the car sells.
              </p>
            </details>

            <details className="faq-item">
              <summary>
                What vehicle provenance and telemetry reports are provided?
                <span className="ph ph-caret-down" aria-hidden="true"></span>
              </summary>
              <p>
                Each listing carries a 160-point inspection, a clean-title check, and a condition report covering
                mechanical, structural and electrical findings. Full dossiers are available on request before handover.
              </p>
            </details>
          </div>
        </section>

        {/* ===== CTA banner ===== */}
        <section className="contact-cta lg-glass" style={{ marginTop: '36px' }}>
          <div className="contact-cta-copy">
            <h2>Your next car could be waiting.</h2>
            <p>
              Explore our available vehicles and find the perfect car for your needs. Every specimen verified,
              authenticated, and ready for prompt white-glove handover.
            </p>
          </div>
          <div className="contact-cta-actions">
            <Link to="/cars" className="cta-btn cta-btn--light" style={{ textDecoration: 'none' }}>
              <span className="ph ph-car-profile" aria-hidden="true"></span>
              <span>Browse available cars</span>
            </Link>
            <Link to="/compare" className="cta-btn cta-btn--dark" style={{ textDecoration: 'none' }}>
              <span className="ph ph-scales" aria-hidden="true"></span>
              <span>Compare specs</span>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
};
