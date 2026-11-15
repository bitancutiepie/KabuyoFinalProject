import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, formatPeso, formatDate } from '../services/api';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import {
  CheckCircle,
  Clock,
  Printer,
  MapPin,
  Phone,
  BookmarkSimple,
  ShieldCheck,
  House,
} from '@phosphor-icons/react';

export const ReservationConfirmationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const ref = searchParams.get('ref');

  const { data: receiptData, isLoading, error } = useQuery({
    queryKey: ['reservation-receipt', ref],
    queryFn: () => (ref ? api.reservations.receipt(ref) : Promise.reject('No ref')),
    enabled: Boolean(ref),
  });

  // Calculate live countdown to expires_at
  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number } | null>(null);

  useEffect(() => {
    if (!receiptData?.reservation?.expires_at) return;

    const target = new Date(receiptData.reservation.expires_at).getTime();

    const updateTimer = () => {
      const now = Date.now();
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeft(null);
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft({ hours, minutes, seconds });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [receiptData]);

  if (isLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="inline-block w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-xs text-[#a8afb7]">Generating reservation voucher...</p>
      </div>
    );
  }

  if (error || !receiptData) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <GlassCard className="p-8 space-y-4">
          <h2 className="text-xl font-bold font-heading text-white">Receipt Not Found</h2>
          <p className="text-xs text-[#a2aab2]">
            Could not locate a reservation matching reference: {ref}
          </p>
          <Link to="/cars">
            <Button variant="primary">Return to Inventory</Button>
          </Link>
        </GlassCard>
      </div>
    );
  }

  const { reservation, car } = receiptData;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Top Banner */}
      <div className="text-center space-y-3 mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
          <CheckCircle size={32} weight="fill" />
        </div>
        <h1 className="text-3xl font-black font-heading text-white">Vehicle Hold Confirmed</h1>
        <p className="text-xs sm:text-sm text-[#b6bdc4] max-w-lg mx-auto">
          Your 48-hour exclusive hold is now active. The listing is removed from public reservation.
        </p>
      </div>

      {/* Main Voucher Card */}
      <GlassCard variant="elevated" className="p-6 sm:p-10 space-y-8 border-white/25">
        {/* Voucher Header Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-white/10 gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7b828a] block">
              Reservation Reference
            </span>
            <span className="text-xl font-mono font-bold text-white tracking-wider">
              {reservation.ref_no}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="available">Active 48-Hour Hold</Badge>
            <Button
              size="sm"
              variant="subtle"
              icon={<Printer size={14} />}
              onClick={() => window.print()}
            >
              Print Receipt
            </Button>
          </div>
        </div>

        {/* Live Countdown Box */}
        {timeLeft && (
          <div className="p-5 rounded-2xl bg-sky-500/10 border border-sky-400/20 text-center space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-sky-200 flex items-center justify-center gap-2">
              <Clock size={16} weight="fill" /> Exclusive Hold Remaining
            </div>
            <div className="flex items-center justify-center gap-3 text-2xl sm:text-3xl font-mono font-bold text-white">
              <div className="p-2 rounded-xl bg-black/40 min-w-[50px]">{String(timeLeft.hours).padStart(2, '0')}h</div>
              <span>:</span>
              <div className="p-2 rounded-xl bg-black/40 min-w-[50px]">{String(timeLeft.minutes).padStart(2, '0')}m</div>
              <span>:</span>
              <div className="p-2 rounded-xl bg-black/40 min-w-[50px]">{String(timeLeft.seconds).padStart(2, '0')}s</div>
            </div>
            <div className="text-[11px] text-[#a2aab2]">
              Expires on {formatDate(reservation.expires_at)}
            </div>
          </div>
        )}

        {/* Vehicle & Deposit Specs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#a8afb7]">
              Vehicle Details
            </h4>
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2 text-xs">
              <div className="font-bold text-white text-sm">
                {car?.model_year} {car?.brand} {car?.model} {car?.variant || ''}
              </div>
              <div className="text-[#a2aab2]">Stock Number: #{car?.stock_no}</div>
              <div className="text-[#a2aab2]">Mileage: {car?.mileage_km} km</div>
              <div className="text-[#a2aab2] capitalize">Transmission: {car?.transmission}</div>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#a8afb7]">
              Deposit Breakdown
            </h4>
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#a8afb7]">Vehicle Price:</span>
                <span className="text-white font-bold">{formatPeso(car?.price)}</span>
              </div>
              <div className="flex justify-between text-sky-300 font-bold">
                <span>Hold Deposit (2%):</span>
                <span>{formatPeso(reservation.deposit_amount)}</span>
              </div>
              <div className="flex justify-between text-[#7b828a] pt-1 border-t border-white/5">
                <span>Buyer Contact:</span>
                <span className="text-white">{reservation.buyer_name}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Showroom Claim Instructions */}
        <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3 text-xs text-[#b6bdc4]">
          <h4 className="font-bold text-white flex items-center gap-2">
            <MapPin size={16} className="text-sky-300" />
            Next Step: Visit CJM Auto Garage Showroom
          </h4>
          <p className="text-[11px] leading-relaxed">
            Please present this voucher or reference <strong className="text-white">{reservation.ref_no}</strong> upon arrival at <strong>CJM Auto Garage, Calayaan, Sta. Teresita, Batangas</strong>. Our sales manager will hand over the full 160-point diagnostic dossier and assist with vehicle inspection and LTO paperwork.
          </p>
          <div className="flex items-center gap-2 text-[11px] text-white">
            <Phone size={14} className="text-sky-300" />
            <span>Showroom Hotline: +63 917 123 4567</span>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="flex flex-wrap items-center justify-between pt-4 border-t border-white/10 gap-3">
          <Link to="/my-reservations">
            <Button variant="subtle" icon={<BookmarkSimple size={14} />}>
              View in My Reservations
            </Button>
          </Link>
          <Link to="/cars">
            <Button variant="glass" icon={<House size={14} />}>
              Back to Catalog
            </Button>
          </Link>
        </div>
      </GlassCard>
    </div>
  );
};

