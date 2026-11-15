import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { AmbientLight } from './AmbientLight';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { useCompare } from '../../context/CompareContext';
import { useGlassInteractions } from '../../hooks/useGlassInteractions';
import { ArrowsLeftRight, X } from '@phosphor-icons/react';

export const AppLayout: React.FC = () => {
  useGlassInteractions();
  const { selectedIds, clearCompare } = useCompare();
  const location = useLocation();

  const isComparePage = location.pathname === '/compare';
  const isAdminPage = location.pathname.startsWith('/admin');

  return (
    <div className="main-site-content site-revealed" id="main-site" style={{ position: 'relative', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Background Ambient Lighting (Glassmorphism 2.0) */}
      <AmbientLight />

      {/* Primary Floating Navbar */}
      {!isComparePage && <Navbar />}

      {/* Main Routed View */}
      <main style={{ flex: 1, position: 'relative', zIndex: 1 }}>
        <Outlet />
      </main>

      {/* Footer */}
      {!isAdminPage && <Footer />}

      {/* Floating Compare Tray if 1+ items selected and not on compare page */}
      {selectedIds.length > 0 && !isComparePage && !isAdminPage && (
        <aside
          aria-label="Vehicle comparison tray"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 999,
          }}
        >
          <div
            className="lg-glass"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 18px',
              borderRadius: '16px',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.8)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 600, color: '#fff' }}>
              <ArrowsLeftRight size={16} />
              <span>{selectedIds.length} car{selectedIds.length > 1 ? 's' : ''} selected</span>
            </div>
            <Link
              to="/compare"
              className="btn-browse"
              style={{ padding: '8px 16px', fontSize: '12px', textDecoration: 'none' }}
            >
              Compare Now
            </Link>
            <button
              onClick={clearCompare}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#7b828a',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                padding: '4px',
              }}
              title="Clear all"
            >
              <X size={16} />
            </button>
          </div>
        </aside>
      )}
    </div>
  );
};
