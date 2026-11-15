import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, formatPeso, formatDate } from '../../services/api';
import { GlassCard } from '../../components/ui/GlassCard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AnalyticsChart } from '../../components/admin/AnalyticsChart';
import {
  Car,
  BookmarkSimple,
  HandCoins,
  CurrencyCircleDollar,
  ChatCircle,
  Clock,
  ArrowUpRight,
} from '@phosphor-icons/react';

export const AdminDashboardPage: React.FC = () => {
  const { data: summary, isLoading } = useQuery({
    queryKey: ['admin-summary'],
    queryFn: () => api.admin.summary(),
  });

  const kpis = summary?.kpis || {
    inventory_total: 0,
    inventory_available: 0,
    active_holds: 0,
    sales_mtd: 0,
    revenue_mtd: 0,
    pending_consignments: 0,
    new_inquiries: 0,
  };

  const recentReservations = summary?.recent_reservations || [];
  const pendingConsignments = summary?.pending_consignments || [];

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-1">
          Operations & Performance
        </div>
        <h1 className="text-3xl font-black font-heading text-white">
          Executive Analytics Overview
        </h1>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard className="p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-sky-500/10 text-sky-300">
            <Car size={24} weight="fill" />
          </div>
          <div>
            <div className="text-[11px] uppercase font-bold text-[#7b828a]">Inventory Available</div>
            <div className="text-2xl font-black font-heading text-white">
              {kpis.inventory_available} <span className="text-xs text-[#7b828a]">/ {kpis.inventory_total} total</span>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-300">
            <BookmarkSimple size={24} weight="fill" />
          </div>
          <div>
            <div className="text-[11px] uppercase font-bold text-[#7b828a]">Active 48h Holds</div>
            <div className="text-2xl font-black font-heading text-white">{kpis.active_holds}</div>
          </div>
        </GlassCard>

        <GlassCard className="p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-300">
            <CurrencyCircleDollar size={24} weight="fill" />
          </div>
          <div>
            <div className="text-[11px] uppercase font-bold text-[#7b828a]">Revenue (MTD)</div>
            <div className="text-2xl font-black font-heading text-white">{formatPeso(kpis.revenue_mtd)}</div>
          </div>
        </GlassCard>

        <GlassCard className="p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-purple-500/10 text-purple-300">
            <HandCoins size={24} weight="fill" />
          </div>
          <div>
            <div className="text-[11px] uppercase font-bold text-[#7b828a]">Pending Consignments</div>
            <div className="text-2xl font-black font-heading text-white">{kpis.pending_consignments}</div>
          </div>
        </GlassCard>
      </div>

      {/* Analytics Chart Section */}
      <GlassCard className="p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Monthly Sales & Inquiries Velocity
            </h3>
            <p className="text-xs text-[#a2aab2]">Completed transactions and customer inquiry volume</p>
          </div>
        </div>

        <AnalyticsChart
          type="line"
          labels={['Week 1', 'Week 2', 'Week 3', 'Week 4']}
          data={[3, 7, 5, 12]}
          label="Dealership Inquiries & Holds"
        />
      </GlassCard>

      {/* Two Column Section: Recent Holds & Consignments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Reservations */}
        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <Clock size={16} className="text-sky-300" /> Recent 48-Hour Holds
            </h3>
            <span className="text-xs text-[#7b828a]">{recentReservations.length} recorded</span>
          </div>

          {recentReservations.length === 0 ? (
            <p className="text-xs text-[#7b828a] py-6 text-center">No active holds recorded.</p>
          ) : (
            <div className="space-y-3">
              {recentReservations.slice(0, 5).map((res) => (
                <div key={res.id} className="p-3 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-mono font-bold text-white">{res.ref_no}</div>
                    <div className="text-[#a2aab2]">{res.buyer_name} · {formatPeso(res.deposit_amount)}</div>
                  </div>
                  <Badge variant={res.status === 'active' ? 'available' : 'neutral'}>
                    {res.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        {/* Pending Consignments */}
        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <HandCoins size={16} className="text-amber-300" /> Pending Consignments
            </h3>
            <span className="text-xs text-[#7b828a]">{pendingConsignments.length} pending</span>
          </div>

          {pendingConsignments.length === 0 ? (
            <p className="text-xs text-[#7b828a] py-6 text-center">No pending consignments.</p>
          ) : (
            <div className="space-y-3">
              {pendingConsignments.slice(0, 5).map((con) => (
                <div key={con.id} className="p-3 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-white">{con.model_year} {con.brand} {con.model}</div>
                    <div className="text-[#a2aab2]">Seller: {con.seller_name} ({con.seller_contact})</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-emerald-300">{formatPeso(con.asking_price)}</div>
                    <Badge variant="neutral">{con.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
};

