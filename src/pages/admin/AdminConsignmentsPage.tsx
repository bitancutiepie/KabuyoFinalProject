import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, formatPeso, formatDate } from '../../services/api';
import { GlassCard } from '../../components/ui/GlassCard';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { HandCoins, CheckCircle, ChatText } from '@phosphor-icons/react';

export const AdminConsignmentsPage: React.FC = () => {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-consignments-all'],
    queryFn: () => api.admin.consignments({ limit: 50 }),
  });

  const [activeNotesItem, setActiveNotesItem] = useState<{ id: number; notes: string } | null>(null);

  const handleStatusChange = async (id: number, status: string, notes?: string) => {
    try {
      await api.admin.setConsignmentStatus(id, status, notes);
      refetch();
    } catch (err: any) {
      alert(err.message || 'Failed to update consignment status');
    }
  };

  const items = data?.items || [];

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-1">
          Seller Submissions
        </div>
        <h1 className="text-3xl font-black font-heading text-white">Consignment Moderation</h1>
      </div>

      <GlassCard className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-white/10 text-[#7b828a] uppercase font-bold text-[10px] tracking-wider">
              <th className="p-4">Reference</th>
              <th className="p-4">Seller Details</th>
              <th className="p-4">Vehicle</th>
              <th className="p-4">Target Price</th>
              <th className="p-4">Net Payout (93.5%)</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-[#7b828a]">
                  Loading consignments...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-[#7b828a]">
                  No consignment dossiers submitted yet.
                </td>
              </tr>
            ) : (
              items.map((sub) => (
                <tr key={sub.id} className="hover:bg-white/[0.02]">
                  <td className="p-4 font-mono font-bold text-sky-200">{sub.ref_no}</td>
                  <td className="p-4">
                    <div className="font-bold text-white">{sub.seller_name}</div>
                    <div className="text-[#7b828a] text-[11px]">{sub.seller_contact}</div>
                  </td>
                  <td className="p-4 text-white">
                    <div className="font-medium">{sub.model_year} {sub.brand} {sub.model}</div>
                    <div className="text-[#7b828a] text-[11px]">{sub.mileage_km ? `${sub.mileage_km} km` : ''} · {sub.transmission || ''}</div>
                  </td>
                  <td className="p-4 font-bold text-white">{formatPeso(sub.asking_price)}</td>
                  <td className="p-4 font-bold text-emerald-300">{formatPeso(sub.net_payout)}</td>
                  <td className="p-4">
                    <select
                      value={sub.status}
                      onChange={(e) => handleStatusChange(sub.id, e.target.value)}
                      className="bg-white/10 border border-white/15 rounded-lg px-2 py-1 text-xs text-white focus:outline-none cursor-pointer capitalize"
                    >
                      <option value="pending" className="bg-[#14171c]">Pending</option>
                      <option value="inspection" className="bg-[#14171c]">Inspection</option>
                      <option value="verified" className="bg-[#14171c]">Verified</option>
                      <option value="listed" className="bg-[#14171c]">Listed</option>
                      <option value="rejected" className="bg-[#14171c]">Rejected</option>
                    </select>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => setActiveNotesItem({ id: sub.id, notes: sub.admin_notes || '' })}
                      className="p-1.5 rounded-lg text-sky-300 hover:text-white hover:bg-white/10 cursor-pointer"
                      title="Admin Notes"
                    >
                      <ChatText size={16} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </GlassCard>

      {/* Admin Notes Modal */}
      {activeNotesItem && (
        <Modal
          isOpen={Boolean(activeNotesItem)}
          onClose={() => setActiveNotesItem(null)}
          title="Consignment Admin Notes"
        >
          <div className="space-y-4">
            <textarea
              rows={4}
              value={activeNotesItem.notes}
              onChange={(e) => setActiveNotesItem({ ...activeNotesItem, notes: e.target.value })}
              placeholder="e.g., Scheduled physical inspection for Tuesday; owner requested slight price negotiation..."
              className="w-full bg-white/[0.04] border border-white/15 rounded-xl p-3 text-xs text-white placeholder:text-[#7b828a] focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <Button variant="subtle" onClick={() => setActiveNotesItem(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={async () => {
                  const target = items.find((x) => x.id === activeNotesItem.id);
                  if (target) {
                    await handleStatusChange(target.id, target.status, activeNotesItem.notes);
                  }
                  setActiveNotesItem(null);
                }}
              >
                Save Notes
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

