import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, formatPeso, formatDate } from '../../services/api';
import { GlassCard } from '../../components/ui/GlassCard';
import { Badge } from '../../components/ui/Badge';
import { BookmarkSimple, CheckCircle, XCircle, Clock } from '@phosphor-icons/react';

export const AdminReservationsPage: React.FC = () => {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-reservations-all'],
    queryFn: () => api.admin.reservations({ limit: 50 }),
  });

  const handleStatusChange = async (id: number, status: string) => {
    try {
      await api.admin.setReservationStatus(id, status);
      refetch();
    } catch (err: any) {
      alert(err.message || 'Failed to update reservation status');
    }
  };

  const items = data?.items || [];

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-1">
          Hold Management
        </div>
        <h1 className="text-3xl font-black font-heading text-white">48-Hour Reservations</h1>
      </div>

      <GlassCard className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-white/10 text-[#7b828a] uppercase font-bold text-[10px] tracking-wider">
              <th className="p-4">Reference</th>
              <th className="p-4">Buyer Contact</th>
              <th className="p-4">Vehicle</th>
              <th className="p-4">Deposit</th>
              <th className="p-4">Hold Expiry</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#7b828a]">
                  Loading reservations...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#7b828a]">
                  No reservation records on file.
                </td>
              </tr>
            ) : (
              items.map((res) => (
                <tr key={res.id} className="hover:bg-white/[0.02]">
                  <td className="p-4 font-mono font-bold text-sky-200">{res.ref_no}</td>
                  <td className="p-4">
                    <div className="font-bold text-white">{res.buyer_name}</div>
                    <div className="text-[#7b828a] text-[11px]">{res.buyer_email} · {res.buyer_phone}</div>
                  </td>
                  <td className="p-4 text-white">
                    <div>{res.brand} {res.model}</div>
                    <div className="text-[#7b828a] text-[11px]">#{res.stock_no}</div>
                  </td>
                  <td className="p-4 font-bold text-emerald-300">{formatPeso(res.deposit_amount)}</td>
                  <td className="p-4 text-[#a2aab2]">{formatDate(res.expires_at)}</td>
                  <td className="p-4">
                    <select
                      value={res.status}
                      onChange={(e) => handleStatusChange(res.id, e.target.value)}
                      className="bg-white/10 border border-white/15 rounded-lg px-2 py-1 text-xs text-white focus:outline-none cursor-pointer capitalize"
                    >
                      <option value="active" className="bg-[#14171c]">Active</option>
                      <option value="completed" className="bg-[#14171c]">Completed</option>
                      <option value="cancelled" className="bg-[#14171c]">Cancelled</option>
                      <option value="expired" className="bg-[#14171c]">Expired</option>
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
};

