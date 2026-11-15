import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, formatPeso, formatDate } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import {
  BookmarkSimple,
  Clock,
  Printer,
  XCircle,
  Car,
  ArrowsClockwise,
  Warning,
} from '@phosphor-icons/react';

export const MyReservationsPage: React.FC = () => {
  const { user, isLoading: authLoading } = useAuth();
  const [cancelModalId, setCancelModalId] = useState<number | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['my-reservations'],
    queryFn: () => api.reservations.mine(),
    enabled: Boolean(user),
  });

  const handleCancelReservation = async () => {
    if (!cancelModalId) return;
    setCancelling(true);
    try {
      await api.reservations.cancel(cancelModalId);
      setCancelModalId(null);
      refetch();
    } catch (err: any) {
      alert(err.message || 'Failed to cancel reservation');
    } finally {
      setCancelling(false);
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="inline-block w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <GlassCard className="p-8 space-y-4">
          <BookmarkSimple size={40} className="text-[#7b828a] mx-auto" />
          <h2 className="text-xl font-bold font-heading text-white">Sign In Required</h2>
          <p className="text-xs text-[#a2aab2]">
            Please sign in with your buyer account to view your active 48-hour holds and reservation vouchers.
          </p>
          <Link to="/signin">
            <Button variant="primary">Sign In to Continue</Button>
          </Link>
        </GlassCard>
      </div>
    );
  }

  const reservations = data?.reservations || [];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-8 mb-8 border-b border-white/10 gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-1 flex items-center gap-2">
            <BookmarkSimple size={16} /> Buyer Portal
          </div>
          <h1 className="text-3xl font-black font-heading text-white">My Vehicle Holds</h1>
        </div>

        <Link to="/cars">
          <Button variant="glass" size="sm" icon={<Car size={16} />}>
            Explore More Vehicles
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="py-20 text-center">
          <div className="inline-block w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
          <p className="mt-4 text-xs text-[#a8afb7]">Loading your reservations...</p>
        </div>
      ) : reservations.length === 0 ? (
        <GlassCard className="p-12 text-center max-w-xl mx-auto flex flex-col items-center gap-4">
          <Clock size={48} className="text-[#7b828a]" />
          <h2 className="text-xl font-bold font-heading text-white">No Active Reservations</h2>
          <p className="text-xs text-[#a2aab2]">
            You have not placed a 48-hour hold on any vehicle yet. Browse our certified inventory to lock your dream car.
          </p>
          <Link to="/cars">
            <Button variant="primary">Browse Cars</Button>
          </Link>
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {reservations.map((res) => {
            const isActive = res.status === 'active';
            const isCompleted = res.status === 'completed';
            const isCancelled = res.status === 'cancelled';
            const isExpired = res.status === 'expired';

            return (
              <GlassCard key={res.id} variant="elevated" className="p-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-white/10 gap-4">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#7b828a]">Reference No</span>
                    <div className="font-mono text-base font-bold text-white tracking-wider">{res.ref_no}</div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isActive && <Badge variant="available">Active 48-Hour Hold</Badge>}
                    {isCompleted && <Badge variant="verified">Completed Sale</Badge>}
                    {isCancelled && <Badge variant="sold">Cancelled</Badge>}
                    {isExpired && <Badge variant="sold">Expired</Badge>}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-4 items-center">
                  <div className="md:col-span-3 aspect-[16/10] rounded-xl overflow-hidden bg-black/40">
                    <img
                      src={res.primary_image || '/assets/car-innova.png'}
                      alt={res.model}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="md:col-span-5 space-y-1">
                    <span className="text-xs uppercase font-bold text-[#7b828a]">
                      {res.brand} · Stock #{res.stock_no}
                    </span>
                    <h3 className="text-lg font-bold text-white font-heading">
                      {res.model_year} {res.brand} {res.model} {res.variant || ''}
                    </h3>
                    <div className="text-xs text-[#a2aab2] pt-1">
                      Hold placed on {formatDate(res.created_at)}
                    </div>
                    {isActive && (
                      <div className="text-xs text-sky-300 font-semibold flex items-center gap-1.5 pt-1">
                        <Clock size={14} weight="fill" />
                        Expires on {formatDate(res.expires_at)}
                      </div>
                    )}
                  </div>

                  <div className="md:col-span-4 flex flex-col sm:items-end justify-center gap-2">
                    <div className="text-right">
                      <div className="text-[10px] uppercase font-bold text-[#7b828a]">Hold Deposit (2%)</div>
                      <div className="text-xl font-black font-heading text-white">{formatPeso(res.deposit_amount)}</div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <Link to={`/reservation-confirmation?ref=${res.ref_no}`}>
                        <Button size="sm" variant="glass" icon={<Printer size={14} />}>
                          Voucher
                        </Button>
                      </Link>

                      {isActive && (
                        <Button
                          size="sm"
                          variant="danger"
                          icon={<XCircle size={14} />}
                          onClick={() => setCancelModalId(res.id)}
                        >
                          Cancel Hold
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      <Modal
        isOpen={Boolean(cancelModalId)}
        onClose={() => setCancelModalId(null)}
        title="Cancel 48-Hour Reservation Hold"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#b6bdc4] leading-relaxed">
            Are you sure you want to release this vehicle hold? The car will immediately become available again for other buyers in the open inventory.
          </p>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="subtle" onClick={() => setCancelModalId(null)}>
              Keep Hold
            </Button>
            <Button
              variant="danger"
              isLoading={cancelling}
              onClick={handleCancelReservation}
            >
              Confirm Release
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

