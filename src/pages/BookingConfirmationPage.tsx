import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { CheckCircle, SteeringWheel, MapPin, Phone, Car } from '@phosphor-icons/react';

export const BookingConfirmationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const ref = searchParams.get('ref') || 'TD-PENDING';

  return (
    <div className="max-w-2xl mx-auto px-4 py-16 sm:py-20 text-center">
      <GlassCard variant="elevated" className="p-8 sm:p-12 space-y-6">
        <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
          <CheckCircle size={40} weight="fill" />
        </div>

        <h1 className="text-3xl font-extrabold font-heading text-white">
          Test Drive Scheduled
        </h1>
        <p className="text-xs sm:text-sm text-[#b6bdc4] leading-relaxed max-w-md mx-auto">
          We have reserved your test drive slot at CJM Auto Garage. A concierge representative will call you to confirm your schedule.
        </p>

        <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#a2aab2] space-y-1">
          <div className="text-[10px] uppercase font-bold text-[#7b828a]">Booking Reference</div>
          <div className="font-mono text-xl font-bold text-white tracking-widest">{ref}</div>
        </div>

        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-xs text-left space-y-2 text-[#b6bdc4]">
          <div className="flex items-start gap-2.5">
            <MapPin size={16} className="text-sky-300 shrink-0 mt-0.5" />
            <span>Showroom: CJM Auto Garage, Calayaan, Sta. Teresita, Batangas</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Phone size={16} className="text-sky-300 shrink-0" />
            <span>Hotline: +63 917 123 4567</span>
          </div>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/cars">
            <Button variant="primary" icon={<Car size={16} weight="bold" />}>
              Back to Inventory
            </Button>
          </Link>
          <Link to="/buyer-dashboard">
            <Button variant="glass">
              Go to Buyer Dashboard
            </Button>
          </Link>
        </div>
      </GlassCard>
    </div>
  );
};

