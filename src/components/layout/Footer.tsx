import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Envelope, ShieldCheck } from '@phosphor-icons/react';

export const Footer: React.FC = () => {
  return (
    <footer className="relative mt-20 border-t border-white/10 bg-black/40 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Brand info */}
          <div className="space-y-4 md:col-span-1">
            <Link to="/" className="flex items-center gap-2.5">
              <img src="/assets/logo.png" alt="KaBuyo" className="w-8 h-8 object-contain" />
              <span className="text-xl font-black font-display text-white">KaBuyo</span>
            </Link>
            <p className="text-xs text-[#a2aab2] leading-relaxed">
              Southern Luzon's premier curated automotive marketplace. Certified pre-owned vehicles with 160-point multi-point diagnostic inspection and transparent pricing.
            </p>
            <div className="flex items-center gap-2 text-xs text-sky-300 font-medium">
              <ShieldCheck size={16} weight="fill" />
              <span>100% Clean Title Guaranteed</span>
            </div>
          </div>

          {/* Marketplace Navigation */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">Marketplace</h4>
            <ul className="space-y-2.5 text-xs text-[#b6bdc4]">
              <li>
                <Link to="/cars" className="hover:text-white transition-colors">
                  Browse All Cars
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-white transition-colors">
                  Compare Vehicles
                </Link>
              </li>
              <li>
                <Link to="/sell" className="hover:text-white transition-colors">
                  Consign / Sell Your Car
                </Link>
              </li>
              <li>
                <Link to="/loan-calculator" className="hover:text-white transition-colors">
                  Auto Financing Calculator
                </Link>
              </li>
            </ul>
          </div>

          {/* Buyer Services */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">Buyer Services</h4>
            <ul className="space-y-2.5 text-xs text-[#b6bdc4]">
              <li>
                <Link to="/my-reservations" className="hover:text-white transition-colors">
                  Track 48-Hour Hold
                </Link>
              </li>
              <li>
                <Link to="/buyer-dashboard" className="hover:text-white transition-colors">
                  Buyer Dashboard
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Book VIP Test Drive
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Warranty & Diagnostics
                </Link>
              </li>
            </ul>
          </div>

          {/* Showroom & Contact */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">Showroom & Garage</h4>
            <div className="space-y-3 text-xs text-[#a2aab2]">
              <div className="flex items-start gap-2.5">
                <MapPin size={16} className="text-white shrink-0 mt-0.5" />
                <span>CJM Auto Garage, Calayaan, Sta. Teresita, Batangas</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone size={16} className="text-white shrink-0" />
                <span>+63 917 123 4567</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Envelope size={16} className="text-white shrink-0" />
                <span>contact@kabuyo.ph</span>
              </div>
              <div className="pt-2 text-[11px] text-[#7b828a]">
                Mon – Sat: 8:00 AM – 6:00 PM <br />
                Sunday: By Appointment
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#7b828a]">
          <p>© {new Date().getFullYear()} KaBuyo Automotive Marketplace. All rights reserved.</p>
          <div className="flex gap-6">
            <span className="hover:text-[#b6bdc4] cursor-pointer">Terms & Conditions</span>
            <span className="hover:text-[#b6bdc4] cursor-pointer">Privacy Policy</span>
            <span className="hover:text-[#b6bdc4] cursor-pointer">Security Audit</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

