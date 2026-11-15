import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, formatDate } from '../../services/api';
import type { Inquiry } from '../../types';
import { GlassCard } from '../../components/ui/GlassCard';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { ChatCircle, Eye } from '@phosphor-icons/react';

export const AdminInquiriesPage: React.FC = () => {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-inquiries-all'],
    queryFn: () => api.admin.inquiries({ limit: 50 }),
  });

  const [activeInquiry, setActiveInquiry] = useState<Inquiry | null>(null);

  const handleStatusChange = async (id: number, status: string) => {
    try {
      await api.admin.setInquiryStatus(id, status);
      refetch();
    } catch (err: any) {
      alert(err.message || 'Failed to update inquiry status');
    }
  };

  const items = data?.items || [];

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-1">
          Lead Inbox
        </div>
        <h1 className="text-3xl font-black font-heading text-white">Customer Inquiries</h1>
      </div>

      <GlassCard className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-white/10 text-[#7b828a] uppercase font-bold text-[10px] tracking-wider">
              <th className="p-4">Reference</th>
              <th className="p-4">Sender</th>
              <th className="p-4">Subject</th>
              <th className="p-4">Date</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#7b828a]">
                  Loading messages...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#7b828a]">
                  No inquiries recorded.
                </td>
              </tr>
            ) : (
              items.map((inq) => (
                <tr key={inq.id} className="hover:bg-white/[0.02]">
                  <td className="p-4 font-mono font-bold text-sky-200">{inq.ref_no}</td>
                  <td className="p-4">
                    <div className="font-bold text-white">{inq.name}</div>
                    <div className="text-[#7b828a] text-[11px]">{inq.email} · {inq.phone || 'No phone'}</div>
                  </td>
                  <td className="p-4 text-[#b6bdc4] max-w-xs truncate">
                    {inq.subject || inq.message}
                  </td>
                  <td className="p-4 text-[#7b828a]">{formatDate(inq.created_at)}</td>
                  <td className="p-4">
                    <select
                      value={inq.status}
                      onChange={(e) => handleStatusChange(inq.id, e.target.value)}
                      className="bg-white/10 border border-white/15 rounded-lg px-2 py-1 text-xs text-white focus:outline-none cursor-pointer capitalize"
                    >
                      <option value="new" className="bg-[#14171c]">New</option>
                      <option value="replied" className="bg-[#14171c]">Replied</option>
                      <option value="closed" className="bg-[#14171c]">Closed</option>
                    </select>
                  </td>
                  <td className="p-4 text-right">
                    <Button
                      size="sm"
                      variant="subtle"
                      icon={<Eye size={14} />}
                      onClick={() => setActiveInquiry(inq)}
                    >
                      View
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </GlassCard>

      {/* Inquiry View Modal */}
      {activeInquiry && (
        <Modal
          isOpen={Boolean(activeInquiry)}
          onClose={() => setActiveInquiry(null)}
          title={`Inquiry ${activeInquiry.ref_no}`}
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-1">
              <div><strong className="text-white">From:</strong> {activeInquiry.name} ({activeInquiry.email})</div>
              {activeInquiry.phone && <div><strong className="text-white">Phone:</strong> {activeInquiry.phone}</div>}
              {activeInquiry.subject && <div><strong className="text-white">Subject:</strong> {activeInquiry.subject}</div>}
            </div>

            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 whitespace-pre-line text-[#b6bdc4] leading-relaxed">
              {activeInquiry.message}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="primary"
                onClick={() => {
                  handleStatusChange(activeInquiry.id, 'replied');
                  setActiveInquiry(null);
                }}
              >
                Mark as Replied
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

