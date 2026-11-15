import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  SquaresFour,
  Car,
  BookmarkSimple,
  HandCoins,
  SteeringWheel,
  ChatCircle,
  Star,
  SignOut,
  Warning,
} from '@phosphor-icons/react';

export const AdminLayout: React.FC = () => {
  const { user, isAdmin, logout, isLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', background: '#0b0c0e', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: '#9ca3af' }}>Authenticating administrative access...</div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div style={{ minHeight: '100vh', background: '#0b0c0e', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <div className="lg-glass" style={{ maxWidth: '440px', width: '100%', padding: '36px', borderRadius: '20px', textAlign: 'center' }}>
          <Warning size={48} color="#f59e0b" style={{ margin: '0 auto 16px' }} />
          <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>
            Administrator Access Required
          </h2>
          <p style={{ fontSize: '13px', color: '#9ca3af', marginBottom: '24px' }}>
            You must be signed in with an authorized KaBuyo administrative account to access this management console.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <Link to="/signin" className="btn-auth-white" style={{ textDecoration: 'none', padding: '10px 18px', fontSize: '12px' }}>
              Sign In as Admin
            </Link>
            <Link to="/" className="btn-dashboard" style={{ textDecoration: 'none', padding: '10px 18px', fontSize: '12px' }}>
              Return to Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navItems = [
    { to: '/admin', label: 'Analytics Overview', icon: <SquaresFour size={16} /> },
    { to: '/admin/inventory', label: 'Inventory Fleet', icon: <Car size={16} /> },
    { to: '/admin/reservations', label: 'Reservations Ledger', icon: <BookmarkSimple size={16} /> },
    { to: '/admin/consignments', label: 'Consignment Dossiers', icon: <HandCoins size={16} /> },
    { to: '/admin/test-drives', label: 'Test Drive Bookings', icon: <SteeringWheel size={16} /> },
    { to: '/admin/messages', label: 'Inquiries Inbox', icon: <ChatCircle size={16} /> },
    { to: '/admin/reviews', label: 'Review Moderation', icon: <Star size={16} /> },
  ];

  return (
    <div className="admin-body">
      <div className="adm">
        {/* Sidebar */}
        <aside className="adm-side">
          <Link to="/" className="adm-brand">
            <img src="/assets/logo.png" alt="KaBuyo" />
            <span>KABUYO OPERATIONS</span>
          </Link>

          <div className="adm-side-label">Operations Console</div>

          <nav className="adm-nav" aria-label="Admin Navigation">
            {navItems.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`adm-nav-item ${active ? 'is-active' : ''}`}
                  style={{
                    background: active ? 'rgba(255,255,255,0.12)' : 'transparent',
                    color: active ? '#ffffff' : '#c4c7c8',
                  }}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div style={{ marginTop: 'auto', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <div style={{ fontSize: '11px', color: '#9ca3af' }}>
                Signed in as <strong style={{ color: '#fff' }}>{user.email}</strong>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Link
                to="/"
                className="adm-nav-item"
                style={{ flex: 1, padding: '8px 10px', fontSize: '11px', justifyContent: 'center' }}
              >
                Website
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="adm-nav-item"
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  fontSize: '11px',
                  justifyContent: 'center',
                  color: '#f87171',
                }}
              >
                Sign Out
              </button>
            </div>
          </div>
        </aside>

        {/* Main Console View */}
        <div style={{ padding: '32px 40px', minWidth: 0, overflowY: 'auto' }}>
          <Outlet />
        </div>
      </div>
    </div>
  );
};
