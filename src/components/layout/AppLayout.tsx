import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { AmbientLight } from './AmbientLight';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { useCompare } from '../../context/CompareContext';
import { ArrowsLeftRight, X } from '@phosphor-icons/react';
import { Button } from '../ui/Button';

export const AppLayout: React.FC = () => {
  const { selectedIds, clearCompare } = useCompare();
  const location = useLocation();

  const isComparePage = location.pathname === '/compare';
  const isAdminPage = location.pathname.startsWith('/admin');

  return (
    <div className="relative min-h-screen flex flex-col bg-[#0b0c0e] text-[#f6f7f8] selection:bg-white/20 selection:text-white overflow-x-hidden max-w-[100vw]">
      {/* Background Ambient Lighting (Glassmorphism 2.0) */}
      <AmbientLight />

      {/* Primary Floating Navbar */}
      <Navbar />

      {/* Main Routed View */}
      <main className="flex-1 relative z-10">
        <Outlet />
      </main>

      {/* Floating Compare Tray if 1+ items selected and not on compare page */}
      {selectedIds.length > 0 && !isComparePage && !isAdminPage && (
        <aside
          aria-label="Vehicle comparison tray"
          className="fixed bottom-6 right-6 z-40 animate-in fade-in slide-in-from-bottom-5 duration-300"
        >
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl lg-glass lg-edge-rim shadow-2xl border border-white/25">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <ArrowsLeftRight size={16} className="text-sky-300" />
              <span>{selectedIds.length} car{selectedIds.length > 1 ? 's' : ''} in comparison</span>
            </div>
            <Link to="/compare">
              <Button size="sm" variant="primary">
                Compare Now
              </Button>
            </Link>
            <button
              onClick={clearCompare}
              className="p-1 rounded-lg text-[#7b828a] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Clear all"
            >
              <X size={14} />
            </button>
          </div>
        </aside>
      )}

      {/* Footer */}
      {!isAdminPage && <Footer />}
    </div>
  );
};

