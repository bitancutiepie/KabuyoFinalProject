import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, formatDate } from '../../services/api';
import { GlassCard } from '../../components/ui/GlassCard';
import { Badge } from '../../components/ui/Badge';
import { SteeringWheel, CalendarBlank, Clock } from '@phosphor-icons/react';

export const AdminTestDrivesPage: React.FC = () => {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-testdrives-all'],
    queryFn: () => api.admin.testDrives({ limit: 50 }),
  });

  const handleStatusChange = async (id: number, status: string) => {
    try {
      await api.admin.setTestDriveStatus(id, status);
      refetch();
    } catch (err: any) {
      alert(err.message || 'Failed to update test drive status');
    }
  };

  const items = data?.items || [];

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-1">
          Showroom Schedule
        </div>
        <h1 className="text-3xl font-black font-heading text-white">VIP Test Drive Appointments</h1>
      </div>

      <GlassCard className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-white/10 text-[#7b828a] uppercase font-bold text-[10px] tracking-wider">
              <th className="p-4">Reference</th>
              <th className="p-4">Buyer Contact</th>
              <th className="p-4">Vehicle</th>
              <th className="p-4">Appointment Date & Time</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-[#7b828a]">
                  Loading appointments...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-[#7b828a]">
                  No test drive bookings scheduled.
                </td>
              </tr>
            ) : (
              items.map((td) => (
                <tr key={td.id} className="hover:bg-white/[0.02]">
                  <td className="p-4 font-mono font-bold text-sky-200">{td.ref_no}</td>
                  <td className="p-4">
                    <div className="font-bold text-white">{td.name}</div>
                    <div className="text-[#7b828a] text-[11px]">{td.email} · {td.phone}</div>
                  </td>
                  <td className="p-4 text-white">
                    {td.brand} {td.model} {td.model_year ? `(${td.model_year})` : ''}
                  </td>
                  <td className="p-4 text-[#a2aab2]">
                    <div className="font-medium text-white">{formatDate(td.preferred_date)}</div>
                    <div className="text-[11px] text-sky-300">{td.preferred_time || 'General'}</div>
                  </td>
                  <td className="p-4">
                    <select
                      value={td.status}
                      onChange={(e) => handleStatusChange(td.id, e.target.value)}
                      className="bg-white/10 border border-white/15 rounded-lg px-2 py-1 text-xs text-white focus:outline-none cursor-pointer capitalize"
                    >
                      <option value="pending" className="bg-[#14171c]">Pending</option>
                      <option value="confirmed" className="bg-[#14171c]">Confirmed</option>
                      <option value="completed" className="bg-[#14171c]">Completed</option>
                      <option value="cancelled" className="bg-[#14171c]">Cancelled</option>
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

