import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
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
  User,
  ArrowLeft,
} from '@phosphor-icons/react';

export const AdminLayout: React.FC = () => {
  const { user, isAdmin, logout, isLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const { data: summary } = useQuery({
    queryKey: ['admin-summary'],
    queryFn: () => api.admin.summary(),
    enabled: !!user && isAdmin,
  });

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

  const kpis = summary?.kpis;

  return (
    <div className="admin-body" style={{ minHeight: '100vh' }}>
      <div className="lg-ambient" aria-hidden="true">
        <span className="lg-orb lg-orb--a"></span>
        <span className="lg-orb lg-orb--b"></span>
        <span className="lg-orb lg-orb--c"></span>
      </div>

      <div className="adm">
        {/* Left rail */}
        <aside className="adm-side" id="adm-side">
          <Link to="/" className="adm-brand">
            <img src="/assets/logo.png" alt="KaBuyo Logo" />
            <span>KaBuyo Operations</span>
          </Link>

          <p className="adm-side-label">Main</p>

          <nav className="adm-nav" id="adm-nav" aria-label="Admin sections">
            <Link
              to="/admin"
              className={`adm-nav-item ${location.pathname === '/admin' ? 'is-active' : ''}`}
            >
              <SquaresFour size={18} />
              Overview
            </Link>
            <Link
              to="/admin/inventory"
              className={`adm-nav-item ${location.pathname === '/admin/inventory' ? 'is-active' : ''}`}
            >
              <Car size={18} />
              Inventory
            </Link>
            <Link
              to="/admin/reservations"
              className={`adm-nav-item ${location.pathname === '/admin/reservations' ? 'is-active' : ''}`}
            >
              <BookmarkSimple size={18} />
              Reservations
              <span className={`adm-count ${!kpis?.activeHolds ? 'is-zero' : ''}`}>
                {kpis?.activeHolds ?? 0}
              </span>
            </Link>
            <Link
              to="/admin/test-drives"
              className={`adm-nav-item ${location.pathname === '/admin/test-drives' ? 'is-active' : ''}`}
            >
              <SteeringWheel size={18} />
              Test drives
              <span className={`adm-count ${!kpis?.newTestDrives ? 'is-zero' : ''}`}>
                {kpis?.newTestDrives ?? 0}
              </span>
            </Link>
            <Link
              to="/admin/consignments"
              className={`adm-nav-item ${location.pathname === '/admin/consignments' ? 'is-active' : ''}`}
            >
              <HandCoins size={18} />
              Seller requests
              <span className={`adm-count ${!kpis?.pendingConsignments ? 'is-zero' : ''}`}>
                {kpis?.pendingConsignments ?? 0}
              </span>
            </Link>
          </nav>

          <p className="adm-side-label">Mailbox</p>

          <nav className="adm-nav" aria-label="Mailbox">
            <Link
              to="/admin/messages"
              className={`adm-nav-item ${location.pathname === '/admin/messages' ? 'is-active' : ''}`}
            >
              <ChatCircle size={18} />
              Messages
              <span className={`adm-count ${!kpis?.newInquiries ? 'is-zero' : ''}`}>
                {kpis?.newInquiries ?? 0}
              </span>
            </Link>
            <Link
              to="/admin/reviews"
              className={`adm-nav-item ${location.pathname === '/admin/reviews' ? 'is-active' : ''}`}
            >
              <Star size={18} />
              Reviews
              <span className={`adm-count ${!kpis?.pendingReviews ? 'is-zero' : ''}`}>
                {kpis?.pendingReviews ?? 0}
              </span>
            </Link>
          </nav>

          <div className="adm-sidebar-account">
            <span className="adm-account-dot">
              <User size={15} />
            </span>
            <div>
              <div className="adm-account-name">{user.name || user.email.split('@')[0]}</div>
              <div className="adm-account-role">Administrator</div>
            </div>
          </div>

          <button type="button" className="adm-signout" onClick={handleLogout}>
            <SignOut size={16} />
            Sign out
          </button>
        </aside>

        {/* Right side */}
        <div className="adm-main">
          <header className="adm-top">
            <Link to="/" className="adm-back">
              <ArrowLeft size={16} />
              Back to the website
            </Link>
            <span className="adm-demo-badge">Demo data</span>
            <span className="adm-account">
              <span>{user.name || user.email}</span>
              <span className="adm-account-dot">
                <User size={14} />
              </span>
            </span>
          </header>

          <main className="adm-views" id="admin-content">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};
