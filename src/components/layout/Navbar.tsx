import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, isAdmin, logout } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 30);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = async () => {
    await logout();
    setAccountMenuOpen(false);
    navigate('/');
  };

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <header className={`site-header ${isScrolled ? 'is-scrolled' : ''}`} id="site-header" style={{ position: 'sticky', top: 0, zIndex: 900 }}>
      <div className="header-container">
        <Link to="/" className="brand-logo" id="header-logo" style={{ textDecoration: 'none' }}>
          <img src="/assets/logo.png" alt="KaBuyo Logo" />
          <span className="brand-name">KaBuyo</span>
        </Link>

        <nav className="site-nav" id="primary-nav" aria-label="Main Navigation">
          <Link to="/" className={isActive('/') && location.pathname === '/' ? 'active' : ''} id="nav-home">
            Home
          </Link>
          <Link to="/cars" className={isActive('/cars') ? 'active' : ''} id="nav-cars">
            Buy Cars
          </Link>
          <Link to="/sell" className={isActive('/sell') ? 'active' : ''} id="nav-sell">
            Sell Your Car
          </Link>
          <Link to="/compare" className={isActive('/compare') ? 'active' : ''} id="nav-compare">
            Compare
          </Link>
          <Link to="/contact" className={isActive('/contact') ? 'active' : ''} id="nav-contact">
            Contact Us
          </Link>
        </nav>

        <div className="header-actions">
          {user ? (
            <div className="account-menu-wrapper" style={{ position: 'relative' }}>
              <button
                type="button"
                className="btn-pill-auth"
                id="account-menu-trigger"
                aria-haspopup="true"
                aria-expanded={accountMenuOpen}
                onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                title="Account Menu"
                style={{ cursor: 'pointer' }}
              >
                <span className="btn-pill-auth-text">
                  {isAdmin ? 'Admin Console' : (user.fullName || user.full_name || 'My Account').split(' ')[0]}
                </span>
                <div className="btn-pill-auth-icon">
                  <i className="ph ph-user ph-light lg-icon"></i>
                </div>
              </button>

              {accountMenuOpen && (
                <div
                  className="account-dropdown-menu"
                  id="account-dropdown-menu"
                  role="menu"
                  style={{
                    display: 'block',
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    marginTop: '8px',
                    zIndex: 1000,
                  }}
                >
                  <div className="account-menu-heading">Account menu</div>
                  {isAdmin ? (
                    <>
                      <Link to="/admin" className="account-menu-item" onClick={() => setAccountMenuOpen(false)}>
                        Admin Dashboard
                      </Link>
                      <Link to="/admin/inventory" className="account-menu-item" onClick={() => setAccountMenuOpen(false)}>
                        Manage Inventory
                      </Link>
                      <Link to="/admin/reservations" className="account-menu-item" onClick={() => setAccountMenuOpen(false)}>
                        Reservations Ledger
                      </Link>
                      <Link to="/admin/consignments" className="account-menu-item" onClick={() => setAccountMenuOpen(false)}>
                        Consignments Queue
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link to="/buyer-dashboard" className="account-menu-item" onClick={() => setAccountMenuOpen(false)}>
                        Account Overview
                      </Link>
                      <Link to="/my-reservations" className="account-menu-item" onClick={() => setAccountMenuOpen(false)}>
                        My Reservations
                      </Link>
                      <Link to="/buyer-dashboard" className="account-menu-item" onClick={() => setAccountMenuOpen(false)}>
                        My Test Drives
                      </Link>
                      <Link to="/contact" className="account-menu-item" onClick={() => setAccountMenuOpen(false)}>
                        My Inquiries
                      </Link>
                      <Link to="/sell" className="account-menu-item" onClick={() => setAccountMenuOpen(false)}>
                        My Submissions
                      </Link>
                    </>
                  )}
                  <div className="account-menu-divider"></div>
                  <button
                    type="button"
                    className="account-menu-item sign-out"
                    onClick={handleLogout}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/signin" className="btn-pill-auth" id="btn-signin" title="Sign In" style={{ textDecoration: 'none' }}>
              <span className="btn-pill-auth-text">Sign In</span>
              <div className="btn-pill-auth-icon">
                <i className="ph ph-user ph-light lg-icon"></i>
              </div>
            </Link>
          )}

          <button
            type="button"
            className={`glass-nav-toggle ${mobileMenuOpen ? 'is-open' : ''}`}
            id="lg-nav-toggle"
            aria-label="Open navigation"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <span className="glass-nav-toggle-bar"></span>
            <span className="glass-nav-toggle-bar"></span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg-mobile-drawer lg-glass"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            left: '16px',
            right: '16px',
            borderRadius: '20px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            zIndex: 950,
          }}
        >
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            style={{ color: '#fff', textDecoration: 'none', padding: '10px 14px', borderRadius: '10px' }}
          >
            Home
          </Link>
          <Link
            to="/cars"
            onClick={() => setMobileMenuOpen(false)}
            style={{ color: '#fff', textDecoration: 'none', padding: '10px 14px', borderRadius: '10px' }}
          >
            Buy Cars
          </Link>
          <Link
            to="/sell"
            onClick={() => setMobileMenuOpen(false)}
            style={{ color: '#fff', textDecoration: 'none', padding: '10px 14px', borderRadius: '10px' }}
          >
            Sell Your Car
          </Link>
          <Link
            to="/compare"
            onClick={() => setMobileMenuOpen(false)}
            style={{ color: '#fff', textDecoration: 'none', padding: '10px 14px', borderRadius: '10px' }}
          >
            Compare Cars
          </Link>
          <Link
            to="/loan-calculator"
            onClick={() => setMobileMenuOpen(false)}
            style={{ color: '#fff', textDecoration: 'none', padding: '10px 14px', borderRadius: '10px' }}
          >
            Loan Calculator
          </Link>
          <Link
            to="/contact"
            onClick={() => setMobileMenuOpen(false)}
            style={{ color: '#fff', textDecoration: 'none', padding: '10px 14px', borderRadius: '10px' }}
          >
            Contact Us
          </Link>
          {user ? (
            <>
              <div style={{ height: '1px', background: 'rgba(255,255,255,0.1)', margin: '4px 0' }} />
              {isAdmin ? (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{ color: '#fff', textDecoration: 'none', padding: '10px 14px' }}
                >
                  Admin Console
                </Link>
              ) : (
                <Link
                  to="/buyer-dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{ color: '#fff', textDecoration: 'none', padding: '10px 14px' }}
                >
                  My Dashboard
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                style={{
                  color: '#f87171',
                  background: 'transparent',
                  border: 'none',
                  textAlign: 'left',
                  padding: '10px 14px',
                  cursor: 'pointer',
                  fontSize: '14px',
                }}
              >
                Sign Out
              </button>
            </>
          ) : (
            <Link
              to="/signin"
              onClick={() => setMobileMenuOpen(false)}
              style={{ color: '#fff', textDecoration: 'none', padding: '10px 14px', fontWeight: 600 }}
            >
              Sign In &rarr;
            </Link>
          )}
        </div>
      )}
    </header>
  );
};
