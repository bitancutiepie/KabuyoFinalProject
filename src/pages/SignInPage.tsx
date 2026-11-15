import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const SignInPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const loggedUser = await login({ email, password });
      if (loggedUser?.role === 'admin' && from === '/') {
        navigate('/admin', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    } catch (err: any) {
      setError(err?.message || 'Invalid email or password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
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
        <section className="auth-card" aria-labelledby="signin-title">
          {/* Editorial panel */}
          <div className="auth-visual">
            <img src="/assets/auth-car-vignette.png" alt="Automotive showroom vignette" />
            <div className="auth-visual-copy">
              <h2 className="auth-visual-title">
                Welcome Back.<br />Your Next Drive Awaits.
              </h2>
              <p>
                Sign in to explore quality vehicles, manage your reservations, and continue your journey toward finding
                the perfect car.
              </p>
            </div>
          </div>

          {/* Form panel */}
          <div className="auth-panel">
            <div className="auth-form-wrap">
              <h1 className="auth-title" id="signin-title">
                Client Sign In
              </h1>
              <p className="auth-lede">Access your verified automotive portfolio and reservations.</p>

              {error && (
                <p
                  id="signin-alert"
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

              <form id="signin-form" onSubmit={handleSubmit} noValidate>
                <div className="auth-field">
                  <div className="auth-label-row">
                    <label htmlFor="signin-email">Email address</label>
                  </div>
                  <div className="auth-input-wrap">
                    <input
                      type="email"
                      id="signin-email"
                      name="email"
                      className="auth-input"
                      placeholder="juandelacruz@gmail.com"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      autoFocus
                    />
                    <span className="material-symbols-outlined auth-input-icon">mail</span>
                  </div>
                </div>

                <div className="auth-field">
                  <div className="auth-label-row">
                    <label htmlFor="signin-password">Password</label>
                  </div>
                  <div className="auth-input-wrap">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="signin-password"
                      name="password"
                      className="auth-input"
                      placeholder="Your password"
                      autoComplete="current-password"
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

                {/* Demo Credentials Helper */}
                <div
                  style={{
                    display: 'flex',
                    gap: '8px',
                    margin: '16px 0',
                    background: 'rgba(255,255,255,0.03)',
                    padding: '8px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <span style={{ fontSize: '11px', color: '#9ca3af', alignSelf: 'center' }}>Demo:</span>
                  <button
                    type="button"
                    onClick={() => handleDemoLogin('buyer@kabuyo.ph', 'Buyer123!')}
                    style={{
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(255,255,255,0.15)',
                      color: '#fff',
                      fontSize: '11px',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                    }}
                  >
                    Buyer Demo
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDemoLogin('admin@kabuyo.ph', 'Admin123!')}
                    style={{
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(255,255,255,0.15)',
                      color: '#fff',
                      fontSize: '11px',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                    }}
                  >
                    Admin Demo
                  </button>
                </div>

                <div className="auth-inline-row" style={{ marginBottom: '16px' }}>
                  <Link className="auth-link-strong" to="/contact">
                    Forgot password?
                  </Link>
                </div>

                <button type="submit" className="auth-submit" disabled={isLoading} style={{ cursor: 'pointer' }}>
                  <span>{isLoading ? 'Signing in...' : 'Sign in to KABUYO'}</span>
                  <span className="material-symbols-outlined">arrow_forward</span>
                </button>
              </form>

              <p className="auth-alt">
                No account yet?<br />
                <Link to="/signup">
                  Create an account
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
