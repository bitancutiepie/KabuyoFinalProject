import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { AmbientLight } from '../../components/layout/AmbientLight';
import { Button } from '../../components/ui/Button';
import {
  SquaresFour,
  Car,
  BookmarkSimple,
  HandCoins,
  SteeringWheel,
  ChatCircle,
  Star,
  ArrowLeft,
  SignOut,
  ShieldCheck,
  Warning,
} from '@phosphor-icons/react';

export const AdminLayout: React.FC = () => {
  const { user, isAdmin, logout, isLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0b0c0e] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#0b0c0e] flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 rounded-2xl lg-glass text-center space-y-4">
          <Warning size={48} className="text-amber-400 mx-auto" />
          <h2 className="text-2xl font-bold font-heading text-white">Administrator Access Required</h2>
          <p className="text-xs text-[#a2aab2]">
            You must be signed in with an authorized KaBuyo administrative account to access this management dashboard.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link to="/signin">
              <Button variant="primary">Sign In as Admin</Button>
            </Link>
            <Link to="/">
              <Button variant="subtle">Back to Website</Button>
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
    { to: '/admin/inventory', label: 'Car Inventory', icon: <Car size={16} /> },
    { to: '/admin/reservations', label: 'Reservations', icon: <BookmarkSimple size={16} /> },
    { to: '/admin/consignments', label: 'Consignment Dossiers', icon: <HandCoins size={16} /> },
    { to: '/admin/test-drives', label: 'Test Drive Bookings', icon: <SteeringWheel size={16} /> },
    { to: '/admin/messages', label: 'Customer Inquiries', icon: <ChatCircle size={16} /> },
    { to: '/admin/reviews', label: 'Review Moderation', icon: <Star size={16} /> },
  ];

  return (
    <div className="min-h-screen flex bg-[#0b0c0e] text-[#f6f7f8] relative">
      <AmbientLight />

      {/* Admin Sidebar */}
      <aside className="w-64 border-r border-white/10 bg-black/40 backdrop-blur-xl flex flex-col justify-between shrink-0 hidden md:flex z-20">
        <div className="p-6 space-y-6">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/assets/logo.png" alt="KaBuyo" className="w-8 h-8 object-contain" />
            <div className="flex flex-col">
              <span className="text-lg font-black font-display text-white">KaBuyo Admin</span>
              <span className="text-[10px] uppercase font-bold text-sky-300">Management Suite</span>
            </div>
          </Link>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    active
                      ? 'bg-white/15 text-white border border-white/20 shadow-sm'
                      : 'text-[#b6bdc4] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom User info & Back */}
        <div className="p-6 border-t border-white/10 space-y-3">
          <Link to="/" className="flex items-center gap-2 text-xs text-[#a2aab2] hover:text-white transition-colors">
            <ArrowLeft size={14} /> Back to Live Website
          </Link>

          <div className="pt-2 flex items-center justify-between text-xs">
            <div className="truncate">
              <div className="font-bold text-white truncate">{user.fullName || user.full_name}</div>
              <div className="text-[10px] text-sky-300 uppercase">Administrator</div>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-[#7b828a] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <SignOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Admin Content Area */}
      <div className="flex-1 flex flex-col min-w-0 z-10 overflow-y-auto max-h-screen">
        {/* Mobile topbar */}
        <div className="md:hidden p-4 border-b border-white/10 flex items-center justify-between bg-black/40">
          <Link to="/" className="flex items-center gap-2">
            <img src="/assets/logo.png" alt="KaBuyo" className="w-6 h-6 object-contain" />
            <span className="font-bold text-white text-sm">KaBuyo Admin</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/">
              <Button size="sm" variant="subtle">Exit</Button>
            </Link>
          </div>
        </div>

        {/* Mobile scrollable tabs */}
        <div className="md:hidden flex overflow-x-auto p-2 gap-2 border-b border-white/10 bg-black/20">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                location.pathname === item.to ? 'bg-white/20 text-white' : 'text-[#a2aab2]'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <main className="flex-1 p-6 sm:p-8 lg:p-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

