import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const SignUpPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setIsLoading(true);
    try {
      await register({ full_name: fullName, email, password });
      navigate('/cars', { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Registration failed. Please check your information.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-body">
      {/* Top bar */}
      <header className="auth-topbar">
        <Link className="auth-wordmark" to="/">
          <img src="/assets/logo.png" alt="KaBuyo Logo" />
          <span>KaBuyo</span>
        </Link>

        <Link className="auth-return" to="/">
          <span className="material-symbols-outlined">undo</span>
          <span>Return to home</span>
        </Link>
      </header>

      <main className="auth-main">
        <section className="auth-card auth-card--signup" aria-labelledby="signup-title">
          {/* Editorial panel */}
          <div className="auth-visual">
            <img src="/assets/auth-car-vignette.png" alt="Automotive showroom vignette" />
            <div className="auth-visual-copy">
              <h2 className="auth-visual-title">
                Your Next Drive<br />Starts<br />Here.
              </h2>
              <p>Discover quality vehicles, connect with trusted sellers, and find the perfect car for your journey.</p>
            </div>
          </div>

          {/* Form panel */}
          <div className="auth-panel">
            <div className="auth-form-wrap">
              <p className="auth-eyebrow">Client onboarding</p>
              <h1 className="auth-title" id="signup-title">
                Create Account
              </h1>
              <p className="auth-lede">
                Join Kabuyo&rsquo;s premier certified pre-owned automotive collective in the Philippines.
              </p>

              {error && (
                <p
                  id="signup-alert"
                  className="auth-alert"
                  role="alert"
                  style={{
                    display: 'block',
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#f87171',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    marginBottom: '16px',
                  }}
                >
                  {error}
                </p>
              )}

              <form id="signup-form" onSubmit={handleSubmit} noValidate>
                <div className="auth-field">
                  <div className="auth-label-row">
                    <label htmlFor="signup-name">Full name</label>
                  </div>
                  <div className="auth-input-wrap">
                    <input
                      type="text"
                      id="signup-name"
                      name="fullName"
                      className="auth-input"
                      placeholder="e.g. Eduardo Montinola"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <div className="auth-label-row">
                    <label htmlFor="signup-email">Email address</label>
                  </div>
                  <div className="auth-input-wrap">
                    <input
                      type="email"
                      id="signup-email"
                      name="email"
                      className="auth-input"
                      placeholder="client@kabuyo.ph"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <div className="auth-label-row">
                    <label htmlFor="signup-password">Password</label>
                    <span className="auth-hint">Min. 8 characters</span>
                  </div>
                  <div className="auth-input-wrap">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="signup-password"
                      name="password"
                      className="auth-input"
                      placeholder="Create master security pass"
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="auth-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label="Show password"
                    >
                      <span className="material-symbols-outlined">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="auth-field">
                  <div className="auth-label-row">
                    <label htmlFor="signup-confirm">Confirm password</label>
                  </div>
                  <div className="auth-input-wrap">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="signup-confirm"
                      name="confirmPassword"
                      className="auth-input"
                      placeholder="Repeat password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="auth-submit" disabled={isLoading} style={{ cursor: 'pointer', marginTop: '16px' }}>
                  <span>{isLoading ? 'Creating Account...' : 'Complete Registration'}</span>
                  <span className="material-symbols-outlined">arrow_forward</span>
                </button>
              </form>

              <p className="auth-alt">
                Already registered?<br />
                <Link to="/signin">
                  Sign in here
                  <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>
                    north_east
                  </span>
                </Link>
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
