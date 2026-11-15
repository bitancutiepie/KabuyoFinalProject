import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, formatPeso, formatDate } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import {
  User,
  BookmarkSimple,
  HandCoins,
  SteeringWheel,
  Car,
  Clock,
  Printer,
} from '@phosphor-icons/react';

export const BuyerDashboardPage: React.FC = () => {
  const { user, isLoading: authLoading } = useAuth();

  const { data: reservationsData } = useQuery({
    queryKey: ['my-reservations-dash'],
    queryFn: () => api.reservations.mine(),
    enabled: Boolean(user),
  });

  const { data: sellData } = useQuery({
    queryKey: ['my-sell-dash'],
    queryFn: () => api.sell.mine(),
    enabled: Boolean(user),
  });

  if (authLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="inline-block w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-xs text-[#a8afb7]">Verifying account session...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <GlassCard className="p-8 space-y-4">
          <User size={40} className="text-[#7b828a] mx-auto" />
          <h2 className="text-xl font-bold font-heading text-white">Sign In Required</h2>
          <p className="text-xs text-[#a2aab2]">
            Please sign in to access your buyer dashboard and active services.
          </p>
          <Link to="/signin">
            <Button variant="primary">Sign In</Button>
          </Link>
        </GlassCard>
      </div>
    );
  }

  const reservations = reservationsData?.reservations || [];
  const consignments = sellData?.submissions || [];
  const activeHolds = reservations.filter((r) => r.status === 'active');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-8">
      {/* Header Profile Banner */}
      <GlassCard variant="elevated" className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-white">
            <User size={28} weight="bold" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-sky-300">Buyer Account</div>
            <h1 className="text-2xl font-black font-heading text-white">{user.fullName || user.full_name}</h1>
            <p className="text-xs text-[#a2aab2]">{user.email} {user.phone ? `· ${user.phone}` : ''}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/cars">
            <Button variant="primary" size="sm" icon={<Car size={16} weight="bold" />}>
              Browse Inventory
            </Button>
          </Link>
          <Link to="/sell">
            <Button variant="glass" size="sm" icon={<HandCoins size={16} />}>
              Consign a Car
            </Button>
          </Link>
        </div>
      </GlassCard>

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <GlassCard className="p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-sky-500/10 text-sky-300">
            <BookmarkSimple size={24} weight="fill" />
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider font-semibold text-[#7b828a]">Active 48h Holds</div>
            <div className="text-2xl font-black font-heading text-white">{activeHolds.length}</div>
          </div>
        </GlassCard>

        <GlassCard className="p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-300">
            <HandCoins size={24} weight="fill" />
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider font-semibold text-[#7b828a]">Consignment Submissions</div>
            <div className="text-2xl font-black font-heading text-white">{consignments.length}</div>
          </div>
        </GlassCard>

        <GlassCard className="p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-300">
            <Clock size={24} weight="fill" />
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider font-semibold text-[#7b828a]">Lifetime Reservations</div>
            <div className="text-2xl font-black font-heading text-white">{reservations.length}</div>
          </div>
        </GlassCard>
      </div>

      {/* Active Holds Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold font-heading text-white flex items-center gap-2">
            <BookmarkSimple size={20} className="text-sky-300" /> Current Vehicle Holds
          </h2>
          <Link to="/my-reservations" className="text-xs text-sky-300 hover:text-white">
            View All ({reservations.length}) →
          </Link>
        </div>

        {activeHolds.length === 0 ? (
          <GlassCard className="p-8 text-center text-xs text-[#a2aab2]">
            No active vehicle holds. When you place a 48-hour hold, its expiration timer and voucher appear here.
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeHolds.map((res) => (
              <GlassCard key={res.id} className="p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-sky-200 font-bold">{res.ref_no}</span>
                  <Badge variant="available">Active Hold</Badge>
                </div>
                <div className="text-sm font-bold text-white">
                  {res.model_year} {res.brand} {res.model}
                </div>
                <div className="flex items-center justify-between text-xs text-[#a8afb7] pt-2 border-t border-white/5">
                  <span>Deposit: <strong className="text-white">{formatPeso(res.deposit_amount)}</strong></span>
                  <Link to={`/reservation-confirmation?ref=${res.ref_no}`}>
                    <Button size="sm" variant="glass" icon={<Printer size={12} />}>
                      Voucher
                    </Button>
                  </Link>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </div>

      {/* Consignment Submissions Section */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold font-heading text-white flex items-center gap-2">
          <HandCoins size={20} className="text-amber-300" /> My Consignment Dossiers
        </h2>

        {consignments.length === 0 ? (
          <GlassCard className="p-8 text-center text-xs text-[#a2aab2] space-y-3">
            <p>You have not submitted a car for KaBuyo consignment yet.</p>
            <Link to="/sell">
              <Button size="sm" variant="primary">
                Submit Your Car (6.5% Commission)
              </Button>
            </Link>
          </GlassCard>
        ) : (
          <div className="space-y-3">
            {consignments.map((sub) => (
              <GlassCard key={sub.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs text-white font-bold">{sub.ref_no}</span>
                    <Badge variant={sub.status === 'listed' ? 'verified' : 'neutral'}>
                      Status: {sub.status}
                    </Badge>
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    {sub.model_year} {sub.brand} {sub.model}
                  </h3>
                  <div className="text-xs text-[#7b828a]">
                    Submitted {formatDate(sub.created_at)}
                  </div>
                </div>

                <div className="text-right text-xs">
                  <div className="text-[#a2aab2]">Target Price: {formatPeso(sub.asking_price)}</div>
                  <div className="font-bold text-emerald-300">Net Payout: {formatPeso(sub.net_payout)}</div>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

