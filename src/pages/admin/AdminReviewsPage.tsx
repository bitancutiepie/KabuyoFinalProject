import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, formatDate } from '../../services/api';
import { GlassCard } from '../../components/ui/GlassCard';
import { Star, CheckCircle, XCircle } from '@phosphor-icons/react';

export const AdminReviewsPage: React.FC = () => {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-reviews-all'],
    queryFn: () => api.admin.reviews({ limit: 50 }),
  });

  const handleStatusChange = async (id: number, status: string) => {
    try {
      await api.admin.setReviewStatus(id, status);
      refetch();
    } catch (err: any) {
      alert(err.message || 'Failed to update review status');
    }
  };

  const items = data?.items || [];

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-1">
          Community Trust
        </div>
        <h1 className="text-3xl font-black font-heading text-white">Review Moderation</h1>
      </div>

      <GlassCard className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-white/10 text-[#7b828a] uppercase font-bold text-[10px] tracking-wider">
              <th className="p-4">Car ID</th>
              <th className="p-4">Reviewer</th>
              <th className="p-4">Rating</th>
              <th className="p-4">Comment</th>
              <th className="p-4">Date</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#7b828a]">
                  Loading reviews...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#7b828a]">
                  No reviews submitted.
                </td>
              </tr>
            ) : (
              items.map((rev) => (
                <tr key={rev.id} className="hover:bg-white/[0.02]">
                  <td className="p-4 font-mono font-bold text-sky-200">Car #{rev.car_id}</td>
                  <td className="p-4 font-bold text-white">{rev.user_name || 'Buyer'}</td>
                  <td className="p-4">
                    <div className="flex items-center text-amber-300">
                      {[...Array(rev.rating)].map((_, i) => (
                        <Star key={i} weight="fill" size={12} />
                      ))}
                    </div>
                  </td>
                  <td className="p-4 text-[#b6bdc4] max-w-sm truncate">{rev.comment}</td>
                  <td className="p-4 text-[#7b828a]">{formatDate(rev.created_at)}</td>
                  <td className="p-4">
                    <select
                      value={rev.status}
                      onChange={(e) => handleStatusChange(rev.id, e.target.value)}
                      className="bg-white/10 border border-white/15 rounded-lg px-2 py-1 text-xs text-white focus:outline-none cursor-pointer capitalize"
                    >
                      <option value="pending" className="bg-[#14171c]">Pending</option>
                      <option value="approved" className="bg-[#14171c]">Approved</option>
                      <option value="rejected" className="bg-[#14171c]">Rejected</option>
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

