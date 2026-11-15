import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCompare } from '../../context/CompareContext';
import { Button } from '../ui/Button';
import {
  Car,
  ArrowsLeftRight,
  HandCoins,
  Calculator,
  AddressBook,
  User,
  SignOut,
  List,
  X,
  Gauge,
  BookmarkSimple,
  ShieldCheck,
} from '@phosphor-icons/react';

export const Navbar: React.FC = () => {
  const { user, isAdmin, logout } = useAuth();
  const { selectedIds } = useCompare();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinks = [
    { to: '/cars', label: 'Inventory', icon: <Car size={16} /> },
    {
      to: '/compare',
      label: 'Compare',
      icon: <ArrowsLeftRight size={16} />,
      badge: selectedIds.length > 0 ? selectedIds.length : null,
    },
    { to: '/sell', label: 'Sell Car', icon: <HandCoins size={16} /> },
    { to: '/loan-calculator', label: 'Financing', icon: <Calculator size={16} /> },
    { to: '/contact', label: 'Showroom', icon: <AddressBook size={16} /> },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 w-full px-4 sm:px-6 lg:px-8 pt-4 pb-2">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-5 py-3 rounded-2xl lg-glass lg-edge-rim">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <img
            src="/assets/logo.png"
            alt="KaBuyo Logo"
            className="w-8 h-8 object-contain transition-transform group-hover:scale-105"
          />
          <div className="flex flex-col">
            <span className="text-lg font-black font-display tracking-tight text-white group-hover:text-sky-300 transition-colors">
              KaBuyo
            </span>
            <span className="text-[10px] tracking-widest uppercase text-[#a8afb7] -mt-1 font-semibold">
              Certified Auto
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const active = isActive(link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`relative flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                  active
                    ? 'bg-white/15 text-white shadow-sm border border-white/20'
                    : 'text-[#b6bdc4] hover:text-white hover:bg-white/5'
                }`}
              >
                {link.icon}
                <span>{link.label}</span>
                {link.badge && (
                  <span className="px-1.5 py-0.2 bg-sky-500/30 text-sky-200 border border-sky-400/30 text-[10px] font-bold rounded-full">
                    {link.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Auth / Profile Controls */}
        <div className="hidden md:flex items-center gap-2.5">
          {user ? (
            <div className="flex items-center gap-2">
              {isAdmin && (
                <Link to="/admin">
                  <Button size="sm" variant="subtle" icon={<Gauge size={14} />}>
                    Admin
                  </Button>
                </Link>
              )}
              <Link to="/my-reservations">
                <Button size="sm" variant="subtle" icon={<BookmarkSimple size={14} />}>
                  My Holds
                </Button>
              </Link>
              <Link to="/buyer-dashboard">
                <Button size="sm" variant="glass" icon={<User size={14} weight="bold" />}>
                  {(user.fullName || user.full_name || 'Buyer').split(' ')[0]}
                </Button>
              </Link>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="p-2 rounded-xl text-[#b6bdc4] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <SignOut size={16} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/signin">
                <Button size="sm" variant="subtle" icon={<User size={14} />}>
                  Sign In
                </Button>
              </Link>
              <Link to="/signup">
                <Button size="sm" variant="primary">
                  Register
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Hamburger */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 text-[#b6bdc4] hover:text-white focus:outline-none cursor-pointer"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={22} weight="bold" /> : <List size={22} weight="bold" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-4 top-20 z-50 p-5 rounded-2xl lg-glass lg-edge-rim animate-in fade-in slide-in-from-top-4 duration-200">
          <nav className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-semibold ${
                  isActive(link.to) ? 'bg-white/15 text-white' : 'text-[#b6bdc4] hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {link.icon}
                  <span>{link.label}</span>
                </div>
                {link.badge && (
                  <span className="px-2 py-0.5 bg-sky-500/30 text-sky-200 border border-sky-400/30 text-xs font-bold rounded-full">
                    {link.badge}
                  </span>
                )}
              </Link>
            ))}

            <div className="pt-3 mt-2 border-t border-white/10 flex flex-col gap-2">
              {user ? (
                <>
                  <Link
                    to="/buyer-dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm text-white font-medium hover:bg-white/5"
                  >
                    <User size={16} />
                    <span>Buyer Dashboard ({user.fullName || user.full_name})</span>
                  </Link>
                  <Link
                    to="/my-reservations"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm text-white font-medium hover:bg-white/5"
                  >
                    <BookmarkSimple size={16} />
                    <span>My Reservations</span>
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm text-sky-300 font-semibold hover:bg-white/5"
                    >
                      <Gauge size={16} />
                      <span>Admin Management</span>
                    </Link>
                  )}
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleLogout();
                    }}
                    className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm text-red-300 font-medium hover:bg-red-500/10 cursor-pointer text-left"
                  >
                    <SignOut size={16} />
                    <span>Sign Out</span>
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link to="/signin" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="glass" className="w-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/signup" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="primary" className="w-full">
                      Register
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};

